import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

/** True when both environment variables are present. */
export const isSupabaseConfigured = Boolean(url && key);

/**
 * Safety net: the browser must only ever hold the public key.
 * If someone pastes a service-role / secret key by mistake, stop immediately.
 */
function assertPublicKey(k: string): void {
  if (k.startsWith('sb_secret_')) {
    throw new Error('A Supabase secret key was found in the frontend settings. Use the anon/publishable key instead.');
  }
  const parts = k.split('.');
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
      if (payload?.role === 'service_role') {
        throw new Error('The Supabase service_role key was found in the frontend settings. Use the anon key instead.');
      }
    } catch (e) {
      if (e instanceof Error && e.message.includes('service_role')) throw e;
      // Not a decodable JWT: ignore.
    }
  }
}

if (isSupabaseConfigured) assertPublicKey(key as string);

/**
 * If an email link or Google sign-in sent the person back with an error in the address,
 * remember its short code (for example "otp_expired") before the address is cleaned up.
 */
export const initialUrlError: string | null = (() => {
  if (typeof window === 'undefined') return null;
  const query = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const code = query.get('error_code') ?? hash.get('error_code') ?? query.get('error') ?? hash.get('error');
  return code ? code.slice(0, 60) : null;
})();

// Placeholder values keep createClient from crashing when setup is incomplete.
// The app checks isSupabaseConfigured and shows setup help instead of using it.
export const supabase = createClient(
  isSupabaseConfigured ? (url as string) : 'http://localhost:54321',
  isSupabaseConfigured ? (key as string) : 'public-anon-key-not-set',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  },
);
