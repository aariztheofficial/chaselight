/**
 * Shared helpers for ChaseLight's server functions (Netlify Functions).
 * Server-only secrets live in Netlify environment variables, never in the app bundle:
 *   GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, TOKEN_ENCRYPTION_KEY
 * Everything else is reused from the public settings (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY).
 * The functions act AS THE LOGGED-IN USER (their own login token), so the database's
 * Row Level Security rules apply. No Supabase service-role key is needed or used.
 */
import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export class HttpError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message?: string) {
    super(message ?? code);
    this.status = status;
    this.code = code;
  }
}

export function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new HttpError(503, 'not_configured', `Missing setting: ${name}`);
  return v;
}

export function json(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

/** Turns any error into a safe JSON response. Internal details are never sent to the browser. */
export function handleError(e: unknown): Response {
  if (e instanceof HttpError) return json(e.status, { code: e.code });
  console.error('gmail function error', e instanceof Error ? e.message : 'unknown');
  return json(500, { code: 'error' });
}

export function siteUrl(): string {
  const url = process.env.PUBLIC_SITE_URL || process.env.URL;
  if (!url) throw new HttpError(503, 'not_configured', 'Missing site URL');
  return url.replace(/\/+$/, '');
}

/** Browsers always send an Origin header on POST. Refuse requests from any other website. */
export function requireSameOrigin(req: Request): void {
  const origin = req.headers.get('origin');
  if (origin && origin.replace(/\/+$/, '') !== siteUrl()) throw new HttpError(403, 'bad_request');
}

export interface AuthedUser {
  id: string;
  email: string;
  jwt: string;
}

/** Checks the login token with Supabase itself. A forged or expired token is refused. */
export async function authenticate(req: Request): Promise<AuthedUser> {
  const header = req.headers.get('authorization') ?? '';
  const m = /^Bearer ([A-Za-z0-9._-]{20,4000})$/.exec(header);
  if (!m) throw new HttpError(401, 'auth');
  const jwt = m[1];
  const res = await fetch(`${env('VITE_SUPABASE_URL')}/auth/v1/user`, {
    headers: { apikey: env('VITE_SUPABASE_ANON_KEY'), Authorization: `Bearer ${jwt}` },
  });
  if (!res.ok) throw new HttpError(401, 'auth');
  const u = (await res.json()) as { id?: string; email?: string };
  if (!u.id || !/^[0-9a-f-]{36}$/i.test(u.id)) throw new HttpError(401, 'auth');
  return { id: u.id, email: u.email ?? '', jwt };
}

/** Calls the database as the logged-in user, so Row Level Security decides what is allowed. */
export async function db(user: AuthedUser, path: string, init: { method?: string; body?: unknown; prefer?: string } = {}) {
  const headers: Record<string, string> = {
    apikey: env('VITE_SUPABASE_ANON_KEY'),
    Authorization: `Bearer ${user.jwt}`,
    'Content-Type': 'application/json',
  };
  if (init.prefer) headers.Prefer = init.prefer;
  const res = await fetch(`${env('VITE_SUPABASE_URL')}/rest/v1/${path}`, {
    method: init.method ?? 'GET',
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  return res;
}

// ---------------------------------------------------------------- encryption (AES-256-GCM)
function key(): Buffer {
  const k = Buffer.from(env('TOKEN_ENCRYPTION_KEY'), 'base64');
  if (k.length !== 32) throw new HttpError(503, 'not_configured', 'TOKEN_ENCRYPTION_KEY must be 32 bytes, base64');
  return k;
}

export function encryptToken(plain: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key(), iv);
  const enc = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return `v1.${Buffer.concat([iv, c.getAuthTag(), enc]).toString('base64url')}`;
}

export function decryptToken(stored: string): string {
  if (!stored.startsWith('v1.')) throw new HttpError(409, 'reauth_required');
  try {
    const raw = Buffer.from(stored.slice(3), 'base64url');
    const d = createDecipheriv('aes-256-gcm', key(), raw.subarray(0, 12));
    d.setAuthTag(raw.subarray(12, 28));
    return Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString('utf8');
  } catch (e) {
    if (e instanceof HttpError) throw e;
    throw new HttpError(409, 'reauth_required');
  }
}

// ---------------------------------------------------------------- signed "state" for the Google redirect
function stateKey(): Buffer {
  return createHmac('sha256', key()).update('chaselight-oauth-state').digest();
}

export function signState(uid: string, now = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ u: uid, n: randomBytes(12).toString('hex'), e: now + 10 * 60_000 })).toString('base64url');
  const sig = createHmac('sha256', stateKey()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyState(state: string, uid: string, now = Date.now()): void {
  const [payload, sig] = state.split('.');
  if (!payload || !sig) throw new HttpError(400, 'bad_state');
  const expected = createHmac('sha256', stateKey()).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) throw new HttpError(400, 'bad_state');
  let data: { u?: string; e?: number };
  try {
    data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    throw new HttpError(400, 'bad_state');
  }
  if (data.u !== uid || typeof data.e !== 'number' || data.e < now) throw new HttpError(400, 'bad_state');
}

