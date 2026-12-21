import { describe, expect, it } from 'vitest';
import { APP_HOME } from '../config/app';
import { friendlyAuthError, safeInternalPath, urlErrorMessage } from './authErrors';
import { friendlyDbError } from './dbErrors';
import { mailtoHref, whatsappHref } from './reminders';

describe('safeInternalPath (open-redirect protection)', () => {
  it('allows normal app paths', () => {
    expect(safeInternalPath('/invoices')).toBe('/invoices');
    expect(safeInternalPath('/invoices/abc?x=1')).toBe('/invoices/abc?x=1');
  });
  it('blocks protocol-relative URLs', () => expect(safeInternalPath('//evil.com')).toBe(APP_HOME));
  it('blocks backslash tricks', () => expect(safeInternalPath('/\\evil.com')).toBe(APP_HOME));
  it('blocks absolute URLs', () => expect(safeInternalPath('https://evil.com')).toBe(APP_HOME));
  it('blocks javascript: URLs', () => expect(safeInternalPath('javascript:alert(1)')).toBe(APP_HOME));
  it('blocks control characters', () => expect(safeInternalPath('/ok\nbad')).toBe(APP_HOME));
  it('blocks non-strings and empty', () => {
    expect(safeInternalPath(undefined)).toBe(APP_HOME);
    expect(safeInternalPath(42)).toBe(APP_HOME);
    expect(safeInternalPath('')).toBe(APP_HOME);
  });
  it('blocks very long values', () => expect(safeInternalPath('/' + 'a'.repeat(400))).toBe(APP_HOME));
});

describe('error messages never leak internals', () => {
  it('maps duplicate invoice number', () => {
    const m = friendlyDbError({ code: '23505', message: 'duplicate key value violates unique constraint "invoices_number_unique"' });
    expect(m).toContain('already have an invoice');
    expect(m).not.toContain('violates');
  });
  it('maps overpayment trigger', () => expect(friendlyDbError({ message: 'Payments cannot add up to more than the invoice amount' })).toContain('more than the amount still owed'));
  it('maps missing delete function', () => expect(friendlyDbError({ code: 'PGRST202', message: 'Could not find the function' })).toContain('migrations/002'));
  it('maps row-level-security refusals to a session message', () => expect(friendlyDbError({ code: '42501', message: 'new row violates row-level security policy' })).toContain('session'));
  it('uses a generic message for anything unknown', () => {
    const m = friendlyDbError({ code: 'XX000', message: 'select * from secret_table failed' });
    expect(m).not.toContain('secret_table');
  });
  it('auth: wrong password is generic', () => expect(friendlyAuthError(new Error('Invalid login credentials'))).toContain('incorrect'));
  it('auth: unknown errors do not leak', () => expect(friendlyAuthError(new Error('internal stack trace at line 5'))).not.toContain('stack'));
  it('url error codes map to fixed text', () => {
    expect(urlErrorMessage('otp_expired')).toContain('expired');
    expect(urlErrorMessage('<script>alert(1)</script>')).not.toContain('<script>');
    expect(urlErrorMessage(null)).toBeNull();
  });
});

describe('outgoing links are encoded', () => {
  it('mailto encodes injected headers', () => {
    const href = mailtoHref('a@b.co', { subject: 'Hi\nBcc: x@y.z', body: 'Line & more' });
    expect(href).not.toContain('\n');
    expect(href).toContain('%0ABcc');
  });
  it('whatsapp encodes the text', () => expect(whatsappHref('a b&c=d')).toBe('https://wa.me/?text=a%20b%26c%3Dd'));
});
