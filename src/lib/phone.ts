/**
 * Phone numbers are stored in international format: "+" then country code then number (8 to 15 digits).
 * WhatsApp click-to-chat needs the country code, so a number without one is only accepted
 * when the user has set a default country code in Settings.
 */
export function normalizePhone(input: string, defaultCountryCode = ''): string | null {
  const raw = input.trim();
  if (!raw) return null;
  if (/[^\d\s\-().+]/.test(raw)) return null;
  let s = raw.replace(/[\s\-().]/g, '');
  if (s.startsWith('00')) s = `+${s.slice(2)}`;
  if (!s.startsWith('+')) {
    const cc = defaultCountryCode.replace(/\D/g, '');
    if (!cc) return null;
    s = `+${cc}${s.replace(/^0+/, '')}`;
  }
  return /^\+[1-9]\d{7,14}$/.test(s) ? s : null;
}

export function validatePhone(input: string, defaultCountryCode = ''): string | null {
  if (!input.trim()) return null; // optional
  if (normalizePhone(input, defaultCountryCode)) return null;
  return defaultCountryCode.trim()
    ? 'Enter a valid phone number, for example +91 98765 43210.'
    : 'Include the country code, for example +91 98765 43210.';
}

/** The official WhatsApp click-to-chat link. Opens WhatsApp with the chat and message ready; the user presses Send. */
export function whatsappUrl(phone: string | null, text: string): string {
  const digits = (phone ?? '').replace(/\D/g, '');
  const query = `text=${encodeURIComponent(text)}`;
  return digits ? `https://wa.me/${digits}?${query}` : `https://wa.me/?${query}`;
}

/** Shows +919876543210 as +91 98765 43210 style grouping is country-specific, so just return the stored value. */
export function formatPhone(phone: string | null): string {
  return phone ?? '';
}
