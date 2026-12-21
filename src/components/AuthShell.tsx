import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSeo } from '../lib/seo';
import Ambient from './Ambient';
import { LogoIcon } from './BrandMark';
import LegalLinks from './LegalLinks';

export default function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const { pathname } = useLocation();
  useSeo({ title: `${title} | ChaseLight`, path: pathname, noindex: true });
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <Ambient />
      <div className="page-in w-full max-w-md">
        <Link to="/" className="flex flex-col items-center text-center no-underline" aria-label="ChaseLight home">
          <LogoIcon size={84} />
          <span className="mt-3 text-lg font-bold tracking-tight">ChaseLight</span>
        </Link>
        <div className="mt-8 rounded-card border border-line bg-surface/90 p-6 backdrop-blur md:p-8" style={{ boxShadow: '0 30px 70px -30px rgb(0 0 0 / 0.8), 0 0 0 1px rgb(var(--signal) / 0.06)' }}>
          <h1 className="text-center text-2xl">{title}</h1>
          {subtitle && <p className="mt-1 text-center text-ink-soft">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <div className="mt-6 text-center text-sm text-ink-soft">{footer}</div>}
        <LegalLinks className="mt-6" />
      </div>
    </div>
  );
}
