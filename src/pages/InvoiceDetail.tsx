import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Alert from '../components/Alert';
import ConfirmDialog from '../components/ConfirmDialog';
import PaymentForm from '../components/PaymentForm';
import ReminderModal from '../components/ReminderModal';
import Sheet from '../components/Sheet';
import Spinner from '../components/Spinner';
import StatusBadge from '../components/StatusBadge';
import { useToast } from '../components/Toast';
import { deleteInvoice, deletePayment, fetchFollowUps, fetchInvoice, fetchPayments } from '../lib/api';
import { dueLabel, isOverdue, outstandingCents, paymentStatus } from '../lib/aging';
import { channelLabel } from '../lib/followups';
import { formatCents, formatDate, formatMoney, todayISO } from '../lib/format';
import { buildInvoicePdf, downloadPdf } from '../lib/pdf';
import { useBusiness } from '../lib/useBusiness';
import type { FollowUp, InvoiceOverview, Payment } from '../types';

export default function InvoiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const business = useBusiness();
  const [params, setParams] = useSearchParams();
  const today = useMemo(() => todayISO(), []);

  const [inv, setInv] = useState<InvoiceOverview | null | undefined>(undefined); // undefined = loading, null = not found
  const [payments, setPayments] = useState<Payment[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sheet, setSheet] = useState<null | 'reminder' | 'invoice'>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [paymentToDelete, setPaymentToDelete] = useState<Payment | null>(null);
  const [busy, setBusy] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) {
      setInv(null);
      return;
    }
    try {
      setError(null);
      const found = await fetchInvoice(id);
      if (!found) {
        setInv(null);
        return;
      }
      const [pays, fups] = await Promise.all([fetchPayments(found.id), fetchFollowUps(found.id).catch(() => [] as FollowUp[])]);
      setInv(found);
      setPayments(pays);
      setFollowUps(fups);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  // Links like /invoices/<id>?remind=1 open the reminder straight away.
  useEffect(() => {
    if (inv && params.get('remind') === '1') {
      setSheet('reminder');
      const next = new URLSearchParams(params);
      next.delete('remind');
      setParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inv]);

  async function onDownloadPdf() {
    if (!inv) return;
    setPdfBusy(true);
    try {
      const { bytes, fileName } = await buildInvoicePdf({ inv, payments, business, today });
      downloadPdf(bytes, fileName);
      toast.show('PDF saved to your Downloads.');
    } catch (e) {
      toast.show(e instanceof Error ? e.message : 'Could not create the PDF.', 'error');
    }
    setPdfBusy(false);
  }

  async function onDeleteInvoice() {
    if (!inv) return;
    setBusy(true);
    setActionError(null);
    try {
      await deleteInvoice(inv.id);
      toast.show('Invoice deleted.');
      navigate('/invoices', { replace: true });
    } catch (e) {
      setBusy(false);
      setActionError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    }
  }

  async function onDeletePayment() {
    if (!paymentToDelete) return;
    setBusy(true);
    setActionError(null);
    try {
      await deletePayment(paymentToDelete.id);
      setPaymentToDelete(null);
      setBusy(false);
      toast.show('Payment removed.');
      await load();
    } catch (e) {
      setBusy(false);
      setActionError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    }
  }

  if (error) {
    return (
      <div className="space-y-4">
        <Link to="/invoices" className="link">← Invoices</Link>
        <Alert tone="error">
          <p>{error}</p>
          <button type="button" className="link mt-2" onClick={() => void load()}>Try again</button>
        </Alert>
      </div>
    );
  }
  if (inv === undefined) return <Spinner label="Loading invoice" />;
  if (inv === null) {
    return (
      <div className="space-y-4">
        <Link to="/invoices" className="link">← Invoices</Link>
        <div className="card">
          <h1 className="text-xl">Invoice not found</h1>
          <p className="mt-1 text-ink-soft">It may have been deleted, or it is not in your account.</p>
        </div>
      </div>
    );
  }

  const status = paymentStatus(inv);
  const owed = outstandingCents(inv);
  const paidPct = Math.min(100, Math.round((inv.paid_amount / inv.amount) * 100));
  const overdue = isOverdue(inv, today);

  return (
    <div className="space-y-5">
      <Link to="/invoices" className="link inline-block py-2">← Invoices</Link>

      <div className="card space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-2xl">{inv.client_name}</h1>
            <p className="text-ink-soft">Invoice {inv.invoice_number}</p>
            {inv.description && <p className="mt-1 text-sm text-ink-mute">{inv.description}</p>}
            {(inv.client_email || inv.client_phone) && (
              <p className="mt-1 truncate text-sm text-ink-mute">{[inv.client_email, inv.client_phone].filter(Boolean).join(' · ')}</p>
            )}
          </div>
          <StatusBadge inv={inv} today={today} />
        </div>

        <div>
          <p className="text-sm text-ink-soft">{status === 'paid' ? 'Total paid' : 'Still owed'}</p>
          <p className={`text-4xl font-bold tracking-tight tabular-nums ${overdue ? 'text-overdue' : status === 'paid' ? 'text-paid' : ''}`}>
            {status === 'paid' ? formatMoney(inv.amount, inv.currency) : formatCents(owed, inv.currency)}
          </p>
          {status !== 'paid' && <p className={`text-sm ${overdue ? 'font-semibold text-overdue' : 'text-ink-mute'}`}>{dueLabel(inv, today)}</p>}
        </div>

        <div>
          <div
            className="h-2.5 w-full overflow-hidden rounded-full bg-paper" role="progressbar"
            aria-valuemin={0} aria-valuemax={100} aria-valuenow={paidPct} aria-label="Share of the invoice paid"
          >
            <div className="grow-x h-full rounded-full bg-paid" style={{ width: `${paidPct}%` }} />
          </div>
          <p className="mt-1 text-sm text-ink-mute">
            {formatMoney(inv.paid_amount, inv.currency)} paid of {formatMoney(inv.amount, inv.currency)}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {status !== 'paid' && <button type="button" className="btn-primary" onClick={() => setSheet('reminder')}>Send reminder</button>}
          {status !== 'paid' && <button type="button" className="btn-secondary" onClick={() => setPayOpen(true)}>Record payment</button>}
          <button type="button" className="btn-secondary" onClick={() => setSheet('invoice')}>Send invoice</button>
          <button type="button" className="btn-secondary" onClick={() => setSheet(overdue ? 'reminder' : 'invoice')}>Share via WhatsApp</button>
          <button type="button" className="btn-secondary" onClick={onDownloadPdf} disabled={pdfBusy}>{pdfBusy ? 'Preparing PDF…' : 'Download PDF'}</button>
          <Link to={`/invoices/${inv.id}/edit`} className="btn-secondary">Edit invoice</Link>
        </div>

        {inv.payment_link && /^https?:\/\//i.test(inv.payment_link) && (
          <a href={inv.payment_link} target="_blank" rel="noopener noreferrer" className="btn-secondary w-full">Open payment link</a>
        )}
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <section className="card" aria-labelledby="details-heading">
          <h2 id="details-heading" className="text-lg">Details</h2>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            <dt className="text-ink-mute">Invoice date</dt><dd className="text-right">{formatDate(inv.invoice_date)}</dd>
            <dt className="text-ink-mute">Due date</dt><dd className="text-right">{formatDate(inv.due_date)}</dd>
            <dt className="text-ink-mute">Amount</dt><dd className="text-right">{formatMoney(inv.amount, inv.currency)}</dd>
            <dt className="text-ink-mute">Currency</dt><dd className="text-right">{inv.currency}</dd>
          </dl>
          {inv.notes && (
            <>
              <h3 className="mt-4 text-sm font-medium text-ink-soft">Notes</h3>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm">{inv.notes}</p>
            </>
          )}
        </section>

        <section className="card" aria-labelledby="history-heading">
          <h2 id="history-heading" className="text-lg">Payment history</h2>
          {payments.length === 0 ? (
            <p className="mt-2 text-ink-soft">No payments recorded yet.</p>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {payments.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-semibold tabular-nums">{formatMoney(p.amount, inv.currency)}</p>
                    <p className="truncate text-sm text-ink-mute">{formatDate(p.paid_on)}{p.note ? ` · ${p.note}` : ''}</p>
                  </div>
                  <button
                    type="button" className="btn-secondary btn-small shrink-0"
                    aria-label={`Remove payment of ${formatMoney(p.amount, inv.currency)} on ${formatDate(p.paid_on)}`}
                    onClick={() => { setActionError(null); setPaymentToDelete(p); }}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card" aria-labelledby="fu-heading">
        <h2 id="fu-heading" className="text-lg">Follow-up history</h2>
        {followUps.length === 0 ? (
          <p className="mt-2 text-ink-soft">No follow-ups recorded yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line">
            {followUps.map((f) => (
              <li key={f.id} className="py-3 text-sm">
                <p className={`font-medium ${f.status === 'failed' ? 'text-overdue' : ''}`}>{channelLabel(f)}</p>
                <p className="text-ink-mute">
                  {new Date(f.created_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                  {f.kind !== 'invoice' ? ` · ${f.kind} reminder` : ' · invoice'}
                  {f.recipient ? ` · ${f.recipient}` : ''}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div>
        <button type="button" className="btn-secondary !text-overdue" onClick={() => { setActionError(null); setDeleteOpen(true); }}>
          Delete invoice
        </button>
      </div>

      <ReminderModal
        open={sheet !== null} onClose={() => setSheet(null)} inv={inv} today={today}
        mode={sheet === 'invoice' ? 'invoice' : 'reminder'} onLogged={() => void load()}
      />

      <Sheet open={payOpen} onClose={() => setPayOpen(false)} title="Record a payment">
        <PaymentForm inv={inv} onCancel={() => setPayOpen(false)} onSaved={() => { setPayOpen(false); toast.show('Payment recorded.'); void load(); }} />
      </Sheet>

      <ConfirmDialog
        open={deleteOpen} title="Delete this invoice?" confirmLabel="Delete"
        message={`Invoice ${inv.invoice_number} and its payment history will be permanently deleted. This cannot be undone.`}
        busy={busy} error={actionError} onConfirm={onDeleteInvoice} onCancel={() => setDeleteOpen(false)}
      />
      <ConfirmDialog
        open={paymentToDelete !== null} title="Remove this payment?" confirmLabel="Remove"
        message="The invoice balance will go back up by this amount."
        busy={busy} error={actionError} onConfirm={onDeletePayment} onCancel={() => setPaymentToDelete(null)}
      />
    </div>
  );
}
