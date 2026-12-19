import { supabase } from './supabase';
import { friendlyDbError } from './dbErrors';
import { normalizeUrl } from './validation';
import type { Client, InvoiceInput, InvoiceOverview, Payment } from '../types';

export class ApiError extends Error {
  code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.code = code;
  }
}

function fail(error: { message?: string; code?: string }): never {
  throw new ApiError(friendlyDbError(error), error.code);
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (s: string | undefined): s is string => !!s && UUID_RE.test(s);

// Postgres "numeric" can arrive as text, so numbers are converted explicitly.
function toInvoice(row: Record<string, unknown>): InvoiceOverview {
  return { ...(row as unknown as InvoiceOverview), amount: Number(row.amount), paid_amount: Number(row.paid_amount) };
}
function toPayment(row: Record<string, unknown>): Payment {
  return { ...(row as unknown as Payment), amount: Number(row.amount) };
}

export async function fetchInvoices(): Promise<InvoiceOverview[]> {
  const { data, error } = await supabase.from('invoice_overview').select('*').order('due_date', { ascending: true });
  if (error) fail(error);
  return (data ?? []).map(toInvoice);
}

export async function fetchInvoice(id: string): Promise<InvoiceOverview | null> {
  if (!isUuid(id)) return null;
  const { data, error } = await supabase.from('invoice_overview').select('*').eq('id', id).maybeSingle();
  if (error) fail(error);
  return data ? toInvoice(data) : null;
}

export async function fetchPayments(invoiceId: string): Promise<Payment[]> {
  const { data, error } = await supabase
    .from('payments')
    .select('*')
    .eq('invoice_id', invoiceId)
    .order('paid_on', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) fail(error);
  return (data ?? []).map(toPayment);
}

export async function fetchClients(): Promise<Client[]> {
  const { data, error } = await supabase.from('clients').select('*').order('name', { ascending: true });
  if (error) fail(error);
  return (data ?? []) as Client[];
}

const cleanName = (s: string) => s.trim().replace(/\s+/g, ' ');

/** Finds the client by name (ignoring capitals) or creates them. Updates the email if a new one was typed. */
async function ensureClient(name: string, email: string): Promise<string> {
  const wanted = cleanName(name);
  const wantedEmail = email.trim() || null;

  const find = async (): Promise<Client | undefined> =>
    (await fetchClients()).find((c) => c.name.toLowerCase() === wanted.toLowerCase());

  const existing = await find();
  if (existing) {
    if (wantedEmail && wantedEmail !== existing.email) {
      const { error } = await supabase.from('clients').update({ email: wantedEmail }).eq('id', existing.id);
      if (error) fail(error);
    }
    return existing.id;
  }

  const { data, error } = await supabase
    .from('clients')
    .insert({ name: wanted, email: wantedEmail })
    .select('id')
    .single();
  if (error) {
    if (error.code === '23505') {
      const again = await find(); // created a moment ago by another tab
      if (again) return again.id;
    }
    fail(error);
  }
  return (data as { id: string }).id;
}

/** Creates or updates an invoice (and its client). Returns the invoice id. */
export async function saveInvoice(input: InvoiceInput, existingId?: string): Promise<string> {
  const clientId = await ensureClient(input.clientName, input.clientEmail);
  const row = {
    client_id: clientId,
    invoice_number: input.invoiceNumber.trim(),
    amount: input.amount,
    currency: input.currency,
    invoice_date: input.invoiceDate,
    due_date: input.dueDate,
    payment_link: input.paymentLink.trim() ? normalizeUrl(input.paymentLink) : null,
    notes: input.notes.trim() || null,
  };

  if (existingId) {
    const { data, error } = await supabase.from('invoices').update(row).eq('id', existingId).select('id');
    if (error) fail(error);
    // Zero rows means the invoice is gone (or was never yours): do not pretend it was saved.
    if (!data || data.length === 0) throw new ApiError('This invoice no longer exists.');
    return existingId;
  }
  const { data, error } = await supabase.from('invoices').insert(row).select('id').single();
  if (error) fail(error);
  return (data as { id: string }).id;
}

export async function deleteInvoice(id: string): Promise<void> {
  const { error } = await supabase.from('invoices').delete().eq('id', id);
  if (error) fail(error);
}

export async function addPayment(p: { invoiceId: string; amount: number; paidOn: string; note: string }): Promise<void> {
  const { error } = await supabase.from('payments').insert({
    invoice_id: p.invoiceId,
    amount: p.amount,
    paid_on: p.paidOn,
    note: p.note.trim() || null,
  });
  if (error) fail(error);
}

export async function deletePayment(id: string): Promise<void> {
  const { error } = await supabase.from('payments').delete().eq('id', id);
  if (error) fail(error);
}

/** Payments received on or after a date (YYYY-MM-DD). Used for "paid this month". */
export async function fetchPaymentsSince(fromDate: string): Promise<Payment[]> {
  const { data, error } = await supabase.from('payments').select('*').gte('paid_on', fromDate);
  if (error) fail(error);
  return (data ?? []).map(toPayment);
}

/** Permanently deletes the signed-in user's login and every record they own. */
export async function deleteAccount(): Promise<void> {
  const { error } = await supabase.rpc('delete_my_account');
  if (error) fail(error);
}
