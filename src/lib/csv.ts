import type { InvoiceOverview } from '../types';
import { outstandingCents, paymentStatus } from './aging';

/** Quotes a CSV cell and neutralises spreadsheet formulas (a leading = + - @ would otherwise run). */
function cell(value: string | number | null): string {
  let s = value === null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export function invoicesToCsv(list: InvoiceOverview[]): string {
  const header = ['Client', 'Client email', 'Client phone', 'Invoice number', 'Description', 'Currency', 'Amount', 'Paid', 'Outstanding', 'Status', 'Invoice date', 'Due date', 'Payment link'];
  const rows = list.map((i) => [
    i.client_name, i.client_email, i.client_phone, i.invoice_number, i.description, i.currency, i.amount.toFixed(2), i.paid_amount.toFixed(2),
    (outstandingCents(i) / 100).toFixed(2), paymentStatus(i), i.invoice_date, i.due_date, i.payment_link,
  ]);
  return [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
}

/** Saves the invoices as a CSV file on the device. */
export function downloadInvoicesCsv(list: InvoiceOverview[], today: string): void {
  const blob = new Blob(['\uFEFF' + invoicesToCsv(list)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `chaselight-invoices-${today}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
