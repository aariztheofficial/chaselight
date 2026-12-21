import { APP_HOME } from '../config/app';

/** Turns Supabase/network errors into plain-language messages. */
export function friendlyAuthError(err: unknown): string {
  const message = (err instanceof Error ? err.message : String(err ?? '')).toLowerCase();

  if (message.includes('provider is not enabled') || message.includes('unsupported provider')) {
    return 'Google sign-in is not switched on yet. Use your email and password for now.';
  }
  if (message.includes('invalid login credentials')) return 'The email or password is incorrect.';
  if (message.includes('email not confirmed')) {
    return 'Confirm your email first. Open the message we sent you and tap the link.';
  }
  if (message.includes('rate limit') || message.includes('too many') || message.includes('security purposes')) {
    return 'Too many attempts. Wait a few minutes, then try again.';
  }
  if (message.includes('failed to fetch') || message.includes('network')) {
    return 'Cannot reach the server. Check your internet connection and try again.';
  }
  if (message.includes('password') && message.includes('should be at least')) {
    return 'Use at least 8 characters for your password.';
  }
  if (message.includes('same password') || message.includes('different from the old')) {
    return 'Choose a password you have not used on this account before.';
  }
  if (message.includes('expired') || (message.includes('invalid') && message.includes('token'))) {
    return 'This link has expired or was already used. Request a new one.';
  }
  return 'Something went wrong. Please try again.';
}

/** Only allow redirects to pages inside this app. */
export function safeInternalPath(path: unknown): string {
  // Must start with a single "/", with no backslash, control characters or second slash right after it.
  if (typeof path === 'string' && path.length <= 300 && /^\/(?![\/\\])[^\\\u0000-\u001f]*$/.test(path)) return path;
  return APP_HOME;
}

/** Message for an error that came back in the page address after an email link or Google sign-in. */
export function urlErrorMessage(code: string | null): string | null {
  if (!code) return null;
  if (code === 'otp_expired') return 'That email link has expired or was already used. Request a new one.';
  if (code === 'access_denied') return 'Sign-in was cancelled or not allowed. Please try again.';
  return 'Sign-in did not complete. Please try again.';
}
