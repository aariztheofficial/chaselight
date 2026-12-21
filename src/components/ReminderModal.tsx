import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from './Alert';
import CopyButton from './CopyButton';
import Sheet from './Sheet';
import { useToast } from './Toast';
import { fetchPayments, logFollowUp } from '../lib/api';
import { daysPastDue } from '../lib/aging';
import { downloadPdf, buildInvoicePdf, bytesToBase64 } from '../lib/pdf';
import { getGmailConnection, sendWithGmail, type GmailConnection } from '../lib/gmail';
import { whatsappUrl } from '../lib/phone';
import { buildInvoiceMessage, buildReminder, mailtoHref, suggestTone, TONES } from '../lib/reminders';
import { useBusiness } from '../lib/useBusiness';
import type { FollowUpChannel, InvoiceOverview, ReminderTone } from '../types';

type Mode = 'reminder' | 'invoice';

export default function ReminderModal({
  open,
  onClose,
  inv,
  today,
  mode = 'reminder',
  onLogged,
}: {
  open: boolean;
  onClose: () => void;
  inv: InvoiceOverview;
  today: string;
  mode?: Mode;
  onLogged?: () => void;
}) {
  const business = useBusiness();
  const toast = useToast();
  const suggested = suggestTone(daysPastDue(inv, today));
  const [tone, setTone] = useState<ReminderTone>(suggested);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [gmail, setGmail] = useState<GmailConnection | null | undefined>(undefined);
  const [step, setStep] = useState<'edit' | 'confirm'>('edit');
  const [attach, setAttach] = useState(true);
  const [busy, setBusy] = useState<'send' | 'pdf' | 'log' | null>(null);
  const [opened, setOpened] = useState<FollowUpChannel | null>(null);
  const [result, setResult] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const kind = mode === 'invoice' ? 'invoice' : tone;

  useEffect(() => {
    if (!open) return;
    const r = mode === 'invoice' ? buildInvoiceMessage(inv, today, business.sender) : buildReminder(tone, inv, today, business.sender);
    setSubject(r.subject);
    setBody(r.body);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, tone, mode, inv, today, business.sender]);

  useEffect(() => {
    if (!open) return;
    setTone(suggested);
    setStep('edit');
    setOpened(null);
    setResult(null);
    setGmail(undefined);
    getGmailConnection().then(setGmail).catch(() => setGmail(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function makePdf() {
    const payments = await fetchPayments(inv.id);
    return buildInvoicePdf({ inv, payments, business, today });
  }

  async function onDownload() {
    setBusy('pdf');
    try {
      const { bytes, fileName } = await makePdf();
      downloadPdf(bytes, fileName);
      toast.show('PDF saved to your Downloads.');
    } catch (e) {
      toast.show(e instanceof Error ? e.message : 'Could not create the PDF.', 'error');
    }
    setBusy(null);
  }

  async function onSendGmail() {
    setBusy('send');
    setResult(null);
    try {
      let pdfBase64: string | undefined;
      if (attach) {
        const { bytes } = await makePdf();
        pdfBase64 = bytesToBase64(bytes);
      }
      const r = await sendWithGmail({ invoiceId: inv.id, kind, subject, body, pdfBase64 });
      setResult({
        tone: 'success',
        text: `Gmail accepted your message to ${r.to}. Gmail does not confirm that it reached their inbox.`,
      });
      toast.show('Gmail accepted your message.');
      setStep('edit');
      onLogged?.();
    } catch (e) {
      setResult({ tone: 'error', text: `${e instanceof Error ? e.message : 'Something went wrong.'} Nothing was marked as sent.` });
      setStep('edit');
    }
    setBusy(null);
  }

  async function onMarkSent(channel: FollowUpChannel) {
    setBusy('log');
    try {
      await logFollowUp({ invoiceId: inv.id, channel, kind, recipient: channel === 'whatsapp' ? inv.client_phone : inv.client_email, subject });
      toast.show('Follow-up recorded.');
      setOpened(null);
      onLogged?.();
    } catch (e) {
      toast.show(e instanceof Error ? e.message : 'Could not record it.', 'error');
    }
    setBusy(null);
  }

  const title = mode === 'invoice' ? 'Send invoice' : 'Send a reminder';
  const waHref = whatsappUrl(inv.client_phone, body);

  return (
    <Sheet open={open} onClose={() => { if (busy !== 'send') onClose(); }} title={title}>
      <p className="text-sm text-ink-soft">
        ChaseLight never sends anything on its own. Read the message, change it if you like, then choose how to send it.
      </p>

      {step === 'confirm' ? (
        <div className="mt-4 space-y-4">
          <div className="rounded-xl border border-line bg-paper p-4 text-sm">
            <p><span className="text-ink-mute">From:</span> {gmail?.email}</p>
            <p><span className="text-ink-mute">To:</span> {inv.client_email}</p>
            <p className="break-words"><span className="text-ink-mute">Subject:</span> {subject}</p>
            <p className="mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap break-words text-ink-soft">{body}</p>
          </div>
          <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-sm">
            <input type="checkbox" className="h-5 w-5 accent-signal" checked={attach} onChange={(e) => setAttach(e.target.checked)} />
            Attach the invoice as a PDF
          </label>
          <p className="text-sm text-ink-mute">The email will be sent from your Gmail when you press the button below.</p>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" className="btn-secondary" onClick={() => setStep('edit')} disabled={busy === 'send'}>Back</button>
            <button type="button" className="btn-primary" onClick={onSendGmail} disabled={busy === 'send'}>
              {busy === 'send' ? 'Sending…' : 'Send now'}
            </button>
          </div>
        </div>
      ) : (
        <>
          {mode === 'reminder' && (
            <div className="mt-4 grid grid-cols-3 gap-2" role="group" aria-label="Reminder tone">
              {TONES.map((t) => (
                <button
                  key={t.key} type="button" aria-pressed={tone === t.key} onClick={() => setTone(t.key)}
                  className="chip w-full flex-col justify-center rounded-xl py-2 text-center"
                >
                  <span>{t.label}</span>
                  <span className="text-[11px] font-normal opacity-80">{t.key === suggested ? 'Suggested' : t.hint}</span>
                </button>
              ))}
            </div>
          )}

          <label htmlFor="reminder-subject" className="field-label mt-4">Subject (for email)</label>
          <input id="reminder-subject" className="field-input" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={200} />

          <label htmlFor="reminder-body" className="field-label mt-3">Message</label>
          <textarea
            id="reminder-body" className="field-input min-h-[210px] py-3 leading-relaxed"
            value={body} onChange={(e) => setBody(e.target.value)} maxLength={4000}
          />
          {!business.sender.trim() && (
            <p className="mt-1 text-sm text-ink-mute">
              Tip: add your name in <Link to="/settings#business" className="link">Settings</Link> so messages are signed for you.
            </p>
          )}

          {result && <div className="mt-4"><Alert tone={result.tone}>{result.text}</Alert></div>}

          {opened && (
            <div className="mt-4 rounded-xl border border-signal/40 bg-signal-tint p-3 text-sm">
              <p className="text-ink">
                {opened === 'whatsapp' ? 'WhatsApp' : 'Your email app'} opened with your message. Press Send there. ChaseLight cannot see whether you sent it.
              </p>
              <button type="button" className="btn-secondary btn-small mt-3" onClick={() => onMarkSent(opened)} disabled={busy === 'log'}>
                {busy === 'log' ? 'Saving…' : 'I sent it: record this follow-up'}
              </button>
            </div>
          )}

          <div className="mt-5 grid gap-3">
            {inv.client_phone ? (
              <a className="btn-primary" href={waHref} target="_blank" rel="noopener noreferrer" onClick={() => setOpened('whatsapp')}>
                Send via WhatsApp
              </a>
            ) : (
              <>
                <a className="btn-primary" href={waHref} target="_blank" rel="noopener noreferrer" onClick={() => setOpened('whatsapp')}>
                  Open WhatsApp and choose a contact
                </a>
                <p className="-mt-1 text-sm text-ink-mute">
                  No phone number saved for {inv.client_name}. <Link to={`/invoices/${inv.id}/edit`} className="link">Add one</Link> to open the chat directly.
                </p>
              </>
            )}

            {gmail === undefined ? (
              <button type="button" className="btn-secondary" disabled>Checking Gmail…</button>
            ) : gmail ? (
              <>
                <button type="button" className="btn-secondary" disabled={!inv.client_email || !subject.trim() || !body.trim()} onClick={() => { setResult(null); setStep('confirm'); }}>
                  Send with Gmail…
                </button>
                {!inv.client_email && (
                  <p className="-mt-1 text-sm text-ink-mute">
                    This client has no email. <Link to={`/invoices/${inv.id}/edit`} className="link">Add one</Link> to send with Gmail.
                  </p>
                )}
              </>
            ) : (
              <p className="rounded-xl border border-line p-3 text-sm text-ink-soft">
                Want to send from Gmail with the PDF attached? <Link to="/settings#integrations" className="link">Connect Gmail</Link> in Settings.
              </p>
            )}

            {inv.client_email ? (
              <a className="btn-secondary" href={mailtoHref(inv.client_email, { subject, body })} onClick={() => setOpened('email_app')}>
                Open in my email app
              </a>
            ) : null}

            <div className="grid grid-cols-2 gap-3">
              <CopyButton text={body} label="Copy message" className="btn-secondary" />
              <button type="button" className="btn-secondary" onClick={onDownload} disabled={busy === 'pdf'}>
                {busy === 'pdf' ? 'Preparing…' : 'Download PDF'}
              </button>
            </div>
          </div>
        </>
      )}
    </Sheet>
  );
}
