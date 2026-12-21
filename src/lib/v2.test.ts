import { describe, expect, it } from 'vitest';
import { normalizePhone, validatePhone, whatsappUrl } from './phone';
import { groupForReminders, lastFollowUpDates } from './followups';
import { monthlyCollected, firstDayMonthsAgo } from './charts';
import { bytesToBase64, pdfFromJpeg, safeFileName } from './pdfWriter';
import { buildInvoiceMessage } from './reminders';
import { validateInvoiceForm, type InvoiceFormValues } from './validation';
import type { FollowUp, InvoiceOverview, Payment } from '../types';

const TODAY = '2026-12-19';
function inv(over: Partial<InvoiceOverview> = {}): InvoiceOverview {
  return {
    id: 'i1', user_id: 'u', client_id: 'c', client_name: 'Acme', client_email: 'a@b.co', client_phone: '+919876543210',
    invoice_number: 'INV-1', amount: 1000, paid_amount: 0, currency: 'USD', invoice_date: '2026-11-01', due_date: '2026-12-01',
    payment_link: null, notes: null, description: null, created_at: '2026-11-01T00:00:00Z', ...over,
  };
}
function fu(over: Partial<FollowUp> = {}): FollowUp {
  return { id: 'f', user_id: 'u', invoice_id: 'i1', channel: 'manual', kind: 'friendly', status: 'logged', recipient: null, subject: null, provider_message_id: null, error: null, created_at: '2026-12-18T10:00:00Z', ...over };
}

describe('phone numbers and WhatsApp links', () => {
  it('accepts international format', () => expect(normalizePhone('+91 98765 43210')).toBe('+919876543210'));
  it('accepts brackets and dashes', () => expect(normalizePhone('+1 (415) 555-2671')).toBe('+14155552671'));
  it('turns 00 into +', () => expect(normalizePhone('0044 20 7946 0958')).toBe('+442079460958'));
  it('rejects a number without country code when no default', () => expect(normalizePhone('9876543210')).toBeNull());
  it('uses the default country code', () => expect(normalizePhone('9876543210', '+91')).toBe('+919876543210'));
  it('drops a leading national zero with a default code', () => expect(normalizePhone('09876543210', '+91')).toBe('+919876543210'));
  it('rejects letters', () => expect(normalizePhone('+91 98765 abc10')).toBeNull());
  it('rejects too short', () => expect(normalizePhone('+91 123')).toBeNull());
  it('rejects too long', () => expect(normalizePhone('+1234567890123456')).toBeNull());
  it('rejects a plus in the middle', () => expect(normalizePhone('98+76543210', '+91')).toBeNull());
  it('empty is fine for the form', () => expect(validatePhone('')).toBeNull());
  it('gives a helpful message', () => expect(validatePhone('12345')).toContain('country code'));
  it('builds the click-to-chat link with the number and encoded text', () => {
    const url = whatsappUrl('+919876543210', 'Hello & welcome\nLine 2 100%');
    expect(url).toBe('https://wa.me/919876543210?text=Hello%20%26%20welcome%0ALine%202%20100%25');
  });
  it('still opens WhatsApp without a number', () => expect(whatsappUrl(null, 'Hi')).toBe('https://wa.me/?text=Hi'));
  it('never puts the plus sign or spaces in the link', () => expect(whatsappUrl('+91 98765', 'x').includes('+')).toBe(false));
});

describe('reminder groups', () => {
  const list = [
    inv({ id: 'a', due_date: '2026-12-10' }), // 9 overdue
    inv({ id: 'b', due_date: '2026-12-19' }), // today
    inv({ id: 'c', due_date: '2026-12-25' }), // upcoming
    inv({ id: 'd', due_date: '2027-03-01' }), // far future
    inv({ id: 'e', due_date: '2026-12-01', paid_amount: 1000 }), // paid
    inv({ id: 'f', due_date: '2026-12-02' }), // 17 overdue
  ];
  it('splits into groups', () => {
    const g = groupForReminders(list, [], TODAY);
    expect(g.dueToday.map((i) => i.id)).toEqual(['b']);
    expect(g.upcoming.map((i) => i.id)).toEqual(['c']);
    expect(g.overdue.map((i) => i.id)).toEqual(['f', 'a']);
    expect(g.followUpRequired.map((i) => i.id)).toEqual(['f', 'a']);
  });
  it('a recent follow-up removes it from "follow-up required"', () => {
    const g = groupForReminders(list, [fu({ invoice_id: 'a', created_at: '2026-12-17T09:00:00Z' })], TODAY);
    expect(g.followUpRequired.map((i) => i.id)).toEqual(['f']);
    expect(g.overdue.length).toBe(2);
  });
  it('an old follow-up does not hide it', () => {
    const g = groupForReminders(list, [fu({ invoice_id: 'a', created_at: '2026-12-01T09:00:00Z' })], TODAY);
    expect(g.followUpRequired.map((i) => i.id)).toEqual(['f', 'a']);
  });
  it('a failed send does not count as a follow-up', () => {
    const g = groupForReminders(list, [fu({ invoice_id: 'a', status: 'failed', created_at: '2026-12-18T09:00:00Z' })], TODAY);
    expect(g.followUpRequired.map((i) => i.id)).toContain('a');
    expect(lastFollowUpDates([fu({ status: 'failed' })]).size).toBe(0);
  });
});

