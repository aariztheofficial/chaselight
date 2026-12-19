import { daysPastDue, paymentStatus } from '../lib/aging';
import type { InvoiceOverview } from '../types';

export default function StatusBadge({ inv, today }: { inv: InvoiceOverview; today: string }) {
  const status = paymentStatus(inv);
  let label = 'Unpaid';
  let cls = 'bg-paper text-ink-soft border-line';
  if (status === 'paid') {
    label = 'Paid';
    cls = 'bg-paid-tint text-paid border-paid/20';
  } else if (daysPastDue(inv, today) > 0) {
    label = status === 'partial' ? 'Overdue · part paid' : 'Overdue';
    cls = 'bg-overdue-tint text-overdue border-overdue/20';
  } else if (status === 'partial') {
    label = 'Part paid';
    cls = 'bg-signal-tint text-signal-deep border-signal/40';
  }
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      {label}
    </span>
  );
}
