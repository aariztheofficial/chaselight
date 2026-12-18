/** Turns Supabase/network errors into plain-language messages. */
export function friendlyAuthError(err: unknown): string {
  const message = (err instanceof Error ? err.message : String(err ?? '')).toLowerCase();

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
  if (typeof path === 'string' && path.startsWith('/') && !path.startsWith('//')) return path;
  return '/';
}
