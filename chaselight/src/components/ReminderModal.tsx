import { useEffect, useState } from 'react';
import Sheet from './Sheet';
import CopyButton from './CopyButton';
import { daysPastDue } from '../lib/aging';
import { buildReminder, mailtoHref, suggestTone, TONES, whatsappHref } from '../lib/reminders';
import type { InvoiceOverview, ReminderTone } from '../types';

export default function ReminderModal({
  open,
  onClose,
  inv,
  today,
  sender,
}: {
  open: boolean;
  onClose: () => void;
  inv: InvoiceOverview;
  today: string;
  sender: string;
}) {
  const suggested = suggestTone(daysPastDue(inv, today));
  const [tone, setTone] = useState<ReminderTone>(suggested);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  // Rebuild the message whenever the tone changes or the sheet is opened.
  useEffect(() => {
    if (!open) return;
    const r = buildReminder(tone, inv, today, sender);
    setSubject(r.subject);
    setBody(r.body);
  }, [open, tone, inv, today, sender]);

  useEffect(() => {
    if (open) setTone(suggested);
    // only when the sheet opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <Sheet open={open} onClose={onClose} title="Send a reminder">
      <p className="text-sm text-ink-soft">
        ChaseLight never sends anything for you. Read the message, change it if you like, then copy it or open it in
        your own app.
      </p>

      <div className="mt-4 grid grid-cols-3 gap-2" role="group" aria-label="Reminder tone">
        {TONES.map((t) => (
          <button
            key={t.key}
            type="button"
            aria-pressed={tone === t.key}
            onClick={() => setTone(t.key)}
            className="chip w-full flex-col justify-center rounded-lg py-2 text-center"
          >
            <span>{t.label}</span>
            <span className="text-[11px] font-normal opacity-80">{t.key === suggested ? 'Suggested' : t.hint}</span>
          </button>
        ))}
      </div>

      <label htmlFor="reminder-subject" className="field-label mt-4">Subject</label>
      <input id="reminder-subject" className="field-input" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={200} />

      <label htmlFor="reminder-body" className="field-label mt-3">Message</label>
      <textarea
        id="reminder-body"
        className="field-input min-h-[220px] py-3 leading-relaxed"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        maxLength={4000}
      />
      {!sender.trim() && (
        <p className="mt-1 text-sm text-ink-mute">
          Tip: add your name or business name in Settings and ChaseLight will sign your reminders for you.
        </p>
      )}

      <div className="mt-4 grid gap-3">
        <CopyButton text={body} label="Copy message" />
        {inv.client_email ? (
          <a className="btn-secondary" href={mailtoHref(inv.client_email, { subject, body })}>
            Open in email app
          </a>
        ) : (
          <p className="text-sm text-ink-mute">Add the client's email to this invoice to open the message in your email app.</p>
        )}
        <a className="btn-secondary" href={whatsappHref(body)} target="_blank" rel="noopener noreferrer">
          Share on WhatsApp
        </a>
        <CopyButton text={subject} label="Copy subject only" className="btn-secondary" />
      </div>
    </Sheet>
  );
}
