import { describe, expect, it } from 'vitest';
import { addDaysISO, daysBetween, formatMoney } from './format';
import { agingBucket, followUps, isOverdue, outstandingCents, paymentStatus, summarize, upcoming } from './aging';
import { filterAndSort } from './filter';
import { buildReminder, suggestTone } from './reminders';
import { invoicesToCsv } from './csv';
import {
  normalizeUrl, parseAmount, validateInvoiceForm, validatePaymentForm, type InvoiceFormValues,
} from './validation';
import type { InvoiceOverview } from '../types';

const TODAY = '2026-12-18';

function inv(over: Partial<InvoiceOverview> = {}): InvoiceOverview {
  return {
    id: 'i1', user_id: 'u1', client_id: 'c1', client_name: 'Acme Studio', client_email: 'billing@acme.test',
    invoice_number: 'INV-001', amount: 1000, paid_amount: 0, currency: 'USD', invoice_date: '2026-11-01',
    due_date: '2026-12-01', payment_link: null, notes: null, client_phone: null, description: null, created_at: '2026-11-01T00:00:00Z', ...over,
  };
}

describe('dates', () => {
  it('counts days across a month end', () => expect(daysBetween('2026-01-30', '2026-02-02')).toBe(3));
  it('counts across a leap day', () => expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2));
  it('adds days', () => expect(addDaysISO('2026-12-30', 3)).toBe('2027-01-02'));
  it('is negative going backwards', () => expect(daysBetween('2026-12-18', '2026-12-10')).toBe(-8));
});

describe('payment status', () => {
  it('unpaid', () => expect(paymentStatus(inv())).toBe('unpaid'));
  it('partial', () => expect(paymentStatus(inv({ paid_amount: 250 }))).toBe('partial'));
  it('paid', () => expect(paymentStatus(inv({ paid_amount: 1000 }))).toBe('paid'));
  it('handles cents without float errors', () => {
    expect(outstandingCents(inv({ amount: 0.3, paid_amount: 0.1 }))).toBe(20);
    expect(paymentStatus(inv({ amount: 10.1, paid_amount: 10.1 }))).toBe('paid');
  });
});

describe('overdue and aging buckets', () => {
  const at = (due: string) => agingBucket(inv({ due_date: due }), TODAY);
  it('due today is current', () => expect(at('2026-12-18')).toBe('current'));
  it('future is current', () => expect(at('2027-01-10')).toBe('current'));
  it('1 day overdue', () => expect(at('2026-12-17')).toBe('d1_7'));
  it('7 days overdue', () => expect(at('2026-12-11')).toBe('d1_7'));
  it('8 days overdue', () => expect(at('2026-12-10')).toBe('d8_14'));
  it('14 days overdue', () => expect(at('2026-12-04')).toBe('d8_14'));
  it('15 days overdue', () => expect(at('2026-12-03')).toBe('d15_30'));
  it('30 days overdue', () => expect(at('2026-11-18')).toBe('d15_30'));
  it('31 days overdue', () => expect(at('2026-11-17')).toBe('d30_plus'));
  it('paid invoices have no bucket', () => expect(agingBucket(inv({ paid_amount: 1000 }), TODAY)).toBeNull());
  it('paid invoices are never overdue', () => expect(isOverdue(inv({ paid_amount: 1000 }), TODAY)).toBe(false));
  it('partly paid past due is overdue', () => expect(isOverdue(inv({ paid_amount: 100 }), TODAY)).toBe(true));
});

