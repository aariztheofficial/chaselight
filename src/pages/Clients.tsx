import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../components/Alert';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import FormField from '../components/FormField';
import Sheet from '../components/Sheet';
import Spinner from '../components/Spinner';
import { useToast } from '../components/Toast';
import { deleteClient, fetchClients, updateClient } from '../lib/api';
import { outstandingCents } from '../lib/aging';
import { formatCents } from '../lib/format';
import { validatePhone } from '../lib/phone';
import { validateEmail } from '../lib/validation';
import { useBusiness } from '../lib/useBusiness';
import { useInvoices } from '../lib/useInvoices';
import type { Client } from '../types';

export default function Clients() {
  const toast = useToast();
  const business = useBusiness();
  const { invoices, error: invError, reload } = useInvoices();
  const [clients, setClients] = useState<Client[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<Client | null>(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '' });
  const [errs, setErrs] = useState<{ name?: string; email?: string; phone?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<Client | null>(null);

  const load = () => fetchClients().then(setClients).catch((e) => setError(e instanceof Error ? e.message : 'Something went wrong.'));
  useEffect(() => { void load(); }, []);

  const stats = useMemo(() => {
    const map = new Map<string, { count: number; owed: Map<string, number> }>();
    for (const i of invoices ?? []) {
      const s = map.get(i.client_id) ?? { count: 0, owed: new Map<string, number>() };
      s.count += 1;
      const o = outstandingCents(i);
      if (o > 0) s.owed.set(i.currency, (s.owed.get(i.currency) ?? 0) + o);
      map.set(i.client_id, s);
    }
    return map;
  }, [invoices]);

  const shown = (clients ?? []).filter((c) => `${c.name} ${c.email ?? ''} ${c.phone ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()));

  function open(c: Client) {
    setEditing(c);
    setForm({ name: c.name, email: c.email ?? '', phone: c.phone ?? '' });
    setErrs({});
    setFormError(null);
  }

  async function onSave(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const next = {
      name: form.name.trim() ? (form.name.trim().length > 120 ? 'Use 120 characters or fewer.' : undefined) : 'Enter the client name.',
      email: form.email.trim() ? validateEmail(form.email) ?? undefined : undefined,
      phone: validatePhone(form.phone, business.defaultCountryCode) ?? undefined,
    };
    setErrs(next);
    if (next.name || next.email || next.phone) return;
    setBusy(true);
    setFormError(null);
    try {
      await updateClient(editing.id, form, business.defaultCountryCode);
      setEditing(null);
      toast.show('Client saved.');
      await Promise.all([load(), reload()]);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Something went wrong.');
    }
    setBusy(false);
  }

  async function onDelete() {
    if (!removing) return;
    setBusy(true);
    try {
      await deleteClient(removing.id);
      setRemoving(null);
      toast.show('Client deleted.');
      await load();
    } catch (err) {
      toast.show(err instanceof Error ? err.message : 'Something went wrong.', 'error');
      setRemoving(null);
    }
    setBusy(false);
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl md:text-3xl">Clients</h1>
        <p className="text-ink-soft">Everyone you invoice, and what each one owes you.</p>
      </div>

      {(error || invError) && <Alert tone="error">{error ?? invError}</Alert>}
      {clients === null && !error && <Spinner label="Loading clients" />}

      {clients && clients.length === 0 && (
        <EmptyState title="No clients yet" text="Clients are created when you add an invoice.">
          <Link to="/invoices/new" className="btn-primary">Add an invoice</Link>
        </EmptyState>
      )}

      {clients && clients.length > 0 && (
        <>
          <div>
            <label htmlFor="client-search" className="sr-only">Search clients</label>
            <input id="client-search" type="search" className="field-input" placeholder="Search clients" maxLength={100} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          {shown.length === 0 ? (
            <p className="card text-ink-soft">No clients match your search.</p>
          ) : (
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {shown.map((c) => {
                const s = stats.get(c.id);
                const owed = [...(s?.owed.entries() ?? [])].map(([cur, cents]) => formatCents(cents, cur)).join(' + ');
                return (
                  <li key={c.id} className="card min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{c.name}</p>
                        <p className="truncate text-sm text-ink-mute">{[c.email, c.phone].filter(Boolean).join(' · ') || 'No contact details yet'}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className={`font-semibold tabular-nums ${owed ? 'text-accent' : 'text-paid'}`}>{owed || 'Settled'}</p>
                        <p className="text-xs text-ink-mute">{s?.count ?? 0} {(s?.count ?? 0) === 1 ? 'invoice' : 'invoices'}</p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" className="btn-secondary btn-small" onClick={() => open(c)}>Edit</button>
                      <Link to={`/invoices?q=${encodeURIComponent(c.name)}`} className="btn-secondary btn-small">Invoices</Link>
                      <button type="button" className="btn-secondary btn-small !text-overdue" onClick={() => setRemoving(c)} disabled={(s?.count ?? 0) > 0} title={(s?.count ?? 0) > 0 ? 'Delete the client\'s invoices first' : undefined}>
                        Delete
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      <Sheet open={editing !== null} onClose={() => setEditing(null)} title="Edit client">
        <form onSubmit={onSave} noValidate className="space-y-4">
          {formError && <Alert tone="error">{formError}</Alert>}
          <FormField id="c-name" label="Name" maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errs.name} />
          <FormField id="c-email" label="Email" type="email" inputMode="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errs.email} />
          <FormField
            id="c-phone" label="Phone / WhatsApp" type="tel" inputMode="tel" placeholder="+91 98765 43210" hint="With country code."
            value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} error={errs.phone}
          />
          <div className="grid grid-cols-2 gap-3">
            <button type="button" className="btn-secondary" onClick={() => setEditing(null)} disabled={busy}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
          </div>
        </form>
      </Sheet>

      <ConfirmDialog
        open={removing !== null} title="Delete this client?" confirmLabel="Delete"
        message={`${removing?.name ?? 'This client'} will be removed. Their invoices (if any) must be deleted first.`}
        busy={busy} onConfirm={onDelete} onCancel={() => setRemoving(null)}
      />
    </div>
  );
}
