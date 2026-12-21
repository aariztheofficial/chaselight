import type { AgingBucket, InvoiceOverview, PaymentStatus } from '../types';
import { daysBetween, plural, toCents } from './format';

export const BUCKETS: { key: AgingBucket; label: string; short: string }[] = [
  { key: 'current', label: 'Current (not due yet)', short: 'Current' },
  { key: 'd1_7', label: '1–7 days overdue', short: '1–7 days' },
  { key: 'd8_14', label: '8–14 days overdue', short: '8–14 days' },
  { key: 'd15_30', label: '15–30 days overdue', short: '15–30 days' },
  { key: 'd30_plus', label: 'Over 30 days overdue', short: '30+ days' },
];

export function outstandingCents(inv: Pick<InvoiceOverview, 'amount' | 'paid_amount'>): number {
  return Math.max(0, toCents(inv.amount) - toCents(inv.paid_amount));
}

export function paymentStatus(inv: Pick<InvoiceOverview, 'amount' | 'paid_amount'>): PaymentStatus {
  if (outstandingCents(inv) === 0) return 'paid';
  return toCents(inv.paid_amount) > 0 ? 'partial' : 'unpaid';
}

/** Positive = days past the due date. Zero or negative = not overdue. */
export function daysPastDue(inv: Pick<InvoiceOverview, 'due_date'>, today: string): number {
  return daysBetween(inv.due_date, today);
}

export function isOverdue(inv: InvoiceOverview, today: string): boolean {
  return paymentStatus(inv) !== 'paid' && daysPastDue(inv, today) > 0;
}

export function agingBucket(inv: InvoiceOverview, today: string): AgingBucket | null {
  if (paymentStatus(inv) === 'paid') return null;
  const d = daysPastDue(inv, today);
  if (d <= 0) return 'current';
  if (d <= 7) return 'd1_7';
  if (d <= 14) return 'd8_14';
  if (d <= 30) return 'd15_30';
  return 'd30_plus';
}

/** Short human text for a due date, e.g. "3 days overdue", "Due today", "Due in 5 days". */
export function dueLabel(inv: InvoiceOverview, today: string): string {
  if (paymentStatus(inv) === 'paid') return 'Paid';
  const d = daysPastDue(inv, today);
  if (d > 0) return `${plural(d, 'day')} overdue`;
  if (d === 0) return 'Due today';
  return `Due in ${plural(-d, 'day')}`;
}

export interface CurrencySummary {
  currency: string;
  unpaidCents: number;
  unpaidCount: number;
  overdueCents: number;
  overdueCount: number;
  dueSoonCents: number; // due within the next 14 days (not overdue)
  buckets: Record<AgingBucket, { cents: number; count: number }>;
}

function emptyBuckets(): CurrencySummary['buckets'] {
  return {
    current: { cents: 0, count: 0 },
    d1_7: { cents: 0, count: 0 },
    d8_14: { cents: 0, count: 0 },
    d15_30: { cents: 0, count: 0 },
    d30_plus: { cents: 0, count: 0 },
  };
}

export function emptySummary(currency: string): CurrencySummary {
  return { currency, unpaidCents: 0, unpaidCount: 0, overdueCents: 0, overdueCount: 0, dueSoonCents: 0, buckets: emptyBuckets() };
}

/** One summary per currency (amounts in different currencies are never added together). */
export function summarize(invoices: InvoiceOverview[], today: string): CurrencySummary[] {
  const map = new Map<string, CurrencySummary>();
  for (const inv of invoices) {
    const owed = outstandingCents(inv);
    if (owed === 0) continue;
    let s = map.get(inv.currency);
    if (!s) {
      s = { currency: inv.currency, unpaidCents: 0, unpaidCount: 0, overdueCents: 0, overdueCount: 0, dueSoonCents: 0, buckets: emptyBuckets() };
      map.set(inv.currency, s);
    }
    s.unpaidCents += owed;
    s.unpaidCount += 1;
    const bucket = agingBucket(inv, today) as AgingBucket;
    s.buckets[bucket].cents += owed;
    s.buckets[bucket].count += 1;
    const d = daysPastDue(inv, today);
    if (d > 0) {
      s.overdueCents += owed;
      s.overdueCount += 1;
    } else if (d >= -14) {
      s.dueSoonCents += owed;
    }
  }
  return [...map.values()].sort((a, b) => b.unpaidCents - a.unpaidCents);
}

/** Unpaid invoices that are not yet due, soonest first. */
export function upcoming(invoices: InvoiceOverview[], currency: string, today: string, limit = 5): InvoiceOverview[] {
  return invoices
    .filter((i) => i.currency === currency && paymentStatus(i) !== 'paid' && daysPastDue(i, today) <= 0)
    .sort((a, b) => a.due_date.localeCompare(b.due_date))
    .slice(0, limit);
}

/** Overdue invoices, most overdue first: who to chase today. */
export function followUps(invoices: InvoiceOverview[], currency: string, today: string, limit = 5): InvoiceOverview[] {
  return invoices
    .filter((i) => i.currency === currency && isOverdue(i, today))
    .sort((a, b) => daysPastDue(b, today) - daysPastDue(a, today) || outstandingCents(b) - outstandingCents(a))
    .slice(0, limit);
}
