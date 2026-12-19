import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../components/Alert';
import EmptyState from '../components/EmptyState';
import FollowUpList from '../components/FollowUpList';
import InvoiceList from '../components/InvoiceList';
import Spinner from '../components/Spinner';
import { useAuth } from '../context/AuthContext';
import { daysPastDue, isOverdue, paymentStatus } from '../lib/aging';
import { todayISO } from '../lib/format';
import { useInvoices } from '../lib/useInvoices';

export default function Reminders() {
  const { user } = useAuth();
  const { invoices, error, reload, loading } = useInvoices();
  const today = useMemo(() => todayISO(), []);
  const sender = String(user?.user_metadata?.business_name ?? '');

  const overdue = (invoices ?? [])
    .filter((i) => isOverdue(i, today))
    .sort((a, b) => daysPastDue(b, today) - daysPastDue(a, today));
  const dueSoon = (invoices ?? [])
    .filter((i) => paymentStatus(i) !== 'paid' && daysPastDue(i, today) <= 0 && daysPastDue(i, today) >= -7)
    .sort((a, b) => a.due_date.localeCompare(b.due_date));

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
        <EmptyState title="Nothing to chase yet" text="Once you add invoices, anything overdue shows up here with a ready-to-send reminder.">
          <Link to="/invoices/new" className="btn-primary">Add an invoice</Link>
        </EmptyState>
      )}

      {invoices && invoices.length > 0 && (
        <>
          <section className="card" aria-labelledby="overdue-heading">
            <h2 id="overdue-heading" className="text-lg">Overdue: follow up now</h2>
            {overdue.length === 0 ? (
              <p className="mt-2 text-ink-soft">Nothing is overdue. You're all caught up.</p>
            ) : (
              <FollowUpList list={overdue} today={today} sender={sender} />
            )}
          </section>

          <section className="space-y-3" aria-labelledby="soon-heading">
            <h2 id="soon-heading" className="text-lg">Due in the next 7 days</h2>
            {dueSoon.length === 0 ? (
              <p className="card text-ink-soft">No invoices are due this week.</p>
            ) : (
              <InvoiceList list={dueSoon} today={today} />
            )}
          </section>
        </>
      )}
    </div>
  );
}
