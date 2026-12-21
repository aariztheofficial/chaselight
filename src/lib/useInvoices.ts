import { useCallback, useEffect, useState } from 'react';
import { fetchInvoices } from './api';
import type { InvoiceOverview } from '../types';

export function useInvoices() {
  const [invoices, setInvoices] = useState<InvoiceOverview[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setInvoices(await fetchInvoices());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { invoices, error, reload: load, loading: invoices === null && error === null };
}
