import { Link } from 'react-router-dom';
import InvoiceCard from './InvoiceCard';
import StatusBadge from './StatusBadge';
import { dueLabel, isOverdue, outstandingCents, paymentStatus } from '../lib/aging';
import { formatCents, formatDate, formatMoney } from '../lib/format';
import type { InvoiceOverview } from '../types';

/** Cards on phones, a table on wider screens. */
export default function InvoiceList({ list, today }: { list: InvoiceOverview[]; today: string }) {
  return (
    <>
      <div className="space-y-3 md:hidden">
        {list.map((inv) => <InvoiceCard key={inv.id} inv={inv} today={today} />)}
      </div>

      <div className="card hidden overflow-hidden p-0 md:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Invoices</caption>
          <thead className="border-b border-line text-ink-mute">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Client</th>
              <th scope="col" className="px-4 py-3 font-medium">Invoice #</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Amount</th>
              <th scope="col" className="px-4 py-3 font-medium">Due date</th>
              <th scope="col" className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {list.map((inv) => {
              const status = paymentStatus(inv);
              const shown = status === 'paid' ? formatMoney(inv.amount, inv.currency) : formatCents(outstandingCents(inv), inv.currency);
              return (
                <tr key={inv.id} className="hover:bg-paper">
                  <td className="px-4 py-3">
                    <Link to={`/invoices/${inv.id}`} className="font-medium no-underline hover:underline">{inv.client_name}</Link>
                  </td>
                  <td className="px-4 py-3 text-ink-soft">{inv.invoice_number}</td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums">{shown}</td>
                  <td className="px-4 py-3">
                    <span className="text-ink-soft">{formatDate(inv.due_date)}</span>
                    {status !== 'paid' && (
                      <span className={`ml-2 text-xs ${isOverdue(inv, today) ? 'text-overdue' : 'text-ink-mute'}`}>{dueLabel(inv, today)}</span>
                    )}
                  </td>
                  <td className="px-4 py-3"><StatusBadge inv={inv} today={today} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