describe('summarize', () => {
  const list = [
    inv({ id: 'a', due_date: '2026-12-10', amount: 500 }), // 8 days overdue
    inv({ id: 'b', due_date: '2026-12-25', amount: 300 }), // due in 7
    inv({ id: 'c', due_date: '2026-12-01', amount: 400, paid_amount: 100 }), // 17 overdue, 300 owed
    inv({ id: 'd', amount: 999, paid_amount: 999 }), // paid
    inv({ id: 'e', currency: 'INR', amount: 5000, due_date: '2026-12-17' }),
  ];
  const s = summarize(list, TODAY);
  const usd = s.find((x) => x.currency === 'USD')!;
  it('keeps currencies apart', () => expect(s.map((x) => x.currency).sort()).toEqual(['INR', 'USD']));
  it('totals unpaid using outstanding', () => expect(usd.unpaidCents).toBe(110000));
  it('totals overdue', () => expect(usd.overdueCents).toBe(80000));
  it('counts overdue', () => expect(usd.overdueCount).toBe(2));
  it('fills buckets', () => {
    expect(usd.buckets.d8_14.cents).toBe(50000);
    expect(usd.buckets.d15_30.cents).toBe(30000);
    expect(usd.buckets.current.cents).toBe(30000);
  });
  it('due soon excludes overdue', () => expect(usd.dueSoonCents).toBe(30000));
  it('upcoming lists only not-yet-due', () => expect(upcoming(list, 'USD', TODAY).map((i) => i.id)).toEqual(['b']));
  it('follow-ups are most overdue first', () => expect(followUps(list, 'USD', TODAY).map((i) => i.id)).toEqual(['c', 'a']));
});

describe('filter and sort', () => {
  const list = [
    inv({ id: 'a', client_email: null, client_name: 'Zed Co', invoice_number: 'A-1', amount: 100, due_date: '2026-12-20' }),
    inv({ id: 'b', client_email: null, client_name: 'Acme', invoice_number: 'B-2', amount: 900, due_date: '2026-12-01' }),
    inv({ id: 'c', client_email: null, client_name: 'Mid', invoice_number: 'C-3', amount: 500, due_date: '2026-12-10', paid_amount: 500 }),
  ];
  const base = { q: '', status: 'all' as const, bucket: null, sort: 'due_asc' as const };
  it('search by client', () => expect(filterAndSort(list, { ...base, q: 'acme' }, TODAY).map((i) => i.id)).toEqual(['b']));
  it('search by number', () => expect(filterAndSort(list, { ...base, q: 'c-3' }, TODAY).map((i) => i.id)).toEqual(['c']));
  it('paid filter', () => expect(filterAndSort(list, { ...base, status: 'paid' }, TODAY).map((i) => i.id)).toEqual(['c']));
  it('unpaid filter', () => expect(filterAndSort(list, { ...base, status: 'unpaid' }, TODAY).map((i) => i.id)).toEqual(['b', 'a']));
  it('overdue filter', () => expect(filterAndSort(list, { ...base, status: 'overdue' }, TODAY).map((i) => i.id)).toEqual(['b']));
  it('sort by amount', () => expect(filterAndSort(list, { ...base, sort: 'amount_desc' }, TODAY).map((i) => i.id)).toEqual(['b', 'c', 'a']));
  it('sort by due latest', () => expect(filterAndSort(list, { ...base, sort: 'due_desc' }, TODAY).map((i) => i.id)).toEqual(['a', 'c', 'b']));
  it('bucket filter', () => expect(filterAndSort(list, { ...base, bucket: 'd15_30' }, TODAY).map((i) => i.id)).toEqual(['b']));
});

