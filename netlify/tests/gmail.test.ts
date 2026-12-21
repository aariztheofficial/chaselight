import { describe, expect, it } from 'vitest';
import { randomBytes } from 'node:crypto';
import startFn from '../functions/gmail-start';
import connectFn from '../functions/gmail-connect';
import sendFn from '../functions/gmail-send';
import disconnectFn from '../functions/gmail-disconnect';
import { buildRawEmail, cleanHeader, decryptToken, encryptToken, signState, verifyState } from '../lib/server';

const SITE = 'https://chaselight.netlify.app';
const JWT = 'header.payload-of-a-logged-in-user.signature';
const UID = '11111111-1111-1111-1111-111111111111';
const INV = '22222222-2222-2222-2222-222222222222';

process.env.VITE_SUPABASE_URL = 'https://proj.supabase.co';
process.env.VITE_SUPABASE_ANON_KEY = 'anon-public-key';
process.env.GOOGLE_CLIENT_ID = 'client-id';
process.env.GOOGLE_CLIENT_SECRET = 'client-secret';
process.env.TOKEN_ENCRYPTION_KEY = randomBytes(32).toString('base64');
process.env.URL = SITE;

// ------------------------------------------------------------------ a pretend Supabase + Google
interface World {
  invoices: { id: string; client_email: string | null; invoice_number: string }[];
  connection: { refresh_token_enc: string } | null;
  followUps: Record<string, unknown>[];
  stored: Record<string, unknown> | null;
  gmailCalls: { auth: string; raw: string }[];
  revoked: string[];
  tokenResult: { ok: boolean; data: Record<string, unknown> };
  gmailResult: { status: number; body: Record<string, unknown> };
  recentSends: number;
  seenAuthHeaders: string[];
}

function newWorld(): World {
  return {
    invoices: [{ id: INV, client_email: 'client@example.com', invoice_number: 'INV-7' }],
    connection: null,
    followUps: [],
    stored: null,
    gmailCalls: [],
    revoked: [],
    tokenResult: { ok: true, data: { access_token: 'ya29.access' } },
    gmailResult: { status: 200, body: { id: 'msg-123' } },
    recentSends: 0,
    seenAuthHeaders: [],
  };
}

function install(w: World) {
  globalThis.fetch = (async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.toString());
    const headers = (init.headers ?? {}) as Record<string, string>;
    const res = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

    if (url.hostname === 'proj.supabase.co' && url.pathname === '/auth/v1/user') {
      return headers.Authorization === `Bearer ${JWT}` ? res(200, { id: UID, email: 'me@example.com' }) : res(401, {});
    }
    if (url.hostname === 'proj.supabase.co' && url.pathname.startsWith('/rest/v1/')) {
      w.seenAuthHeaders.push(headers.Authorization);
      const table = url.pathname.replace('/rest/v1/', '');
      const method = init.method ?? 'GET';
      if (table === 'invoice_overview') {
        const id = url.searchParams.get('id')?.replace('eq.', '');
        return res(200, w.invoices.filter((i) => i.id === id));
      }
      if (table === 'gmail_connections') {
        if (method === 'GET') return res(200, w.connection ? [w.connection] : []);
        if (method === 'DELETE') { w.connection = null; return new Response(null, { status: 204 }); }
        if (method === 'POST') { w.stored = JSON.parse(String(init.body)); return new Response(null, { status: 201 }); }
      }
      if (table === 'follow_ups') {
        if (method === 'GET') return res(200, Array.from({ length: w.recentSends }, (_, i) => ({ id: String(i) })));
        if (method === 'POST') { w.followUps.push(JSON.parse(String(init.body))); return new Response(null, { status: 201 }); }
      }
    }
    if (url.hostname === 'oauth2.googleapis.com' && url.pathname === '/token') {
      return res(w.tokenResult.ok ? 200 : 400, w.tokenResult.data);
    }
    if (url.hostname === 'oauth2.googleapis.com' && url.pathname === '/revoke') {
      w.revoked.push(new URLSearchParams(String(init.body)).get('token') ?? '');
      return res(200, {});
    }
    if (url.hostname === 'gmail.googleapis.com') {
      w.gmailCalls.push({ auth: headers.Authorization, raw: JSON.parse(String(init.body)).raw });
      return res(w.gmailResult.status, w.gmailResult.body);
    }
    return res(404, { unexpected: url.toString() });
  }) as typeof fetch;
}

