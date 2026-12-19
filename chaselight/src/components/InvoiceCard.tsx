import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import { dueLabel, isOverdue, outstandingCents, paymentStatus } from '../lib/aging';
import { formatCents, formatDate, formatMoney } from '../lib/format';
import type { InvoiceOverview } from '../types';

export default function InvoiceCard({ inv, today }: { inv: InvoiceOverview; today: string }) {
  const status = paymentStatus(inv);
  const overdue = isOverdue(inv, today);
  const shown = status === 'paid' ? formatMoney(inv.amount, inv.currency) : formatCents(outstandingCents(inv), inv.currency);

  return (
    <Link
      to={`/invoices/${inv.id}`}
      className="card block no-underline transition-colors hover:border-ink-mute"
      aria-label={`${inv.client_name}, invoice ${inv.invoice_number}, ${shown}, ${dueLabel(inv, today)}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold">{inv.client_name}</p>
          <p className="truncate text-sm text-ink-mute">{inv.invoice_number}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-semibold tabular-nums">{shown}</p>
          {status === 'partial' && (
            <p className="text-xs text-ink-mute">of {formatMoney(inv.amount, inv.currency)}</p>
          )}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <StatusBadge inv={inv} today={today} />
        <span className={`text-sm ${overdue ? 'font-medium text-overdue' : 'text-ink-soft'}`}>
          {status === 'paid' ? `Due ${formatDate(inv.due_date)}` : dueLabel(inv, today)}
        </span>
      </div>
    </Link>
  );
}