describe('reminders', () => {
  const i = inv({ due_date: '2026-12-08', amount: 1250.5, payment_link: 'https://pay.test/x' });
  it('fills in the details', () => {
    const r = buildReminder('friendly', i, TODAY, 'Sam');
    expect(r.body).toContain('Acme Studio');
    expect(r.body).toContain('INV-001');
    expect(r.body).toContain('10 days overdue');
    expect(r.body).toContain('https://pay.test/x');
    expect(r.body).toContain('Sam');
    expect(r.subject).toContain('INV-001');
  });
  it('mentions partial payment', () => {
    expect(buildReminder('firm', inv({ paid_amount: 250, due_date: '2026-12-08' }), TODAY, 'Sam').body).toContain('outstanding');
  });
  it('uses a placeholder when no sender', () => expect(buildReminder('final', i, TODAY, '').body).toContain('[Your name]'));
  it('not-yet-due wording', () => expect(buildReminder('friendly', inv({ due_date: '2026-12-21' }), TODAY, 'Sam').body).toContain('in 3 days'));
  it('1 day grammar', () => expect(buildReminder('friendly', inv({ due_date: '2026-12-17' }), TODAY, 'Sam').body).toContain('1 day overdue'));
  it('has no unfilled braces', () => {
    for (const t of ['friendly', 'firm', 'final'] as const) expect(buildReminder(t, i, TODAY, 'Sam').body).not.toContain('{');
  });
  it('suggests tone by lateness', () => {
    expect(suggestTone(3)).toBe('friendly');
    expect(suggestTone(10)).toBe('firm');
    expect(suggestTone(40)).toBe('final');
  });
});

describe('amount and url parsing', () => {
  it('parses commas', () => expect(parseAmount('1,250.50')).toBe(1250.5));
  it('rejects zero', () => expect(parseAmount('0')).toBeNull());
  it('rejects negatives', () => expect(parseAmount('-5')).toBeNull());
  it('rejects 3 decimals', () => expect(parseAmount('1.234')).toBeNull());
  it('rejects letters', () => expect(parseAmount('12abc')).toBeNull());
  it('rejects too large', () => expect(parseAmount('1000000000000')).toBeNull());
  it('adds https', () => expect(normalizeUrl('pay.example.com/a')).toBe('https://pay.example.com/a'));
  it('rejects javascript:', () => expect(normalizeUrl('javascript:alert(1)')).toBeNull());
  it('rejects spaces', () => expect(normalizeUrl('https://a.com/ x')).toBeNull());
  it('rejects no dot host', () => expect(normalizeUrl('localhost')).toBeNull());
});

describe('form validation', () => {
  const good: InvoiceFormValues = {
    clientName: 'Acme', clientEmail: 'a@b.co', clientPhone: '', description: '', invoiceNumber: 'INV-1', amount: '100', currency: 'USD',
    invoiceDate: '2026-12-01', dueDate: '2026-12-15', paymentLink: '', notes: '',
  };
  it('accepts a good form', () => expect(validateInvoiceForm(good).ok).toBe(true));
  it('rejects due before invoice date', () => expect(validateInvoiceForm({ ...good, dueDate: '2026-11-30' }).errors.dueDate).toBeTruthy());
  it('rejects an impossible date', () => expect(validateInvoiceForm({ ...good, dueDate: '2026-02-30' }).errors.dueDate).toBeTruthy());
  it('rejects a bad currency', () => expect(validateInvoiceForm({ ...good, currency: 'XXX' }).errors.currency).toBeTruthy());
  it('rejects amount below paid', () => expect(validateInvoiceForm({ ...good, amount: '50' }, { paidSoFar: 60 }).errors.amount).toBeTruthy());
  it('email is optional', () => expect(validateInvoiceForm({ ...good, clientEmail: '' }).ok).toBe(true));
  it('payment over remaining fails', () => expect(validatePaymentForm({ amount: '101', paidOn: '2026-12-18', note: '' }, 100).ok).toBe(false));
  it('payment equal to remaining passes', () => expect(validatePaymentForm({ amount: '100', paidOn: '2026-12-18', note: '' }, 100).ok).toBe(true));
});

describe('csv export', () => {
  it('quotes and neutralises formulas', () => {
    const csv = invoicesToCsv([inv({ client_name: '=HYPERLINK("x")', notes: null })]);
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
    expect(csv.split('\r\n').length).toBe(2);
  });
});

describe('money formatting', () => {
  it('falls back for unknown currency codes', () => expect(formatMoney(5, 'ZZZ')).toContain('5'));
});
