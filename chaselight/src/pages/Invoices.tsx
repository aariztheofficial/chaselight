import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Alert from '../components/Alert';
import EmptyState from '../components/EmptyState';
import InvoiceList from '../components/InvoiceList';
import Spinner from '../components/Spinner';
import { BUCKETS } from '../lib/aging';
import { filterAndSort, parseBucket, parseSort, parseStatus, SORTS, STATUS_FILTERS } from '../lib/filter';
import { todayISO } from '../lib/format';
import { useInvoices } from '../lib/useInvoices';

export default function Invoices() {
  const [params, setParams] = useSearchParams();
  const { invoices, error, reload, loading } = useInvoices();
  const today = useMemo(() => todayISO(), []);

  const q = (params.get('q') ?? '').slice(0, 100);
  const status = parseStatus(params.get('status'));
  const sort = parseSort(params.get('sort'));
  const bucket = parseBucket(params.get('bucket'));

  function update(patch: Record<string, string | null>) {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      const isDefault = v === null || v === '' || (k === 'status' && v === 'all') || (k === 'sort' && v === 'due_asc');
      if (isDefault) next.delete(k);
      else next.set(k, v as string);
    }
    setParams(next, { replace: true });
  }

  const shown = invoices ? filterAndSort(invoices, { q, status, bucket, sort }, today) : [];
  const filtersActive = q !== '' || status !== 'all' || bucket !== null;
  const bucketLabel = BUCKETS.find((b) => b.key === bucket)?.label;

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl">Invoices</h1>
          <p className="text-ink-soft">Search, filter and open any invoice.</p>
        </div>
        <Link to="/invoices/new" className="btn-primary hidden shrink-0 md:inline-flex">+ New invoice</Link>
      </div>

      {error && (
        <Alert tone="error">
          <p>{error}</p>
          <button type="button" className="link mt-2" onClick={() => void reload()}>Try again</button>
        </Alert>
      )}
      {loading && <Spinner label="Loading your invoices" />}

      {invoices && invoices.length === 0 && (
        <EmptyState title="No invoices yet" text="Add your first invoice to start tracking who owes you money.">
          <Link to="/invoices/new" className="btn-primary">Add your first invoice</Link>
        </EmptyState>
      )}

      {invoices && invoices.length > 0 && (
        <>
          <div>
            <label htmlFor="search" className="sr-only">Search by client or invoice number</label>
            <input
              id="search" type="search" className="field-input" placeholder="Search client or invoice number"
              maxLength={100} autoComplete="off" value={q} onChange={(e) => update({ q: e.target.value })}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by status">
            {STATUS_FILTERS.map((f) => (
              <button key={f.key} type="button" className="chip" aria-pressed={status === f.key} onClick={() => update({ status: f.key })}>
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label htmlFor="sort" className="sr-only">Sort invoices</label>
              <select id="sort" className="field-input !min-h-[44px] w-auto pr-8" value={sort} onChange={(e) => update({ sort: e.target.value })}>
                {SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
              </select>
            </div>
            {bucket && (
              <button type="button" className="chip gap-2" aria-label={`Remove filter: ${bucketLabel}`} onClick={() => update({ bucket: null })}>
                {bucketLabel} <span aria-hidden="true">×</span>
              </button>
            )}
          </div>

          <p className="text-sm text-ink-mute" aria-live="polite">
            Showing {shown.length} of {invoices.length} {invoices.length === 1 ? 'invoice' : 'invoices'}
          </p>

          {shown.length === 0 ? (
            <EmptyState title="No invoices match" text="Try a different search or filter.">
              {filtersActive && (
                <button type="button" className="btn-secondary" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
                  Clear filters
                </button>
              )}
            </EmptyState>
          ) : (
            <InvoiceList list={shown} today={today} />
          )}
        </>
      )}
    </div>
  );
}
