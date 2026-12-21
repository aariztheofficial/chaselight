import { useAuth } from '../context/AuthContext';
import type { PdfBusiness } from './pdf';

export interface BusinessSettings extends PdfBusiness {
  sender: string; // name used to sign messages
  defaultCurrency: string;
  defaultCountryCode: string;
}

/** Business details the person saved in Settings (kept with their account). */
export function useBusiness(): BusinessSettings {
  const { user } = useAuth();
  const m = (user?.user_metadata ?? {}) as Record<string, unknown>;
  const str = (k: string) => (typeof m[k] === 'string' ? (m[k] as string) : '');
  const name = str('business_name');
  return {
    name,
    sender: name,
    address: str('business_address'),
    email: str('business_email') || (user?.email ?? ''),
    phone: str('business_phone'),
    defaultCurrency: str('default_currency') || 'USD',
    defaultCountryCode: str('default_country_code'),
  };
}
