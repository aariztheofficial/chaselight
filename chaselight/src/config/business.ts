/**
 * Business details shown on the legal pages and in Settings.
 * The email and legal name come from environment variables so you can change them
 * in Netlify without touching code. They are public information.
 */
const env = import.meta.env;

export const BUSINESS = {
  appName: 'ChaseLight',
  legalName: (env.VITE_LEGAL_NAME ?? '').trim(),
  contactEmail: (env.VITE_CONTACT_EMAIL ?? '').trim(),
  addressLines: ['Sopore 193201', 'Jammu and Kashmir', 'India'],
  country: 'India',
  siteUrl: 'https://chaselight.netlify.app',
  policyDate: '19 December 2026',
  policyVersion: '2026-12-19',
} as const;
