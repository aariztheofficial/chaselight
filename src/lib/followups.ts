import { daysPastDue, isOverdue, paymentStatus } from './aging';
import { addDaysISO } from './format';
import type { FollowUp, InvoiceOverview } from '../types';

export interface ReminderGroups {
  dueToday: InvoiceOverview[];
  upcoming: InvoiceOverview[];
  overdue: InvoiceOverview[];
  followUpRequired: InvoiceOverview[];
}

/** Date (YYYY-MM-DD, UTC) of the most recent follow-up for each invoice. */
export function lastFollowUpDates(followUps: FollowUp[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const f of followUps) {
    if (f.status === 'failed') continue;
    const d = f.created_at.slice(0, 10);
    const prev = map.get(f.invoice_id);
    if (!prev || d > prev) map.set(f.invoice_id, d);
  }
  return map;
}

/** "Follow-up required": overdue and nobody has been contacted in the last `quietDays` days. */
export function groupForReminders(
  invoices: InvoiceOverview[],
  followUps: FollowUp[],
  today: string,
  quietDays = 7,
  upcomingDays = 14,
): ReminderGroups {
  const last = lastFollowUpDates(followUps);
  const unpaid = invoices.filter((i) => paymentStatus(i) !== 'paid');
  const overdue = unpaid
    .filter((i) => isOverdue(i, today))
    .sort((a, b) => daysPastDue(b, today) - daysPastDue(a, today));
  const cutoff = addDaysISO(today, -quietDays);
  return {
    dueToday: unpaid.filter((i) => daysPastDue(i, today) === 0),
    upcoming: unpaid
      .filter((i) => {
        const d = daysPastDue(i, today);
        return d < 0 && d >= -upcomingDays;
      })
      .sort((a, b) => a.due_date.localeCompare(b.due_date)),
    overdue,
    followUpRequired: overdue.filter((i) => {
      const l = last.get(i.id);
      return !l || l <= cutoff;
    }),
  };
}

export function channelLabel(f: FollowUp): string {
  if (f.channel === 'gmail') return f.status === 'sent' ? 'Gmail accepted the message' : 'Gmail could not send';
  if (f.channel === 'whatsapp') return 'WhatsApp, marked as sent by you';
  if (f.channel === 'email_app') return 'Email app, marked as sent by you';
  return 'Marked as followed up by you';
}