function req(path: string, body: unknown, opts: { jwt?: string | null; origin?: string | null; method?: string } = {}) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (opts.jwt !== null) headers.authorization = `Bearer ${opts.jwt ?? JWT}`;
  if (opts.origin !== null) headers.origin = opts.origin ?? SITE;
  return new Request(`${SITE}/.netlify/functions/${path}`, { method: opts.method ?? 'POST', headers, body: JSON.stringify(body) });
}

async function code(r: Response): Promise<string> {
  return ((await r.json()) as { code?: string }).code ?? '';
}

function decodeRaw(raw: string): string {
  return Buffer.from(raw, 'base64url').toString('utf8');
}

const PDF_B64 = Buffer.from('%PDF-1.4\nfake pdf body\n%%EOF').toString('base64');
const goodSend = { invoiceId: INV, kind: 'friendly', subject: 'Invoice INV-7: reminder', body: 'Hello there,\nPlease pay.' };

// ------------------------------------------------------------------ tests
describe('token encryption', () => {
  it('round-trips and never stores plain text', () => {
    const enc = encryptToken('1//refresh-token-value');
    expect(enc.startsWith('v1.')).toBe(true);
    expect(enc).not.toContain('refresh-token-value');
    expect(decryptToken(enc)).toBe('1//refresh-token-value');
  });
  it('uses a fresh random value each time', () => expect(encryptToken('same') === encryptToken('same')).toBe(false));
  it('rejects tampered data as "connect again"', () => {
    const enc = encryptToken('secret');
    const bad = enc.slice(0, -4) + (enc.endsWith('AAAA') ? 'BBBB' : 'AAAA');
    let code = '';
    try { decryptToken(bad); } catch (e) { code = (e as { code: string }).code; }
    expect(code).toBe('reauth_required');
  });
});

describe('signed connect state', () => {
  it('accepts the right user', () => {
    const s = signState(UID);
    verifyState(s, UID);
    expect(true).toBe(true);
  });
  it('rejects another user', () => {
    let code = '';
    try { verifyState(signState(UID), '99999999-9999-9999-9999-999999999999'); } catch (e) { code = (e as { code: string }).code; }
    expect(code).toBe('bad_state');
  });
  it('rejects expired state', () => {
    let code = '';
    try { verifyState(signState(UID, Date.now() - 11 * 60_000), UID); } catch (e) { code = (e as { code: string }).code; }
    expect(code).toBe('bad_state');
  });
  it('rejects tampering', () => {
    const [p, sig] = signState(UID).split('.');
    const forged = Buffer.from(JSON.stringify({ u: UID, n: 'x', e: Date.now() + 999999999 })).toString('base64url');
    let code = '';
    try { verifyState(`${forged}.${sig}`, UID); } catch (e) { code = (e as { code: string }).code; }
    expect(p.length > 0).toBe(true);
    expect(code).toBe('bad_state');
  });
});

describe('email building', () => {
  it('strips line breaks from the subject (header injection)', () => {
    expect(cleanHeader('Hi\r\nBcc: attacker@evil.test')).toBe('Hi Bcc: attacker@evil.test');
    const raw = decodeRaw(buildRawEmail({ to: 'a@b.co', subject: 'Hi\r\nBcc: attacker@evil.test', body: 'x' }));
    expect(raw).not.toContain('\r\nBcc:');
  });
  it('encodes non-English text', () => {
    const raw = decodeRaw(buildRawEmail({ to: 'a@b.co', subject: 'बिल INV-1', body: 'नमस्ते' }));
    expect(raw).toContain('Subject: =?UTF-8?B?');
    expect(raw).toContain('Content-Type: text/plain; charset="UTF-8"');
  });
  it('attaches a PDF', () => {
    const raw = decodeRaw(buildRawEmail({ to: 'a@b.co', subject: 's', body: 'b', pdf: { fileName: 'Invoice-1.pdf', base64: PDF_B64 } }, 'BOUNDARY'));
    expect(raw).toContain('multipart/mixed; boundary="BOUNDARY"');
    expect(raw).toContain('application/pdf; name="Invoice-1.pdf"');
    expect(raw).toContain('--BOUNDARY--');
  });
  it('refuses a bad recipient', () => {
    let code = '';
    try { buildRawEmail({ to: 'a@b.co\r\nBcc: x@y.z', subject: 's', body: 'b' }); } catch (e) { code = (e as { code: string }).code; }
    expect(code).toBe('no_client_email');
  });
});

