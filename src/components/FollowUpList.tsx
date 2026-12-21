import { useState } from 'react';
import { Link } from 'react-router-dom';
import ReminderModal from './ReminderModal';
import { outstandingCents, daysPastDue } from '../lib/aging';
import { formatCents, plural } from '../lib/format';
import { suggestTone, TONES } from '../lib/reminders';
import type { InvoiceOverview } from '../types';

/** Overdue invoices with a Remind button on each. The reminder opens right here. */
export default function FollowUpList({
  list,
  today,
  onLogged,
}: {
  list: InvoiceOverview[];
  today: string;
  onLogged?: () => void;
}) {
  const [selected, setSelected] = useState<InvoiceOverview | null>(null);

  return (
    <>
      <ul className="divide-y divide-line">
        {list.map((inv) => {
          const days = daysPastDue(inv, today);
          const tone = TONES.find((t) => t.key === suggestTone(days))?.label ?? '';
          return (
            <li key={inv.id} className="flex items-center justify-between gap-3 py-3">
              <Link to={`/invoices/${inv.id}`} className="min-w-0 flex-1 no-underline">
                <p className="truncate font-medium">{inv.client_name}</p>
                <p className="truncate text-sm text-overdue">
                  {plural(days, 'day')} overdue · {formatCents(outstandingCents(inv), inv.currency)}
                </p>
                <p className="truncate text-xs text-ink-mute">{inv.invoice_number} · suggested: {tone}</p>
              </Link>
              <button
                type="button"
                className="btn-primary btn-small shrink-0"
                onClick={() => setSelected(inv)}
                aria-label={`Remind ${inv.client_name} about invoice ${inv.invoice_number}`}
              >
                Remind
              </button>
            </li>
          );
        })}
      </ul>
      {selected && (
        <ReminderModal open onClose={() => setSelected(null)} inv={selected} today={today} onLogged={onLogged} />
      )}
    </>
  );
}
