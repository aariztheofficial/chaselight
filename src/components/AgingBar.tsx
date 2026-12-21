import { Link } from 'react-router-dom';
import { BUCKETS, type CurrencySummary } from '../lib/aging';
import { formatCents } from '../lib/format';
import type { AgingBucket } from '../types';

const COLORS: Record<AgingBucket, string> = {
  current: '#4C8DFF',
  d1_7: '#FFC043',
  d8_14: '#FF9A1F',
  d15_30: '#FF6A13',
  d30_plus: '#E5372B',
};

/** Donut chart of unpaid money by how late it is, with a tappable legend. */
export default function AgingBar({ summary }: { summary: CurrencySummary }) {
  const R = 52;
  const C = 2 * Math.PI * R;
  const total = summary.unpaidCents;
  let offset = 0;

  return (
    <section className="card" aria-labelledby="aging-heading">
      <h2 id="aging-heading" className="text-lg">Aging overview</h2>
      <p className="text-sm text-ink-soft">How late your unpaid money is. Tap a row to see those invoices.</p>

      <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
        <div className="relative h-40 w-40 shrink-0">
          <svg viewBox="0 0 120 120" className="donut-in h-full w-full -rotate-90" role="img" aria-label={`Unpaid ${formatCents(total, summary.currency)}, overdue ${formatCents(summary.overdueCents, summary.currency)}`}>
            <circle cx="60" cy="60" r={R} fill="none" stroke="rgb(var(--line))" strokeWidth="14" />
            {total > 0 &&
              BUCKETS.map((b) => {
                const cents = summary.buckets[b.key].cents;
                if (!cents) return null;
                const len = (cents / total) * C;
                const el = (
                  <circle
                    key={b.key} cx="60" cy="60" r={R} fill="none" stroke={COLORS[b.key]} strokeWidth="14"
                    strokeDasharray={`${Math.max(len - 1.5, 0.5)} ${C}`} strokeDashoffset={-offset}
                  />
                );
                offset += len;
                return el;
              })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="px-4 text-base font-semibold leading-tight tabular-nums">{formatCents(summary.overdueCents, summary.currency)}</span>
            <span className="text-xs text-ink-mute">Overdue</span>
          </div>
        </div>

        <ul className="w-full divide-y divide-line">
          {BUCKETS.map((b) => {
            const { cents, count } = summary.buckets[b.key];
            return (
              <li key={b.key}>
                <Link
                  to={`/invoices?bucket=${b.key}&status=unpaid`}
                  className={`flex min-h-[44px] items-center justify-between gap-3 py-1.5 no-underline ${count === 0 ? 'text-ink-mute' : ''}`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: COLORS[b.key] }} aria-hidden="true" />
                    <span className="text-sm">{b.short}</span>
                    <span className="text-xs text-ink-mute">{count} {count === 1 ? 'invoice' : 'invoices'}</span>
                  </span>
                  <span className="text-sm font-medium tabular-nums">{formatCents(cents, summary.currency)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