describe('monthly chart', () => {
  const pays: Payment[] = [
    { id: 'p1', user_id: 'u', invoice_id: 'i1', amount: 100.5, paid_on: '2026-12-02', note: null, created_at: '' },
    { id: 'p2', user_id: 'u', invoice_id: 'i1', amount: 50, paid_on: '2026-12-15', note: null, created_at: '' },
    { id: 'p3', user_id: 'u', invoice_id: 'i1', amount: 70, paid_on: '2026-09-30', note: null, created_at: '' },
    { id: 'p4', user_id: 'u', invoice_id: 'i2', amount: 999, paid_on: '2026-12-05', note: null, created_at: '' },
    { id: 'p5', user_id: 'u', invoice_id: 'i1', amount: 5, paid_on: '2026-05-01', note: null, created_at: '' },
  ];
  const currencyOf = new Map([['i1', 'USD'], ['i2', 'INR']]);
  const bars = monthlyCollected(pays, currencyOf, 'USD', TODAY, 6);
  it('has six months ending this month', () => {
    expect(bars.length).toBe(6);
    expect(bars[0].key).toBe('2026-07');
    expect(bars[5].key).toBe('2026-12');
  });
  it('adds per month in cents', () => {
    expect(bars[5].cents).toBe(15050);
    expect(bars[2].cents).toBe(7000);
  });
  it('ignores other currencies and months outside the range', () => {
    expect(bars.reduce((s, b) => s + b.cents, 0)).toBe(22050);
  });
  it('first day for the query', () => expect(firstDayMonthsAgo(TODAY, 6)).toBe('2026-07-01'));
  it('handles a year boundary', () => expect(monthlyCollected([], new Map(), 'USD', '2027-02-10', 6)[0].key).toBe('2026-09'));
});

describe('PDF container', () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 0xff, 0xd9]);
  const pdf = pdfFromJpeg(jpeg, 1240, 1754, 'Invoice (INV-1)', new Date(Date.UTC(2026, 11, 19, 8, 30, 0)));
  const text = new TextDecoder('latin1').decode(pdf);
  it('starts and ends like a PDF', () => {
    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
  });
  it('has the image and page size', () => {
    expect(text).toContain('/Width 1240 /Height 1754');
    expect(text).toContain('/Filter /DCTDecode');
    expect(text).toContain('/MediaBox [0 0 595.28 841.89]');
  });
  it('escapes the title', () => expect(text).toContain('/Title (Invoice  INV-1 )'));
  it('xref offsets point at the objects', () => {
    const start = Number(/startxref\n(\d+)/.exec(text)![1]);
    expect(text.slice(start, start + 4)).toBe('xref');
    const entries = [...text.slice(start).matchAll(/(\d{10}) 00000 n/g)].map((m) => Number(m[1]));
    entries.forEach((off, i) => expect(text.slice(off, off + `${i + 1} 0 obj`.length)).toBe(`${i + 1} 0 obj`));
    expect(entries.length).toBe(6);
  });
  it('base64 and file names are safe', () => {
    expect(bytesToBase64(new Uint8Array([72, 105]))).toBe('SGk=');
    expect(safeFileName('Invoice INV/1 ../Acme & Sons')).toBe('Invoice-INV-1-.-Acme-Sons');
    expect(safeFileName('???')).toBe('invoice');
  });
});

describe('invoice email and new form fields', () => {
  it('invoice message includes number, amount, description and link', () => {
    const m = buildInvoiceMessage(inv({ description: 'Website design', payment_link: 'https://pay.test/x', due_date: '2026-12-31' }), TODAY, 'Sam');
    expect(m.subject).toContain('INV-1');
    expect(m.body).toContain('Website design');
    expect(m.body).toContain('https://pay.test/x');
    expect(m.body).toContain('which is due on');
    expect(m.body).toContain('Sam');
  });
  const good: InvoiceFormValues = {
    clientName: 'Acme', clientEmail: '', clientPhone: '', description: '', invoiceNumber: 'I-1', amount: '10', currency: 'USD',
    invoiceDate: '2026-12-01', dueDate: '2026-12-10', paymentLink: '', notes: '',
  };
  it('phone is optional', () => expect(validateInvoiceForm(good).ok).toBe(true));
  it('bad phone is rejected', () => expect(validateInvoiceForm({ ...good, clientPhone: '12345' }).errors.clientPhone).toBeTruthy());
  it('default country code makes a local number valid', () => expect(validateInvoiceForm({ ...good, clientPhone: '9876543210' }, { defaultCountryCode: '+91' }).ok).toBe(true));
  it('long description is rejected', () => expect(validateInvoiceForm({ ...good, description: 'x'.repeat(501) }).errors.description).toBeTruthy());
});
