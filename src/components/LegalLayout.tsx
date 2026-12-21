import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import BrandMark from './BrandMark';
import BusinessDetails from './BusinessDetails';
import LegalLinks from './LegalLinks';
import { useAuth } from '../context/AuthContext';
import { useSeo } from '../lib/seo';
import { BUSINESS } from '../config/business';
import { APP_HOME } from '../config/app';

export default function LegalLayout({
  title,
  description,
  path,
  children,
}: {
  title: string;
  description: string;
  path: string;
  children: ReactNode;
}) {
  const { user } = useAuth();
  useSeo({ title: `${title} | ChaseLight`, description, path });
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 md:py-10">
      <div className="flex items-center justify-between gap-3">
        <Link to={user ? APP_HOME : '/'} className="no-underline" aria-label="ChaseLight home"><BrandMark /></Link>
        <Link to={user ? APP_HOME : '/'} className="link text-sm">← Back to the app</Link>
      </div>
      <main id="main" className="card mt-6 md:p-8">
        <h1 className="text-2xl md:text-3xl">{title}</h1>
        <p className="mt-1 text-sm text-ink-mute">Last updated: {BUSINESS.policyDate}</p>
        <div className="legal">{children}</div>
      </main>
      <footer className="mt-6 space-y-4 text-center text-sm">
        <LegalLinks />
        <div className="flex justify-center"><BusinessDetails /></div>
      </footer>
    </div>
  );
}
