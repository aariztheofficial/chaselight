import type { ReactNode } from 'react';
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
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center text-center">
          <LogoIcon size={88} />
          <p className="mt-3 text-lg font-semibold tracking-tight">ChaseLight</p>
        </div>
        <div className="mt-8 rounded-card border border-line bg-surface p-6 md:p-8">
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
