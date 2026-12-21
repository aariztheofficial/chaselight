import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../components/Alert';
import EmptyState from '../components/EmptyState';
import FollowUpList from '../components/FollowUpList';
import InvoiceList from '../components/InvoiceList';
import Spinner from '../components/Spinner';
import { fetchFollowUpsSince } from '../lib/api';
import { groupForReminders } from '../lib/followups';
import { addDaysISO, todayISO } from '../lib/format';
import { useInvoices } from '../lib/useInvoices';
import type { FollowUp } from '../types';

type Tab = 'followUpRequired' | 'overdue' | 'dueToday' | 'upcoming';

const TABS: { key: Tab; label: string; empty: string }[] = [
  { key: 'followUpRequired', label: 'Follow-up required', empty: 'Nobody needs a follow-up right now. Overdue invoices you contacted in the last 7 days are not listed here.' },
  { key: 'overdue', label: 'Overdue', empty: 'Nothing is overdue. You are all caught up.' },
  { key: 'dueToday', label: 'Due today', empty: 'No invoices are due today.' },
  { key: 'upcoming', label: 'Upcoming', empty: 'Nothing is due in the next 14 days.' },
];

export default function Reminders() {
  const { invoices, error, reload, loading } = useInvoices();
  const today = useMemo(() => todayISO(), []);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [tab, setTab] = useState<Tab>('followUpRequired');

  const loadFollowUps = () => {
    fetchFollowUpsSince(addDaysISO(today, -30)).then(setFollowUps).catch(() => setFollowUps([]));
  };
  useEffect(loadFollowUps, [today]);

  const groups = groupForReminders(invoices ?? [], followUps, today);
  const current = TABS.find((t) => t.key === tab) ?? TABS[0];
  const list = groups[tab];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl md:text-3xl">Reminders</h1>
        <p className="text-ink-soft">Who to follow up with today. You review every message before it goes out.</p>
      </div>

      {error && (
        <Alert tone="error">
          <p>{error}</p>
          <button type="button" className="link mt-2" onClick={() => void reload()}>Try again</button>
        </Alert>
      )}
      {loading && <Spinner label="Loading your invoices" />}

      {invoices && invoices.length === 0 && (
        <EmptyState title="Nothing to chase yet" text="Once you add invoices, anything due or overdue shows up here with a ready-to-send message.">
          <Link to="/invoices/new" className="btn-primary">Add an invoice</Link>
        </EmptyState>
      )}

      {invoices && invoices.length > 0 && (
        <>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Reminder groups">
            {TABS.map((t) => (
              <button
                key={t.key} type="button" role="tab" className="chip gap-2" aria-selected={tab === t.key} aria-pressed={tab === t.key}
                onClick={() => setTab(t.key)}
              >
                {t.label}
                <span className="rounded-full bg-black/20 px-2 py-0.5 text-xs tabular-nums">{groups[t.key].length}</span>
              </button>
            ))}
          </div>

          <section className="card" role="tabpanel" aria-label={current.label}>
            {list.length === 0 ? (
              <p className="text-ink-soft">{current.empty}</p>
            ) : tab === 'dueToday' || tab === 'upcoming' ? (
              <InvoiceList list={list} today={today} />
            ) : (
              <FollowUpList list={list} today={today} onLogged={loadFollowUps} />
            )}
          </section>
          <p className="text-sm text-ink-mute">
            "Follow-up required" means overdue with no follow-up recorded in the last 7 days. ChaseLight records a follow-up when Gmail
            accepts a message, or when you tell it you sent one by WhatsApp or email.
          </p>
        </>
      )}
    </div>
  );
}
