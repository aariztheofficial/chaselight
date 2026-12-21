export interface Client {
  id: string;
  user_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  created_at: string;
}

export interface Invoice {
  id: string;
  user_id: string;
  client_id: string;
  invoice_number: string;
  amount: number;
  currency: string;
  invoice_date: string; // YYYY-MM-DD
  due_date: string; // YYYY-MM-DD
  payment_link: string | null;
  notes: string | null;
  description: string | null;
  created_at: string;
}

export interface Payment {
  id: string;
  user_id: string;
  invoice_id: string;
  amount: number;
  paid_on: string; // YYYY-MM-DD
  note: string | null;
  created_at: string;
}

/** Row from the invoice_overview view: invoice + client + total paid. */
export interface InvoiceOverview extends Invoice {
  client_name: string;
  client_email: string | null;
  client_phone: string | null;
  paid_amount: number;
}

export type PaymentStatus = 'unpaid' | 'partial' | 'paid';
export type ReminderTone = 'friendly' | 'firm' | 'final';
export type AgingBucket = 'current' | 'd1_7' | 'd8_14' | 'd15_30' | 'd30_plus';

export interface InvoiceInput {
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  description: string;
  invoiceNumber: string;
  amount: number;
  currency: string;
  invoiceDate: string;
  dueDate: string;
  paymentLink: string;
  notes: string;
}

export type FollowUpChannel = 'gmail' | 'whatsapp' | 'email_app' | 'manual';
export type FollowUpKind = 'invoice' | 'friendly' | 'firm' | 'final';
export type FollowUpStatus = 'sent' | 'failed' | 'logged';

export interface FollowUp {
  id: string;
  user_id: string;
  invoice_id: string;
  channel: FollowUpChannel;
  kind: FollowUpKind;
  status: FollowUpStatus;
  recipient: string | null;
  subject: string | null;
  provider_message_id: string | null;
  error: string | null;
  created_at: string;
}
