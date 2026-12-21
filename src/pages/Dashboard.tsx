import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../components/Alert';
import AgingBar from '../components/AgingBar';
import { Count, Money } from '../components/Animated';
import CashChart from '../components/CashChart';
import EmptyState from '../components/EmptyState';
import FollowUpList from '../components/FollowUpList';
import InvoiceList from '../components/InvoiceList';
import Spinner from '../components/Spinner';
import StatCard from '../components/StatCard';
import { useToast } from '../components/Toast';
import { fetchFollowUpsSince, fetchPaymentsSince } from '../lib/api';
import { emptySummary, summarize, upcoming } from '../lib/aging';
import { firstDayMonthsAgo, monthlyCollected } from '../lib/charts';
import { downloadInvoicesCsv } from '../lib/csv';
import { filterAndSort, STATUS_FILTERS, type StatusFilter } from '../lib/filter';
import { groupForReminders } from '../lib/followups';
import { addDaysISO, daysBetween, formatCents, formatDate, plural, todayISO } from '../lib/format';
import { useBusiness } from '../lib/useBusiness';
import { useInvoices } from '../lib/useInvoices';
import type { FollowUp, Payment } from '../types';

const icon = {
  width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 1.9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const,
};

function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function Dashboard() {
  const business = useBusiness();
  const toast = useToast();
  const { invoices, error, reload, loading } = useInvoices();
  const today = useMemo(() => todayISO(), []);
  const [picked, setPicked] = useState<string | null>(null);
  const [tab, setTab] = useState<StatusFilter>('all');
  const [payments, setPayments] = useState<Payment[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);

  const loadExtras = () => {
    fetchPaymentsSince(firstDayMonthsAgo(today, 6)).then(setPayments).catch(() => setPayments([]));
    fetchFollowUpsSince(addDaysISO(today, -30)).then(setFollowUps).catch(() => setFollowUps([]));
  };
  useEffect(() => {
    if (invoices && invoices.length > 0) loadExtras();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoices]);

  const summaries = useMemo(() => (invoices ? summarize(invoices, today) : []), [invoices, today]);
  const currencies = useMemo(() => {
    const set = new Set(summaries.map((s) => s.currency));
    (invoices ?? []).forEach((i) => set.add(i.currency));
    return [...set];
  }, [summaries, invoices]);
  const currency = picked && currencies.includes(picked) ? picked : currencies[0] ?? 'USD';
  const summary = summaries.find((s) => s.currency === currency) ?? emptySummary(currency);

  const currencyOf = useMemo(() => new Map((invoices ?? []).map((i) => [i.id, i.currency])), [invoices]);
  const bars = useMemo(() => monthlyCollected(payments, currencyOf, currency, today, 6), [payments, currencyOf, currency, today]);
  const paidThisMonth = bars[bars.length - 1]?.cents ?? 0;

  const inCurrency = (invoices ?? []).filter((i) => i.currency === currency);
  const groups = groupForReminders(inCurrency, followUps, today);
  const chase = (groups.followUpRequired.length > 0 ? groups.followUpRequired : groups.overdue).slice(0, 3);
  const soon = invoices ? upcoming(invoices, currency, today, 4) : [];
  const listed = invoices
    ? filterAndSort(invoices, { q: '', status: tab, bucket: null, sort: tab === 'paid' ? 'due_desc' : 'due_asc' }, today).slice(0, 5)
    : [];

  function onExport() {
    if (!invoices || invoices.length === 0) {
      toast.show('There are no invoices to export yet.', 'info');
      return;
    }
    downloadInvoicesCsv(invoices, today);
    toast.show('CSV saved to your Downloads.');
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-medium text-accent">{new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())}</p>
        <h1 className="mt-1 text-2xl md:text-3xl">{greeting()}{business.name ? `, ${business.name}` : ''}</h1>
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
              label="Total unpaid" value={<Money cents={summary.unpaidCents} currency={currency} />}
              sub={plural(summary.unpaidCount, 'invoice')}
              icon={<svg {...icon}><path d="M4 7h16v12H4z" /><path d="M4 7l3-3h10l3 3" /><circle cx="12" cy="13" r="2.5" /></svg>}
            />
            <StatCard
              label="Overdue amount" value={<Money cents={summary.overdueCents} currency={currency} />} tone={summary.overdueCents > 0 ? 'danger' : 'default'}
              sub={summary.overdueCents > 0 ? 'Needs follow-up' : 'Nothing overdue'}
              icon={<svg {...icon}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>}
            />
            <StatCard
              label="Overdue invoices" value={<Count n={summary.overdueCount} />} tone={summary.overdueCount > 0 ? 'danger' : 'default'}
              icon={<svg {...icon}><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5" /></svg>}
            />
            <StatCard
              label="Paid this month" value={<Money cents={paidThisMonth} currency={currency} />} tone="good"
              icon={<svg {...icon}><circle cx="12" cy="12" r="9" /><path d="M8 12.5l3 3 5-6" /></svg>}
            />
          </div>

          <section className="card relative overflow-hidden" aria-labelledby="today-heading">
            <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full" style={{ background: 'radial-gradient(circle, rgb(var(--glow) / 0.22), transparent 65%)' }} />
            <h2 id="today-heading" className="relative text-lg">What to do today</h2>
            <ul className="relative mt-3 grid gap-2 sm:grid-cols-3">
              <li className="rounded-xl border border-line bg-paper/60 p-3">
                <p className="text-2xl font-bold tabular-nums text-overdue">{groups.followUpRequired.length}</p>
                <p className="text-sm text-ink-soft">to follow up</p>
              </li>
              <li className="rounded-xl border border-line bg-paper/60 p-3">
                <p className="text-2xl font-bold tabular-nums">{groups.dueToday.length}</p>
                <p className="text-sm text-ink-soft">due today</p>
              </li>
              <li className="rounded-xl border border-line bg-paper/60 p-3">
                <p className="text-2xl font-bold tabular-nums">{groups.upcoming.length}</p>
                <p className="text-sm text-ink-soft">coming in 2 weeks</p>
              </li>
            </ul>
            <Link to="/reminders" className="link relative mt-3 inline-block text-sm">Open the reminders workspace →</Link>
          </section>

          <div className="grid gap-5 lg:grid-cols-3">
            <div className="space-y-5 lg:col-span-2">
              <section className="card" aria-labelledby="follow-heading">
                <div className="flex items-center justify-between gap-3">
                  <h2 id="follow-heading" className="text-lg">Follow up today</h2>
                  {groups.overdue.length > 3 && <Link to="/reminders" className="link text-sm">See all {groups.overdue.length}</Link>}
                </div>
                {chase.length === 0 ? (
                  <p className="mt-2 text-ink-soft">Nothing is overdue. You're all caught up.</p>
                ) : (
                  <FollowUpList list={chase} today={today} onLogged={loadExtras} />
                )}
              </section>
              <AgingBar summary={summary} />
              <CashChart bars={bars} currency={currency} />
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
                              <span className="block truncate font-semibold">{i.client_name}</span>
                              <span className="block truncate text-sm text-ink-mute">
                                {d === 0 ? 'Due today' : `Due in ${plural(d, 'day')}`} · {formatDate(i.due_date)}
                              </span>
                            </span>
                            <span className="shrink-0 font-semibold tabular-nums">{formatCents(Math.round((i.amount - i.paid_amount) * 100), i.currency)}</span>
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
                </div>
              </section>
            </div>
          </div>

          <section aria-labelledby="inv-heading" className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 id="inv-heading" className="text-lg">Recent invoices</h2>
              <Link to="/invoices" className="link text-sm">View all</Link>
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter invoices">
              {STATUS_FILTERS.map((f) => (
                <button key={f.key} type="button" className="chip" aria-pressed={tab === f.key} onClick={() => setTab(f.key)}>{f.label}</button>
              ))}
            </div>
            {listed.length === 0 ? <p className="card text-ink-soft">No invoices match this filter.</p> : <InvoiceList list={listed} today={today} />}
          </section>
        </>
      )}
    </div>
  );
}
