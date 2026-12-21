import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Alert from './Alert';
import FormField from './FormField';
import { ApiError, fetchClients, saveInvoice } from '../lib/api';
import { useBusiness } from '../lib/useBusiness';
import { addDaysISO, todayISO } from '../lib/format';
import {
  CURRENCIES, parseAmount, validateInvoiceForm, type InvoiceFormErrors, type InvoiceFormValues,
} from '../lib/validation';
import type { Client, InvoiceOverview } from '../types';

const FIELD_ORDER: (keyof InvoiceFormValues)[] = [
  'clientName', 'clientEmail', 'clientPhone', 'invoiceNumber', 'description', 'amount', 'currency', 'invoiceDate', 'dueDate', 'paymentLink', 'notes',
];

export default function InvoiceForm({ initial }: { initial?: InvoiceOverview }) {
  const navigate = useNavigate();
  const business = useBusiness();
  const today = useMemo(() => todayISO(), []);
  const defaultCurrency = business.defaultCurrency;

  const [values, setValues] = useState<InvoiceFormValues>(() =>
    initial
      ? {
          clientName: initial.client_name,
          clientEmail: initial.client_email ?? '',
          clientPhone: initial.client_phone ?? '',
          description: initial.description ?? '',
          invoiceNumber: initial.invoice_number,
          amount: String(initial.amount),
          currency: initial.currency,
          invoiceDate: initial.invoice_date,
          dueDate: initial.due_date,
          paymentLink: initial.payment_link ?? '',
          notes: initial.notes ?? '',
        }
      : {
          clientName: '',
          clientEmail: '',
          clientPhone: '',
          description: '',
          invoiceNumber: '',
          amount: '',
          currency: (CURRENCIES as readonly string[]).includes(defaultCurrency) ? defaultCurrency : 'USD',
          invoiceDate: today,
          dueDate: addDaysISO(today, 14),
          paymentLink: '',
          notes: '',
        },
  );
  const [errors, setErrors] = useState<InvoiceFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);

  useEffect(() => {
    fetchClients().then(setClients).catch(() => setClients([])); // suggestions are optional
  }, []);

  const set = (key: keyof InvoiceFormValues) => (value: string) => setValues((v) => ({ ...v, [key]: value }));

  function onClientNameChange(name: string) {
    setValues((v) => {
      const match = clients.find((c) => c.name.toLowerCase() === name.trim().toLowerCase());
      return {
        ...v,
        clientName: name,
        clientEmail: match && !v.clientEmail ? match.email ?? '' : v.clientEmail,
        clientPhone: match && !v.clientPhone ? match.phone ?? '' : v.clientPhone,
      };
    });
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const { errors: found, ok } = validateInvoiceForm(values, { paidSoFar: initial?.paid_amount, defaultCountryCode: business.defaultCountryCode });
    setErrors(found);
    if (!ok) {
      const first = FIELD_ORDER.find((k) => found[k]);
      if (first) window.setTimeout(() => document.getElementById(first)?.focus(), 0);
      return;
    }

    setBusy(true);
    try {
      const id = await saveInvoice(
        {
          clientName: values.clientName,
          clientEmail: values.clientEmail,
          clientPhone: values.clientPhone,
          description: values.description,
          invoiceNumber: values.invoiceNumber,
          amount: parseAmount(values.amount) as number,
          currency: values.currency,
          invoiceDate: values.invoiceDate,
          dueDate: values.dueDate,
          paymentLink: values.paymentLink,
          notes: values.notes,
        },
        initial?.id,
        business.defaultCountryCode,
      );
      navigate(`/invoices/${id}`, { replace: true });
    } catch (err) {
      setBusy(false);
      if (err instanceof ApiError && err.code === '23505') {
        setErrors({ invoiceNumber: err.message });
        window.setTimeout(() => document.getElementById('invoiceNumber')?.focus(), 0);
      } else {
        setFormError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      }
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {formError && <Alert tone="error">{formError}</Alert>}

      <section className="card space-y-4" aria-labelledby="client-heading">
        <h2 id="client-heading" className="text-lg">Client</h2>
        <FormField
          id="clientName" label="Client name" autoComplete="off" list="client-suggestions" maxLength={120}
          value={values.clientName} onChange={(e) => onClientNameChange(e.target.value)} error={errors.clientName}
        />
        <datalist id="client-suggestions">
          {clients.map((c) => <option key={c.id} value={c.name} />)}
        </datalist>
        <FormField
          id="clientEmail" label="Client email (optional)" type="email" inputMode="email" autoComplete="off"
          hint="Lets you open reminders in your email app."
          value={values.clientEmail} onChange={(e) => set('clientEmail')(e.target.value)} error={errors.clientEmail}
        />
        <FormField
          id="clientPhone" label="Client phone / WhatsApp (optional)" type="tel" inputMode="tel" autoComplete="off"
          placeholder="+91 98765 43210" hint="With country code. Lets you open WhatsApp with the chat ready."
          value={values.clientPhone} onChange={(e) => set('clientPhone')(e.target.value)} error={errors.clientPhone}
        />
      </section>

      <section className="card space-y-4" aria-labelledby="invoice-heading">
        <h2 id="invoice-heading" className="text-lg">Invoice</h2>
        <FormField
          id="invoiceNumber" label="Invoice number" placeholder="INV-001" autoComplete="off" maxLength={60}
          value={values.invoiceNumber} onChange={(e) => set('invoiceNumber')(e.target.value)} error={errors.invoiceNumber}
        />
        <div>
          <label htmlFor="description" className="field-label">Description (optional)</label>
          <textarea
            id="description" className="field-input min-h-[72px] py-3" maxLength={500} placeholder="What is this invoice for?"
            value={values.description} onChange={(e) => set('description')(e.target.value)}
            aria-invalid={errors.description ? true : undefined}
          />
          {errors.description && <p className="field-error">{errors.description}</p>}
        </div>
        <div className="grid grid-cols-[1fr_auto] gap-3">
          <FormField
            id="amount" label="Amount" inputMode="decimal" placeholder="0.00" autoComplete="off"
            value={values.amount} onChange={(e) => set('amount')(e.target.value)} error={errors.amount}
          />
          <div>
            <label htmlFor="currency" className="field-label">Currency</label>
            <select
              id="currency" className="field-input" value={values.currency}
              onChange={(e) => set('currency')(e.target.value)} aria-invalid={errors.currency ? true : undefined}
            >
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            {errors.currency && <p className="field-error">{errors.currency}</p>}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <FormField
            id="invoiceDate" label="Invoice date" type="date"
            value={values.invoiceDate} onChange={(e) => set('invoiceDate')(e.target.value)} error={errors.invoiceDate}
          />
          <FormField
            id="dueDate" label="Due date" type="date"
            value={values.dueDate} onChange={(e) => set('dueDate')(e.target.value)} error={errors.dueDate}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Set due date from invoice date">
          <span className="text-sm text-ink-soft">Due in</span>
          {[7, 14, 30].map((n) => (
            <button
              key={n}
              type="button"
              className="chip"
              aria-pressed={values.invoiceDate !== '' && values.dueDate === addDaysISO(values.invoiceDate, n)}
              disabled={!values.invoiceDate}
              onClick={() => set('dueDate')(addDaysISO(values.invoiceDate, n))}
            >
              {n} days
            </button>
          ))}
        </div>
      </section>

      <section className="card space-y-4" aria-labelledby="extra-heading">
        <h2 id="extra-heading" className="text-lg">Extras</h2>
        <FormField
          id="paymentLink" label="Payment link (optional)" type="url" inputMode="url" autoComplete="off"
          placeholder="https://pay.example.com/…" hint="Added to your reminders so the client can pay in one tap."
          value={values.paymentLink} onChange={(e) => set('paymentLink')(e.target.value)} error={errors.paymentLink}
        />
        <div>
          <label htmlFor="notes" className="field-label">Notes (optional)</label>
          <textarea
            id="notes" className="field-input min-h-[96px] py-3" maxLength={1000}
            value={values.notes} onChange={(e) => set('notes')(e.target.value)}
            aria-invalid={errors.notes ? true : undefined}
          />
          {errors.notes && <p className="field-error">{errors.notes}</p>}
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <Link to={initial ? `/invoices/${initial.id}` : '/invoices'} className="btn-secondary">Cancel</Link>
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? 'Saving…' : initial ? 'Save changes' : 'Save invoice'}
        </button>
      </div>
    </form>
  );
}
