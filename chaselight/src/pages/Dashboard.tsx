import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../components/Alert';
import AgingBar from '../components/AgingBar';
import EmptyState from '../components/EmptyState';
import FollowUpList from '../components/FollowUpList';
import InvoiceList from '../components/InvoiceList';
import Spinner from '../components/Spinner';
import StatCard from '../components/StatCard';
import { useAuth } from '../context/AuthContext';
import { fetchPaymentsSince } from '../lib/api';
import { emptySummary, followUps, summarize, upcoming } from '../lib/aging';
import { downloadInvoicesCsv } from '../lib/csv';
import { filterAndSort, STATUS_FILTERS, type StatusFilter } from '../lib/filter';
import { formatCents, formatDate, plural, todayISO, daysBetween } from '../lib/format';
import { useInvoices } from '../lib/useInvoices';

const icon = {
  width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 1.9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const,
};

export default function Dashboard() {
  const { user } = useAuth();
  const { invoices, error, reload, loading } = useInvoices();
  const today = useMemo(() => todayISO(), []);
  const sender = String(user?.user_metadata?.business_name ?? '');
  const [picked, setPicked] = useState<string | null>(null);
  const [tab, setTab] = useState<StatusFilter>('all');
  const [paidThisMonth, setPaidThisMonth] = useState<Record<string, number>>({});
  const [exportMsg, setExportMsg] = useState<string | null>(null);

  // "Paid this month" needs payment dates, which the invoice list does not carry.
  useEffect(() => {
    if (!invoices || invoices.length === 0) return;
    const currencyOf = new Map(invoices.map((i) => [i.id, i.currency]));
    fetchPaymentsSince(`${today.slice(0, 8)}01`)
      .then((rows) => {
        const sums: Record<string, number> = {};
        for (const p of rows) {
          const cur = currencyOf.get(p.invoice_id);
          if (cur) sums[cur] = (sums[cur] ?? 0) + Math.round(p.amount * 100);
        }
        setPaidThisMonth(sums);
      })
      .catch(() => setPaidThisMonth({}));
  }, [invoices, today]);

  const summaries = useMemo(() => (invoices ? summarize(invoices, today) : []), [invoices, today]);
  const currencies = useMemo(() => {
    const set = new Set(summaries.map((s) => s.currency));
    (invoices ?? []).forEach((i) => set.add(i.currency));
    return [...set];
  }, [summaries, invoices]);
  const currency = picked && currencies.includes(picked) ? picked : currencies[0] ?? 'USD';
  const summary = summaries.find((s) => s.currency === currency) ?? emptySummary(currency);

  const chase = invoices ? followUps(invoices, currency, today, 3) : [];
  const soon = invoices ? upcoming(invoices, currency, today, 4) : [];
  const listed = invoices
    ? filterAndSort(invoices, { q: '', status: tab, bucket: null, sort: tab === 'paid' ? 'due_desc' : 'due_asc' }, today).slice(0, 5)
    : [];

  function onExport() {
    if (!invoices || invoices.length === 0) {
      setExportMsg('There are no invoices to export yet.');
      return;
    }
    downloadInvoicesCsv(invoices, today);
    setExportMsg('Your CSV file was saved to your Downloads.');
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl md:text-3xl">Dashboard</h1>
        <p className="text-ink-soft">Here's your payment overview.</p>
      </div>

      {error && (
        <Alert tone="error">
          <p>{error}</p>
          <button type="button" className="link mt-2" onClick={() => void reload()}>Try again</button>
        </Alert>
      )}
      {loading && <Spinner label="Loading your invoices" />}

      {invoices && invoices.length === 0 && (
        <EmptyState title="No invoices yet" text="Add your first invoice and ChaseLight will show who owes you money and who to follow up with.">
          <Link to="/invoices/new" className="btn-primary">Add your first invoice</Link>
        </EmptyState>
      )}

      {invoices && invoices.length > 0 && (
        <>
          {currencies.length > 1 && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Currency">
              {currencies.map((c) => (
                <button key={c} type="button" className="chip" aria-pressed={c === currency} onClick={() => setPicked(c)}>{c}</button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              label="Total unpaid" value={formatCents(summary.unpaidCents, currency)}
              sub={plural(summary.unpaidCount, 'invoice')}
              icon={<svg {...icon}><path d="M4 7h16v12H4z" /><path d="M4 7l3-3h10l3 3" /><circle cx="12" cy="13" r="2.5" /></svg>}
            />
            <StatCard
              label="Overdue amount" value={formatCents(summary.overdueCents, currency)} tone={summary.overdueCents > 0 ? 'danger' : 'default'}
              sub={summary.overdueCents > 0 ? 'Needs follow-up' : 'Nothing overdue'}
              icon={<svg {...icon}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>}
            />
            <StatCard
              label="Overdue invoices" value={String(summary.overdueCount)} tone={summary.overdueCount > 0 ? 'danger' : 'default'}
              icon={<svg {...icon}><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5" /></svg>}
            />
            <StatCard
              label="Paid this month" value={formatCents(paidThisMonth[currency] ?? 0, currency)} tone="good"
              icon={<svg {...icon}><circle cx="12" cy="12" r="9" /><path d="M8 12.5l3 3 5-6" /></svg>}
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            <div className="space-y-5 lg:col-span-2">
              <section className="card" aria-labelledby="follow-heading">
                <div className="flex items-center justify-between gap-3">
                  <h2 id="follow-heading" className="text-lg">Follow up today</h2>
                  {summary.overdueCount > 3 && <Link to="/reminders" className="link text-sm">See all {summary.overdueCount}</Link>}
                </div>
                {chase.length === 0 ? (
                  <p className="mt-2 text-ink-soft">Nothing is overdue. You're all caught up.</p>
                ) : (
                  <FollowUpList list={chase} today={today} sender={sender} />
                )}
              </section>
              <AgingBar summary={summary} />
            </div>

            <div className="space-y-5">
              <section className="card" aria-labelledby="upcoming-heading">
                <h2 id="upcoming-heading" className="text-lg">Upcoming payments</h2>
                {soon.length === 0 ? (
                  <p className="mt-2 text-ink-soft">No payments are coming due.</p>
                ) : (
                  <ul className="mt-2 divide-y divide-line">
                    {soon.map((i) => {
                      const d = daysBetween(today, i.due_date);
                      return (
                        <li key={i.id}>
                          <Link to={`/invoices/${i.id}`} className="flex min-h-[56px] items-center justify-between gap-3 py-2 no-underline">
                            <span className="min-w-0">
                              <span className="block truncate font-medium">{i.client_name}</span>
                              <span className="block truncate text-sm text-ink-mute">
                                {d === 0 ? 'Due today' : `Due in ${plural(d, 'day')}`} · {formatDate(i.due_date)}
                              </span>
                            </span>
                            <span className="shrink-0 font-medium tabular-nums">{formatCents(Math.round((i.amount - i.paid_amount) * 100), i.currency)}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              <section className="card" aria-labelledby="quick-heading">
                <h2 id="quick-heading" className="text-lg">Quick actions</h2>
                <div className="mt-3 grid gap-2.5">
                  <Link to="/invoices/new" className="btn-primary">+ Add invoice</Link>
                  <Link to="/reminders" className="btn-secondary">Generate reminder</Link>
                  <button type="button" className="btn-secondary" onClick={onExport}>Export CSV</button>
                  {exportMsg && <p role="status" className="text-sm text-ink-soft">{exportMsg}</p>}
                </div>
              </section>
            </div>
          </div>

          <section aria-labelledby="inv-heading" className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 id="inv-heading" className="text-lg">Invoices</h2>
              <Link to="/invoices" className="link text-sm">View all</Link>
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter invoices">
              {STATUS_FILTERS.map((f) => (
                <button key={f.key} type="button" className="chip" aria-pressed={tab === f.key} onClick={() => setTab(f.key)}>{f.label}</button>
              ))}
            </div>
            {listed.length === 0 ? (
              <p className="card text-ink-soft">No invoices match this filter.</p>
            ) : (
              <InvoiceList list={listed} today={today} />
            )}
          </section>
        </>
      )}
    </div>
  );
}
