import type { AgingBucket, InvoiceOverview } from '../types';
import { agingBucket, isOverdue, paymentStatus } from './aging';

export type StatusFilter = 'all' | 'unpaid' | 'overdue' | 'paid';
export type SortKey = 'due_asc' | 'due_desc' | 'amount_desc' | 'amount_asc';

export const STATUS_FILTERS: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'unpaid', label: 'Unpaid' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'paid', label: 'Paid' },
];

export const SORTS: { key: SortKey; label: string }[] = [
  { key: 'due_asc', label: 'Due date: soonest first' },
  { key: 'due_desc', label: 'Due date: latest first' },
  { key: 'amount_desc', label: 'Amount: high to low' },
  { key: 'amount_asc', label: 'Amount: low to high' },
];

export interface Filters {
  q: string;
  status: StatusFilter;
  bucket: AgingBucket | null;
  sort: SortKey;
}

export function filterAndSort(list: InvoiceOverview[], f: Filters, today: string): InvoiceOverview[] {
  const q = f.q.trim().toLowerCase();
  const out = list.filter((inv) => {
    if (q) {
      const hay = `${inv.client_name} ${inv.invoice_number} ${inv.client_email ?? ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    const status = paymentStatus(inv);
    if (f.status === 'paid' && status !== 'paid') return false;
    if (f.status === 'unpaid' && status === 'paid') return false;
    if (f.status === 'overdue' && !isOverdue(inv, today)) return false;
    if (f.bucket && agingBucket(inv, today) !== f.bucket) return false;
    return true;
  });
  const by: Record<SortKey, (a: InvoiceOverview, b: InvoiceOverview) => number> = {
    due_asc: (a, b) => a.due_date.localeCompare(b.due_date),
    due_desc: (a, b) => b.due_date.localeCompare(a.due_date),
    amount_desc: (a, b) => b.amount - a.amount,
    amount_asc: (a, b) => a.amount - b.amount,
  };
  return out.sort(by[f.sort]);
}

export function parseStatus(v: string | null): StatusFilter {
  return STATUS_FILTERS.some((s) => s.key === v) ? (v as StatusFilter) : 'all';
}
export function parseSort(v: string | null): SortKey {
  return SORTS.some((s) => s.key === v) ? (v as SortKey) : 'due_asc';
}
export function parseBucket(v: string | null): AgingBucket | null {
  return ['current', 'd1_7', 'd8_14', 'd15_30', 'd30_plus'].includes(v ?? '') ? (v as AgingBucket) : null;
}