describe('gmail-start', () => {
  it('asks only for send permission and offline access', async () => {
    install(newWorld());
    const r = await startFn(req('gmail-start', {}));
    expect(r.status).toBe(200);
    const { url, state } = (await r.json()) as { url: string; state: string };
    const u = new URL(url);
    expect(u.hostname).toBe('accounts.google.com');
    expect(u.searchParams.get('scope')).toBe('openid email https://www.googleapis.com/auth/gmail.send');
    expect(u.searchParams.get('access_type')).toBe('offline');
    expect(u.searchParams.get('redirect_uri')).toBe(`${SITE}/auth/gmail/callback`);
    expect(u.searchParams.get('state')).toBe(state);
    expect(url).not.toContain('client-secret');
  });
  it('requires a login', async () => {
    install(newWorld());
    expect((await startFn(req('gmail-start', {}, { jwt: null }))).status).toBe(401);
    expect((await startFn(req('gmail-start', {}, { jwt: 'forged.token.value-not-valid' }))).status).toBe(401);
  });
  it('refuses other websites', async () => {
    install(newWorld());
    expect((await startFn(req('gmail-start', {}, { origin: 'https://evil.example' }))).status).toBe(403);
  });
  it('refuses GET', async () => {
    install(newWorld());
    expect((await startFn(req('gmail-start', undefined, { method: 'GET' }))).status).toBe(405);
  });
});

describe('gmail-connect', () => {
  const idToken = `x.${Buffer.from(JSON.stringify({ email: 'me@gmail.com', email_verified: true })).toString('base64url')}.y`;
  it('stores the refresh token encrypted, as the logged-in user', async () => {
    const w = newWorld();
    w.tokenResult = { ok: true, data: { refresh_token: '1//plain-refresh', id_token: idToken, scope: 'openid email https://www.googleapis.com/auth/gmail.send' } };
    install(w);
    const r = await connectFn(req('gmail-connect', { code: 'abc', state: signState(UID) }));
    expect(r.status).toBe(200);
    expect(((await r.json()) as { email: string }).email).toBe('me@gmail.com');
    expect(JSON.stringify(w.stored)).not.toContain('plain-refresh');
    expect(decryptToken((w.stored as { refresh_token_enc: string }).refresh_token_enc)).toBe('1//plain-refresh');
    expect(w.seenAuthHeaders.includes(`Bearer ${JWT}`)).toBe(true);
  });
  it('refuses when the send permission box was not ticked', async () => {
    const w = newWorld();
    w.tokenResult = { ok: true, data: { refresh_token: 'r', id_token: idToken, scope: 'openid email' } };
    install(w);
    const r = await connectFn(req('gmail-connect', { code: 'abc', state: signState(UID) }));
    expect(await code(r)).toBe('permission_missing');
    expect(w.stored).toBeNull();
  });
  it('refuses a state made for another user', async () => {
    install(newWorld());
    const r = await connectFn(req('gmail-connect', { code: 'abc', state: signState('99999999-9999-9999-9999-999999999999') }));
    expect(await code(r)).toBe('bad_state');
  });
  it('refuses missing fields', async () => {
    install(newWorld());
    expect((await connectFn(req('gmail-connect', { code: '', state: '' }))).status).toBe(400);
  });
});

