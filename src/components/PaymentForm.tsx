import { useMemo, useState, type FormEvent } from 'react';
import Alert from './Alert';
import FormField from './FormField';
import { addPayment } from '../lib/api';
import { outstandingCents } from '../lib/aging';
import { formatCents, todayISO } from '../lib/format';
import { parseAmount, validatePaymentForm, type PaymentFormErrors } from '../lib/validation';
import type { InvoiceOverview } from '../types';

export default function PaymentForm({ inv, onSaved, onCancel }: { inv: InvoiceOverview; onSaved: () => void; onCancel: () => void }) {
  const remainingCents = outstandingCents(inv);
  const remaining = remainingCents / 100;
  const today = useMemo(() => todayISO(), []);
  const [amount, setAmount] = useState(remaining.toFixed(2));
  const [paidOn, setPaidOn] = useState(today);
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<PaymentFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const { errors: found, ok } = validatePaymentForm({ amount, paidOn, note }, remaining);
    setErrors(found);
    if (!ok) return;
    setBusy(true);
    try {
      await addPayment({ invoiceId: inv.id, amount: parseAmount(amount) as number, paidOn, note });
      onSaved();
    } catch (err) {
      setBusy(false);
      setFormError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <p className="text-sm text-ink-soft">
        Still owed: <strong className="text-ink">{formatCents(remainingCents, inv.currency)}</strong>. Enter less to record a part payment.
      </p>
      {formError && <Alert tone="error">{formError}</Alert>}
      <FormField
        id="pay-amount" label={`Amount received (${inv.currency})`} inputMode="decimal" autoComplete="off"
        value={amount} onChange={(e) => setAmount(e.target.value)} error={errors.amount}
      />
      <FormField
        id="pay-date" label="Date received" type="date"
        value={paidOn} onChange={(e) => setPaidOn(e.target.value)} error={errors.paidOn}
      />
      <FormField
        id="pay-note" label="Note (optional)" maxLength={300} placeholder="Bank transfer, UPI, cash…"
        value={note} onChange={(e) => setNote(e.target.value)} error={errors.note}
      />
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className="btn-secondary" onClick={onCancel} disabled={busy}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save payment'}</button>
      </div>
    </form>
  );
}