// ---------------------------------------------------------------- Google
export const GMAIL_SEND_SCOPE = 'https://www.googleapis.com/auth/gmail.send';

export function redirectUri(): string {
  return `${siteUrl()}/auth/gmail/callback`;
}

export async function googleToken(params: Record<string, string>): Promise<{ ok: boolean; data: Record<string, unknown> }> {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: env('GOOGLE_CLIENT_ID'), client_secret: env('GOOGLE_CLIENT_SECRET'), ...params }),
  });
  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    data = {};
  }
  return { ok: res.ok, data };
}

/** Reads the email address from Google's id_token. It came straight from Google over HTTPS in the same request. */
export function emailFromIdToken(idToken: unknown): string | null {
  if (typeof idToken !== 'string') return null;
  const part = idToken.split('.')[1];
  if (!part) return null;
  try {
    const p = JSON.parse(Buffer.from(part, 'base64url').toString('utf8')) as { email?: string; email_verified?: boolean };
    return p.email && p.email_verified !== false ? p.email : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- email building
const EMAIL_RE = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/;

export function cleanHeader(s: string): string {
  return s.replace(/[\r\n\u2028\u2029]+/g, ' ').trim();
}

export function validEmail(s: string): boolean {
  return s.length <= 254 && EMAIL_RE.test(s);
}

function wrap76(b64: string): string {
  return b64.replace(/(.{76})/g, '$1\r\n');
}

function encodeSubject(subject: string): string {
  return `=?UTF-8?B?${Buffer.from(subject, 'utf8').toString('base64')}?=`;
}

export interface MailInput {
  to: string;
  subject: string;
  body: string;
  pdf?: { fileName: string; base64: string };
}

/** Builds a standards-compliant email (plain text, optional PDF attachment). Returns it base64url-encoded for the Gmail API. */
export function buildRawEmail(m: MailInput, boundary = `cl_${randomBytes(12).toString('hex')}`): string {
  if (!validEmail(m.to)) throw new HttpError(422, 'no_client_email');
  const subject = cleanHeader(m.subject);
  const body = m.body.replace(/\r?\n/g, '\r\n');
  const lines = [`To: ${m.to}`, `Subject: ${encodeSubject(subject)}`, 'MIME-Version: 1.0'];
  const textPart = [
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    wrap76(Buffer.from(body, 'utf8').toString('base64')),
  ].join('\r\n');

  let message: string;
  if (m.pdf) {
    const name = m.pdf.fileName.replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 80) || 'invoice.pdf';
    message =
      [...lines, `Content-Type: multipart/mixed; boundary="${boundary}"`, '', `--${boundary}`, textPart, `--${boundary}`].join('\r\n') +
      '\r\n' +
      [
        `Content-Type: application/pdf; name="${name}"`,
        'Content-Transfer-Encoding: base64',
        `Content-Disposition: attachment; filename="${name}"`,
        '',
        wrap76(m.pdf.base64),
        `--${boundary}--`,
        '',
      ].join('\r\n');
  } else {
    message = [...lines, textPart, ''].join('\r\n');
  }
  return Buffer.from(message, 'utf8').toString('base64url');
}
