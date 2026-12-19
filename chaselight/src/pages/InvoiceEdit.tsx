import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Alert from '../components/Alert';
import InvoiceForm from '../components/InvoiceForm';
import Spinner from '../components/Spinner';
import { fetchInvoice } from '../lib/api';
import type { InvoiceOverview } from '../types';

export default function InvoiceEdit() {
  const { id } = useParams();
  const [inv, setInv] = useState<InvoiceOverview | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setInv(null);
      return;
    }
    fetchInvoice(id)
      .then(setInv)
      .catch((e) => setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.'));
  }, [id]);

  if (error) return <Alert tone="error">{error}</Alert>;
  if (inv === undefined) return <Spinner label="Loading invoice" />;
  if (inv === null) {
    return (
      <div className="space-y-4">
        <Link to="/invoices" className="link">← Invoices</Link>
        <div className="card"><h1 className="text-xl">Invoice not found</h1></div>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="text-2xl md:text-3xl">Edit invoice</h1>
      <InvoiceForm initial={inv} />
    </div>
  );
}
