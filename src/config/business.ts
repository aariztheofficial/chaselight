/**
 * Business details shown on the landing page, legal pages and Settings.
 * The email and name can be overridden with Netlify environment variables
 * (VITE_CONTACT_EMAIL, VITE_LEGAL_NAME). They are public information.
 */
const env = import.meta.env;

export const BUSINESS = {
  appName: 'ChaseLight',
  founderName: 'Aariz Anwar Khan',
  legalName: (env.VITE_LEGAL_NAME ?? '').trim() || 'Aariz Anwar Khan',
  contactEmail: (env.VITE_CONTACT_EMAIL ?? '').trim() || 'miuinote3defult@gmail.com',
  addressLines: ['Sopore 193201', 'Jammu and Kashmir', 'India'],
  country: 'India',
  siteUrl: 'https://chaselight.netlify.app',
  policyDate: '19 December 2026',
  policyVersion: '2026-12-19',
} as const;
