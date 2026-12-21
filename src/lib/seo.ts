import { useEffect } from 'react';
import { BUSINESS } from '../config/business';

export const SEO_DEFAULT = {
  title: 'ChaseLight: Invoice Tracker & Payment Reminders',
  description:
    'Track unpaid invoices, see who owes you money, and send friendly, firm or final payment reminders by WhatsApp or Gmail. Free for freelancers.',
};

export interface SeoOptions {
  title: string;
  description?: string;
  /** Path of this page, for example "/privacy". Used for the canonical link and the share address. */
  path?: string;
  /** Ask search engines not to list this page (login, dashboard and other private pages). */
  noindex?: boolean;
}

function setMeta(doc: Document, attr: 'name' | 'property', key: string, value: string): void {
  let el = doc.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = doc.createElement('meta');
    el.setAttribute(attr, key);
    doc.head.appendChild(el);
  }
  el.setAttribute('content', value);
}

function setCanonical(doc: Document, href: string): void {
  let el = doc.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = doc.createElement('link');
    el.setAttribute('rel', 'canonical');
    doc.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

/** Updates the page title and the search and share tags. The site is a single page app, so this runs on every screen change. */
export function applySeo(o: SeoOptions, doc: Document = document): void {
  const description = o.description ?? SEO_DEFAULT.description;
  const url = `${BUSINESS.siteUrl}${o.path ?? '/'}`;
  doc.title = o.title;
  setMeta(doc, 'name', 'description', description);
  setMeta(doc, 'name', 'robots', o.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large');
  setMeta(doc, 'property', 'og:title', o.title);
  setMeta(doc, 'property', 'og:description', description);
  setMeta(doc, 'property', 'og:url', url);
  setMeta(doc, 'name', 'twitter:title', o.title);
  setMeta(doc, 'name', 'twitter:description', description);
  setCanonical(doc, url);
}

export function useSeo({ title, description, path, noindex }: SeoOptions): void {
  useEffect(() => {
    applySeo({ title, description, path, noindex });
    return () => applySeo({ title: SEO_DEFAULT.title, path: '/' });
  }, [title, description, path, noindex]);
}
