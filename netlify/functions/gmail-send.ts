import {
  HttpError, authenticate, buildRawEmail, cleanHeader, db, decryptToken, googleToken, handleError, json, requireSameOrigin,
  validEmail,
} from '../lib/server';

const KINDS = ['invoice', 'friendly', 'firm', 'final'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_PDF_BYTES = 2_500_000;
const HOURLY_LIMIT = 30;

async function record(user: Parameters<typeof db>[0], row: Record<string, unknown>) {
  try {
    await db(user, 'follow_ups', { method: 'POST', prefer: 'return=minimal', body: row });
  } catch {
    // A failed history write must never hide the real result from the person.
  }
}

/**
 * Sends one email through the person's own Gmail. The recipient is read from the database
 * (never from the request), and the invoice must belong to the caller (Row Level Security).
 */
export default async (req: Request): Promise<Response> => {
  try {
    if (req.method !== 'POST') throw new HttpError(405, 'bad_request');
    requireSameOrigin(req);
    const user = await authenticate(req);

    let b: { invoiceId?: unknown; kind?: unknown; subject?: unknown; body?: unknown; pdfBase64?: unknown };
    try {
      b = (await req.json()) as typeof b;
    } catch {
      throw new HttpError(400, 'bad_request');
    }
    const invoiceId = typeof b.invoiceId === 'string' ? b.invoiceId : '';
    const kind = typeof b.kind === 'string' ? b.kind : '';
    const subject = typeof b.subject === 'string' ? cleanHeader(b.subject) : '';
    const text = typeof b.body === 'string' ? b.body : '';
    if (!UUID.test(invoiceId) || !KINDS.includes(kind)) throw new HttpError(400, 'bad_request');
    if (subject.length < 1 || subject.length > 200 || text.trim().length < 1 || text.length > 5000) throw new HttpError(400, 'bad_request');

    let pdf: { fileName: string; base64: string } | undefined;
    if (b.pdfBase64 !== undefined && b.pdfBase64 !== null && b.pdfBase64 !== '') {
      if (typeof b.pdfBase64 !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(b.pdfBase64)) throw new HttpError(400, 'pdf_invalid');
      const raw = Buffer.from(b.pdfBase64, 'base64');
      if (raw.length > MAX_PDF_BYTES) throw new HttpError(413, 'too_large');
      if (raw.subarray(0, 5).toString('latin1') !== '%PDF-') throw new HttpError(400, 'pdf_invalid');
      pdf = { fileName: 'invoice.pdf', base64: b.pdfBase64 };
    }

    // The invoice must be the caller's own. The recipient comes from here, not from the browser.
    const inv = await db(user, `invoice_overview?id=eq.${invoiceId}&select=id,client_email,invoice_number`);
    if (!inv.ok) throw new HttpError(500, 'error');
    const rows = (await inv.json()) as { client_email?: string | null; invoice_number?: string }[];
    if (rows.length === 0) throw new HttpError(404, 'not_found');
    const to = rows[0].client_email ?? '';
    if (!to || !validEmail(to)) throw new HttpError(422, 'no_client_email');
    if (pdf && rows[0].invoice_number) pdf.fileName = `Invoice-${rows[0].invoice_number}.pdf`;

    // A simple safety brake: at most 30 Gmail sends per hour per account.
    const since = new Date(Date.now() - 3_600_000).toISOString();
    const recent = await db(user, `follow_ups?channel=eq.gmail&status=eq.sent&created_at=gte.${encodeURIComponent(since)}&select=id`);
    if (recent.ok && ((await recent.json()) as unknown[]).length >= HOURLY_LIMIT) throw new HttpError(429, 'rate_limited');

    const conn = await db(user, 'gmail_connections?select=refresh_token_enc');
    const conns = conn.ok ? ((await conn.json()) as { refresh_token_enc?: string }[]) : [];
    if (!conns[0]?.refresh_token_enc) throw new HttpError(409, 'not_connected');

    const refresh = decryptToken(conns[0].refresh_token_enc);
    const tok = await googleToken({ grant_type: 'refresh_token', refresh_token: refresh });
    if (!tok.ok || typeof tok.data.access_token !== 'string') {
      if (tok.data.error === 'invalid_grant') {
        await db(user, 'gmail_connections', { method: 'DELETE', prefer: 'return=minimal' }); // access was revoked at Google
        throw new HttpError(409, 'reauth_required');
      }
      throw new HttpError(502, 'gmail_rejected');
    }

    const raw = buildRawEmail({ to, subject, body: text, pdf });
    const send = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: { Authorization: `Bearer ${tok.data.access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ raw }),
    });
    let sent: { id?: string; error?: { code?: number } } = {};
    try {
      sent = (await send.json()) as typeof sent;
    } catch {
      sent = {};
    }

    if (!send.ok || !sent.id) {
      await record(user, {
        invoice_id: invoiceId, channel: 'gmail', kind, status: 'failed', recipient: to, subject,
        error: `gmail_${sent.error?.code ?? send.status}`,
      });
      throw new HttpError(502, 'gmail_rejected');
    }

    // Gmail accepted the message. That is as far as anyone can honestly say: delivery to the inbox is not confirmed.
    await record(user, {
      invoice_id: invoiceId, channel: 'gmail', kind, status: 'sent', recipient: to, subject, provider_message_id: sent.id,
    });
    return json(200, { messageId: sent.id, to });
  } catch (e) {
    return handleError(e);
  }
};
