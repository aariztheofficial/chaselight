interface DbLikeError {
  message?: string;
  code?: string;
}

/** Plain-language messages for database errors. */
export function friendlyDbError(err: DbLikeError | null | undefined): string {
  const message = (err?.message ?? '').toLowerCase();
  const code = err?.code ?? '';

  if (message.includes('failed to fetch') || message.includes('networkerror')) {
    return 'Cannot reach the server. Check your internet connection and try again.';
  }
  if (message.includes('payments cannot add up')) return 'That payment is more than the amount still owed.';
  if (message.includes('cannot be lower than the payments')) {
    return 'The invoice amount cannot be lower than the payments already recorded.';
  }
  if (code === '23505') {
    if (message.includes('invoices_number_unique')) return 'You already have an invoice with this number.';
    if (message.includes('clients_user_name_unique')) return 'You already have a client with this name.';
    return 'That record already exists.';
  }
  if (code === '23503') return 'This record is still linked to other data, so it cannot be removed.';
  if (code === '23514') return 'One of the values is not allowed. Check the form and try again.';
  if (code === '42501' || code === 'PGRST301' || message.includes('jwt')) {
    return 'Your session has expired. Please log in again.';
  }
  if (code === 'PGRST202' || code === '42883' || message.includes('could not find the function')) {
    return 'Account deletion is not set up on the database yet. Run supabase/migrations/002_security_hardening.sql in Supabase.';
  }
  if (code === '42P01') return 'The database tables are missing. Run supabase/schema.sql in Supabase.';
  return 'Something went wrong. Please try again.';
}
