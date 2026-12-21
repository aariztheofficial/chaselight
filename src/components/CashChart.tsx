import { formatCents } from '../lib/format';
import type { MonthBar } from '../lib/charts';

/** Money received per month. Bars grow in when the chart appears. */
export default function CashChart({ bars, currency }: { bars: MonthBar[]; currency: string }) {
  const max = Math.max(1, ...bars.map((b) => b.cents));
  const total = bars.reduce((s, b) => s + b.cents, 0);
  return (
    <section className="card" aria-labelledby="cash-heading">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="cash-heading" className="text-lg">Cash collected</h2>
          <p className="text-sm text-ink-soft">Last 6 months</p>
        </div>
        <p className="text-right text-lg font-semibold tabular-nums">{formatCents(total, currency)}</p>
      </div>
      {total === 0 ? (
        <p className="mt-6 text-sm text-ink-mute">Payments you record will appear here.</p>
      ) : (
        <ul className="mt-5 flex h-36 items-end gap-2" aria-label="Money received each month">
          {bars.map((b, i) => (
            <li key={b.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5" title={`${b.label}: ${formatCents(b.cents, currency)}`}>
              <span className="sr-only">{b.label}: {formatCents(b.cents, currency)}</span>
              <div className="flex w-full flex-1 items-end">
                <div
                  className="grow-y w-full rounded-t-lg"
                  style={{
                    height: `${Math.max(b.cents ? 6 : 2, (b.cents / max) * 100)}%`,
                    animationDelay: `${i * 70}ms`,
                    background: b.cents ? 'linear-gradient(180deg, #ff9448, #ff5a00)' : 'rgb(var(--line))',
                    boxShadow: b.cents ? '0 0 18px -4px rgb(var(--glow) / 0.55)' : undefined,
                  }}
                />
              </div>
              <span className="text-[11px] font-medium text-ink-mute" aria-hidden="true">{b.label}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