describe('gmail-send', () => {
  async function ready(): Promise<World> {
    const w = newWorld();
    w.connection = { refresh_token_enc: encryptToken('1//refresh') };
    install(w);
    return w;
  }

  it('sends to the address stored in the database, with the PDF, and records it', async () => {
    const w = await ready();
    const r = await sendFn(req('gmail-send', { ...goodSend, pdfBase64: PDF_B64, to: 'attacker@evil.test' }));
    expect(r.status).toBe(200);
    expect(((await r.json()) as { to: string }).to).toBe('client@example.com');
    const raw = decodeRaw(w.gmailCalls[0].raw);
    expect(raw).toContain('To: client@example.com');
    expect(raw).not.toContain('attacker@evil.test');
    expect(raw).toContain('Invoice-INV-7.pdf');
    expect(w.gmailCalls[0].auth).toBe('Bearer ya29.access');
    expect(w.followUps.length).toBe(1);
    expect(w.followUps[0].status).toBe('sent');
    expect(w.followUps[0].provider_message_id).toBe('msg-123');
    expect(w.followUps[0].channel).toBe('gmail');
  });
  it('needs a login', async () => {
    await ready();
    expect((await sendFn(req('gmail-send', goodSend, { jwt: null }))).status).toBe(401);
  });
  it('refuses other websites', async () => {
    const w = await ready();
    expect((await sendFn(req('gmail-send', goodSend, { origin: 'https://evil.example' }))).status).toBe(403);
    expect(w.gmailCalls.length).toBe(0);
  });
  it('cannot send for an invoice that is not the caller\'s', async () => {
    const w = await ready();
    const r = await sendFn(req('gmail-send', { ...goodSend, invoiceId: '33333333-3333-3333-3333-333333333333' }));
    expect(await code(r)).toBe('not_found');
    expect(w.gmailCalls.length).toBe(0);
  });
  it('explains when the client has no email', async () => {
    const w = await ready();
    w.invoices[0].client_email = null;
    expect(await code(await sendFn(req('gmail-send', goodSend)))).toBe('no_client_email');
    expect(w.gmailCalls.length).toBe(0);
  });
  it('says so when Gmail is not connected', async () => {
    const w = newWorld();
    install(w);
    expect(await code(await sendFn(req('gmail-send', goodSend)))).toBe('not_connected');
  });
  it('forgets the connection when Google says access was revoked', async () => {
    const w = await ready();
    w.tokenResult = { ok: false, data: { error: 'invalid_grant' } };
    expect(await code(await sendFn(req('gmail-send', goodSend)))).toBe('reauth_required');
    expect(w.connection).toBeNull();
    expect(w.gmailCalls.length).toBe(0);
  });
  it('reports a Gmail failure honestly and records it as failed', async () => {
    const w = await ready();
    w.gmailResult = { status: 403, body: { error: { code: 403 } } };
    const r = await sendFn(req('gmail-send', goodSend));
    expect(r.status).toBe(502);
    expect(await code(r)).toBe('gmail_rejected');
    expect(w.followUps[0].status).toBe('failed');
  });
  it('stops after 30 sends in an hour', async () => {
    const w = await ready();
    w.recentSends = 30;
    expect(await code(await sendFn(req('gmail-send', goodSend)))).toBe('rate_limited');
    expect(w.gmailCalls.length).toBe(0);
  });
  it('rejects a file that is not a PDF', async () => {
    const w = await ready();
    const fake = Buffer.from('<html>not a pdf</html>').toString('base64');
    expect(await code(await sendFn(req('gmail-send', { ...goodSend, pdfBase64: fake })))).toBe('pdf_invalid');
    expect(w.gmailCalls.length).toBe(0);
  });
  it('rejects bad input', async () => {
    await ready();
    expect((await sendFn(req('gmail-send', { ...goodSend, kind: 'spam' }))).status).toBe(400);
    expect((await sendFn(req('gmail-send', { ...goodSend, invoiceId: 'not-a-uuid' }))).status).toBe(400);
    expect((await sendFn(req('gmail-send', { ...goodSend, subject: '' }))).status).toBe(400);
    expect((await sendFn(req('gmail-send', { ...goodSend, body: 'x'.repeat(5001) }))).status).toBe(400);
  });
  it('removes line breaks from the subject before sending', async () => {
    const w = await ready();
    await sendFn(req('gmail-send', { ...goodSend, subject: 'Hello\r\nBcc: attacker@evil.test' }));
    expect(decodeRaw(w.gmailCalls[0].raw)).not.toContain('\r\nBcc:');
  });
  it('never leaks internals in error replies', async () => {
    const w = await ready();
    w.gmailResult = { status: 500, body: { error: { message: 'internal secret detail', code: 500 } } };
    const text = await (await sendFn(req('gmail-send', goodSend))).text();
    expect(text).not.toContain('secret detail');
    expect(text).not.toContain('client-secret');
  });
});

describe('gmail-disconnect', () => {
  it('revokes at Google and deletes the connection', async () => {
    const w = newWorld();
    w.connection = { refresh_token_enc: encryptToken('1//to-revoke') };
    install(w);
    const r = await disconnectFn(req('gmail-disconnect', {}));
    expect(r.status).toBe(200);
    expect(w.revoked[0]).toBe('1//to-revoke');
    expect(w.connection).toBeNull();
  });
  it('still disconnects when nothing is stored', async () => {
    install(newWorld());
    expect((await disconnectFn(req('gmail-disconnect', {}))).status).toBe(200);
  });
});
