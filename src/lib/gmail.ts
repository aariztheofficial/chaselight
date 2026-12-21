import { supabase } from './supabase';

export class GmailError extends Error {
  code: string;
  constructor(message: string, code: string) {
    super(message);
    this.code = code;
  }
}

const MESSAGES: Record<string, string> = {
  auth: 'Please log in again.',
  unavailable: 'The Gmail service is not available on this site yet. See docs/GMAIL-SETUP.md.',
  not_configured: 'Gmail is not set up on this site yet. See docs/GMAIL-SETUP.md.',
  not_connected: 'Gmail is not connected. Connect it in Settings, then Integrations.',
  reauth_required: 'Google no longer allows ChaseLight to use this Gmail account. Please connect it again in Settings.',
  no_client_email: 'This client has no email address. Add one by editing the invoice.',
  rate_limited: 'You have sent a lot of emails in the last hour. Please wait a little before sending more.',
  pdf_invalid: 'The invoice PDF could not be attached. Try again without the attachment.',
  too_large: 'The attachment is too large to send.',
  gmail_rejected: 'Gmail did not accept the message. Nothing was sent.',
  permission_missing: 'Sending permission was not granted. Connect again and tick the box that lets ChaseLight send email.',
  bad_state: 'The connection attempt expired or did not match. Please start again.',
  not_found: 'This invoice was not found.',
  bad_request: 'Something in the message is not valid. Check it and try again.',
  google_error: 'Google did not complete the connection. Please try again.',
};

async function call<T>(name: string, method: 'GET' | 'POST', body?: unknown): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new GmailError(MESSAGES.auth, 'auth');

  let res: Response;
  try {
    res = await fetch(`/.netlify/functions/${name}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new GmailError('Cannot reach the server. Check your internet connection.', 'network');
  }

  let json: { code?: string; [k: string]: unknown } | null = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  // A missing function can come back as the app's own HTML page, which is not JSON.
  if (json === null) throw new GmailError(MESSAGES.unavailable, 'unavailable');
  if (!res.ok) {
    const code = typeof json.code === 'string' ? json.code : 'error';
    throw new GmailError(MESSAGES[code] ?? 'Something went wrong. Nothing was sent.', code);
  }
  return json as T;
}

export interface GmailConnection {
  email: string;
  connected_at: string;
}

/** Reads only the non-secret columns. Returns null when nothing is connected. */
export async function getGmailConnection(): Promise<GmailConnection | null> {
  const { data, error } = await supabase.from('gmail_connections').select('email, connected_at').maybeSingle();
  if (error) {
    if (error.code === '42P01' || error.code === 'PGRST205') return null; // tables not created yet
    throw new GmailError('Could not check the Gmail connection.', 'status');
  }
  return data ? ({ email: String(data.email), connected_at: String(data.connected_at) } as GmailConnection) : null;
}

const STATE_KEY = 'cl-gmail-state';

export async function startGmailConnect(): Promise<void> {
  const { url, state } = await call<{ url: string; state: string }>('gmail-start', 'POST', {});
  try {
    sessionStorage.setItem(STATE_KEY, state);
  } catch {
    // Without session storage the connection still works. The extra browser check is skipped.
  }
  window.location.assign(url);
}

export async function finishGmailConnect(code: string, state: string): Promise<{ email: string }> {
  let saved: string | null = null;
  try {
    saved = sessionStorage.getItem(STATE_KEY);
    sessionStorage.removeItem(STATE_KEY);
  } catch {
    saved = null;
  }
  if (saved !== null && saved !== state) throw new GmailError(MESSAGES.bad_state, 'bad_state');
  return call<{ email: string }>('gmail-connect', 'POST', { code, state });
}

export async function disconnectGmail(): Promise<void> {
  await call<{ ok: boolean }>('gmail-disconnect', 'POST', {});
}

export interface SendPayload {
  invoiceId: string;
  kind: 'invoice' | 'friendly' | 'firm' | 'final';
  subject: string;
  body: string;
  pdfBase64?: string;
}

/** Sends through the user's own Gmail, only after they press the send button. */
export async function sendWithGmail(p: SendPayload): Promise<{ messageId: string; to: string }> {
  return call<{ messageId: string; to: string }>('gmail-send', 'POST', p);
}
