import type { InvoiceOverview, ReminderTone } from '../types';
import { daysPastDue, outstandingCents } from './aging';
import { addDaysISO, formatCents, formatDate, plural } from './format';

export const TONES: { key: ReminderTone; label: string; hint: string }[] = [
  { key: 'friendly', label: 'Friendly', hint: 'A light nudge' },
  { key: 'firm', label: 'Firm', hint: 'Clear and direct' },
  { key: 'final', label: 'Final', hint: 'Last notice' },
];

/** Which tone fits how late the invoice is. Only a suggestion: the user picks. */
export function suggestTone(daysOverdue: number): ReminderTone {
  if (daysOverdue > 21) return 'final';
  if (daysOverdue > 7) return 'firm';
  return 'friendly';
}

export interface Reminder {
  subject: string;
  body: string;
}

function dueClause(inv: InvoiceOverview, today: string): string {
  const d = daysPastDue(inv, today);
  const due = formatDate(inv.due_date);
  if (d > 0) return `was due on ${due} and is now ${plural(d, 'day')} overdue`;
  if (d === 0) return `is due today (${due})`;
  return `is due on ${due}, in ${plural(-d, 'day')}`;
}

export function buildReminder(tone: ReminderTone, inv: InvoiceOverview, today: string, sender: string): Reminder {
  const owed = formatCents(outstandingCents(inv), inv.currency);
  const total = formatCents(Math.round(inv.amount * 100), inv.currency);
  const paid = formatCents(Math.round(inv.paid_amount * 100), inv.currency);
  const partial = inv.paid_amount > 0 ? ` I have received ${paid} so far, which leaves ${owed} outstanding.` : '';
  const link = inv.payment_link ? `\n\nYou can pay here: ${inv.payment_link}` : '';
  const hi = `Hi ${inv.client_name},`;
  const sign = sender.trim() || '[Your name]';
  const clause = dueClause(inv, today);
  const deadline = formatDate(addDaysISO(today, 3));

  if (tone === 'friendly') {
    return {
      subject: `Friendly reminder: invoice ${inv.invoice_number} (${owed})`,
      body:
        `${hi}\n\nI hope you are doing well. This is a quick reminder that invoice ${inv.invoice_number} for ${total} ${clause}.${partial}${link}` +
        `\n\nIf you have already sent the payment, thank you, and please ignore this note. Otherwise, let me know if you have any questions.\n\nThanks,\n${sign}`,
    };
  }
  if (tone === 'firm') {
    return {
      subject: `Payment overdue: invoice ${inv.invoice_number} (${owed})`,
      body:
        `${hi}\n\nI am following up on invoice ${inv.invoice_number} for ${total}, which ${clause}.${partial} I have not yet received payment.` +
        `\n\nPlease arrange payment of ${owed} by ${deadline}.${link}` +
        `\n\nIf there is a problem with the invoice, please tell me right away so we can sort it out.\n\nRegards,\n${sign}`,
    };
  }
  return {
    subject: `Final reminder: invoice ${inv.invoice_number} (${owed})`,
    body:
      `${hi}\n\nThis is a final reminder that invoice ${inv.invoice_number} for ${total} ${clause}.${partial} Despite earlier reminders, it remains unpaid.` +
      `\n\nPlease pay ${owed} in full by ${deadline}.${link}` +
      `\n\nIf I do not receive payment or hear from you by then, I will have to pause any ongoing work and look at other ways to recover the amount. I would much prefer to resolve this directly, so please reply today.\n\nRegards,\n${sign}`,
  };
}

export function mailtoHref(email: string, r: Reminder): string {
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(r.subject)}&body=${encodeURIComponent(r.body)}`;
}

export function whatsappHref(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/** The first message: sending an invoice to a client. */
export function buildInvoiceMessage(inv: InvoiceOverview, today: string, sender: string): Reminder {
  const owed = formatCents(outstandingCents(inv), inv.currency);
  const total = formatCents(Math.round(inv.amount * 100), inv.currency);
  const link = inv.payment_link ? `\n\nYou can pay here: ${inv.payment_link}` : '';
  const what = inv.description?.trim() ? ` for ${inv.description.trim()}` : '';
  const sign = sender.trim() || '[Your name]';
  const d = daysPastDue(inv, today);
  const when = d > 0 ? `which was due on ${formatDate(inv.due_date)}` : `which is due on ${formatDate(inv.due_date)}`;
  return {
    subject: `Invoice ${inv.invoice_number}${sender.trim() ? ` from ${sender.trim()}` : ''}: ${owed}`,
    body:
      `Hi ${inv.client_name},\n\nPlease find invoice ${inv.invoice_number}${what} for ${total}, ${when}.` +
      `${link}\n\nIf you have any questions, just reply to this message.\n\nThank you,\n${sign}`,
  };
}
