import type { Payment } from '../types';

export interface MonthBar {
  key: string; // YYYY-MM
  label: string;
  cents: number;
}

/** Money received per month for one currency, oldest month first. */
export function monthlyCollected(
  payments: Payment[],
  currencyOf: Map<string, string>,
  currency: string,
  today: string,
  months = 6,
): MonthBar[] {
  const [y, m] = today.split('-').map(Number);
  const bars: MonthBar[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    bars.push({ key, label: new Intl.DateTimeFormat(undefined, { month: 'short', timeZone: 'UTC' }).format(d), cents: 0 });
  }
  for (const p of payments) {
    if (currencyOf.get(p.invoice_id) !== currency) continue;
    const bar = bars.find((b) => b.key === p.paid_on.slice(0, 7));
    if (bar) bar.cents += Math.round(p.amount * 100);
  }
  return bars;
}

export function firstDayMonthsAgo(today: string, months: number): string {
  const [y, m] = today.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 - (months - 1), 1));
  return d.toISOString().slice(0, 10);
}
