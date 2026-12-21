import { validatePhone } from './phone';
// Input validation shared by all forms. Each validator returns an error message, or null if the value is fine.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(value: string): string | null {
  const email = value.trim();
  if (!email) return 'Enter your email address.';
  if (email.length > 254 || !EMAIL_RE.test(email)) {
    return 'Enter a valid email address, like name@example.com.';
  }
  return null;
}

export function validatePassword(value: string): string | null {
  if (!value) return 'Enter a password.';
  if (value.length < 8) return 'Use at least 8 characters.';
  if (value.length > 72) return 'Use 72 characters or fewer.';
  return null;
}

export function validatePasswordMatch(password: string, confirm: string): string | null {
  if (!confirm) return 'Type the password again to confirm it.';
  if (password !== confirm) return 'The two passwords do not match.';
  return null;
}

// ---------------------------------------------------------------------------
// Invoices and payments
// ---------------------------------------------------------------------------

export const CURRENCIES = [
  'USD', 'EUR', 'GBP', 'INR', 'AUD', 'CAD', 'AED', 'SGD', 'NZD', 'CHF',
  'JPY', 'ZAR', 'SAR', 'PKR', 'BDT', 'LKR', 'NPR', 'PHP', 'MYR', 'IDR',
  'NGN', 'KES', 'BRL', 'MXN', 'SEK', 'NOK', 'DKK',
] as const;

export function isValidISODate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** Turns "1,250.50" into 1250.5. Returns null if it is not a valid money amount above zero. */
export function parseAmount(input: string): number | null {
  const s = input.trim().replace(/[,\s]/g, '');
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(s)) return null;
  const n = Number(s);
  return n > 0 && n < 1e12 ? n : null;
}

/** Adds https:// when missing, then checks it is a real web address. Returns null if not valid. */
export function normalizeUrl(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`;
  if (withScheme.length > 2048 || /\s/.test(withScheme)) return null;
  try {
    const u = new URL(withScheme);
    if ((u.protocol !== 'https:' && u.protocol !== 'http:') || !u.hostname.includes('.')) return null;
    return withScheme;
  } catch {
    return null;
  }
}

export interface InvoiceFormValues {
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  description: string;
  invoiceNumber: string;
  amount: string;
  currency: string;
  invoiceDate: string;
  dueDate: string;
  paymentLink: string;
  notes: string;
}

export type InvoiceFormErrors = Partial<Record<keyof InvoiceFormValues, string>>;

export function validateInvoiceForm(
  v: InvoiceFormValues,
  opts: { paidSoFar?: number; defaultCountryCode?: string } = {},
): { errors: InvoiceFormErrors; ok: boolean } {
  const errors: InvoiceFormErrors = {};

  const name = v.clientName.trim();
  if (!name) errors.clientName = 'Enter the client name.';
  else if (name.length > 120) errors.clientName = 'Use 120 characters or fewer.';

  const email = v.clientEmail.trim();
  if (email) {
    const e = validateEmail(email);
    if (e) errors.clientEmail = e;
  }

  const phoneErr = validatePhone(v.clientPhone, opts.defaultCountryCode ?? '');
  if (phoneErr) errors.clientPhone = phoneErr;

  if (v.description.length > 500) errors.description = 'Use 500 characters or fewer.';

  const num = v.invoiceNumber.trim();
  if (!num) errors.invoiceNumber = 'Enter an invoice number, like INV-001.';
  else if (num.length > 60) errors.invoiceNumber = 'Use 60 characters or fewer.';

  const amount = parseAmount(v.amount);
  if (!v.amount.trim()) errors.amount = 'Enter the invoice amount.';
  else if (amount === null) errors.amount = 'Enter a positive amount with up to 2 decimals, like 1250.50.';
  else if (opts.paidSoFar && Math.round(amount * 100) < Math.round(opts.paidSoFar * 100)) {
    errors.amount = 'The amount cannot be lower than the payments already recorded.';
  }

  if (!(CURRENCIES as readonly string[]).includes(v.currency)) errors.currency = 'Choose a currency.';

  if (!isValidISODate(v.invoiceDate)) errors.invoiceDate = 'Choose the invoice date.';
  if (!isValidISODate(v.dueDate)) errors.dueDate = 'Choose the due date.';
  else if (isValidISODate(v.invoiceDate) && v.dueDate < v.invoiceDate) {
    errors.dueDate = 'The due date cannot be before the invoice date.';
  }

  if (v.paymentLink.trim() && !normalizeUrl(v.paymentLink)) {
    errors.paymentLink = 'Enter a web address, like https://pay.example.com/abc.';
  }
  if (v.notes.length > 1000) errors.notes = 'Use 1,000 characters or fewer.';

  return { errors, ok: Object.keys(errors).length === 0 };
}

export interface PaymentFormValues {
  amount: string;
  paidOn: string;
  note: string;
}
export type PaymentFormErrors = Partial<Record<keyof PaymentFormValues, string>>;

export function validatePaymentForm(
  v: PaymentFormValues,
  remaining: number,
): { errors: PaymentFormErrors; ok: boolean } {
  const errors: PaymentFormErrors = {};
  const amount = parseAmount(v.amount);
  if (!v.amount.trim()) errors.amount = 'Enter the amount received.';
  else if (amount === null) errors.amount = 'Enter a positive amount with up to 2 decimals.';
  else if (Math.round(amount * 100) > Math.round(remaining * 100)) {
    errors.amount = 'This is more than the amount still owed.';
  }
  if (!isValidISODate(v.paidOn)) errors.paidOn = 'Choose the date you were paid.';
  if (v.note.length > 300) errors.note = 'Use 300 characters or fewer.';
  return { errors, ok: Object.keys(errors).length === 0 };
}

export function validateBusinessName(v: string): string | null {
  return v.trim().length > 80 ? 'Use 80 characters or fewer.' : null;
}
