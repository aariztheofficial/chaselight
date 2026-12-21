import { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Ambient from './Ambient';
import BrandMark from './BrandMark';
import { useAuth } from '../context/AuthContext';
import { useSeo } from '../lib/seo';
import { APP_HOME } from '../config/app';

interface NavItem {
  to: string;
  label: string;
  match: (path: string) => boolean;
  icon: JSX.Element;
}

const iconProps = {
  width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true,
};

// Add new pages here as they are built.
const NAV: NavItem[] = [
  {
    to: APP_HOME, label: 'Dashboard', match: (p) => p === APP_HOME,
    icon: <svg {...iconProps}><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></svg>,
  },
  {
    to: '/invoices', label: 'Invoices', match: (p) => p.startsWith('/invoices'),
    icon: <svg {...iconProps}><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5" /><path d="M9 13h7M9 17h7" /></svg>,
  },
  {
    to: '/reminders', label: 'Reminders', match: (p) => p.startsWith('/reminders'),
    icon: <svg {...iconProps}><path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7" /><path d="M10 20a2 2 0 0 0 4 0" /></svg>,
  },
  {
    to: '/clients', label: 'Clients', match: (p) => p.startsWith('/clients'),
    icon: <svg {...iconProps}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 0 1 0 7M18 14.2c2 .7 3.5 2.6 3.5 5.8" /></svg>,
  },
  {
    to: '/settings', label: 'Settings', match: (p) => p.startsWith('/settings'),
    icon: <svg {...iconProps}><circle cx="12" cy="12" r="3" /><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.4-2.3.9a7 7 0 0 0-2-1.2L14 3h-4l-.6 2.6a7 7 0 0 0-2 1.2l-2.3-.9-2 3.4 2 1.5a7 7 0 0 0 0 2.4l-2 1.5 2 3.4 2.3-.9a7 7 0 0 0 2 1.2L10 21h4l.6-2.6a7 7 0 0 0 2-1.2l2.3.9 2-3.4-2-1.5c.1-.4.1-.8.1-1.2z" /></svg>,
  },
];

export default function Layout() {
  const { pathname } = useLocation();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [leaving, setLeaving] = useState(false);

  async function onSignOut() {
    setLeaving(true);
    await signOut();
    navigate('/login', { replace: true });
  }

  const pageTitle =
    pathname === APP_HOME ? 'Dashboard'
    : pathname === '/invoices/new' ? 'New invoice'
    : pathname.endsWith('/edit') ? 'Edit invoice'
    : pathname.startsWith('/invoices/') ? 'Invoice'
    : pathname.startsWith('/invoices') ? 'Invoices'
    : pathname.startsWith('/reminders') ? 'Reminders'
    : pathname.startsWith('/clients') ? 'Clients'
    : pathname.startsWith('/settings') ? 'Settings'
    : pathname.startsWith('/auth/gmail') ? 'Connecting Gmail'
    : 'ChaseLight';
  useSeo({ title: `${pageTitle} | ChaseLight`, path: pathname, noindex: true });

  const onFormPage = pathname === '/invoices/new' || pathname.endsWith('/edit');

  return (
    <div className="min-h-screen">
      <Ambient />
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2">
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-white/5 bg-side/95 p-4 backdrop-blur md:flex">
        <Link to={APP_HOME} className="mb-6 mt-1 px-2 no-underline" aria-label="ChaseLight dashboard"><BrandMark light /></Link>
        <Link to="/invoices/new" className="btn-primary mb-4 w-full">+ New invoice</Link>
        <nav aria-label="Main" className="flex-1 space-y-1">
          {NAV.map((n) => {
            const active = n.match(pathname);
            return (
              <Link
                key={n.to} to={n.to} aria-current={active ? 'page' : undefined}
                className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm font-semibold no-underline transition-colors ${
                  active ? 'bg-signal/15 text-white ring-1 ring-signal/40' : 'text-[#C1C3CC] hover:bg-white/5'
                }`}
              >
                <span className={active ? 'text-signal' : ''}>{n.icon}</span>{n.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 pt-3">
          <p className="truncate px-2 text-xs text-[#8C8F9B]">{user?.email}</p>
          <button
            type="button" onClick={onSignOut} disabled={leaving}
            className="mt-1 flex min-h-[44px] w-full items-center rounded-xl px-3 text-sm font-semibold text-[#C1C3CC] hover:bg-white/5"
          >
            {leaving ? 'Logging out…' : 'Log out'}
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-10 border-b border-line bg-surface/85 backdrop-blur md:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Link to={APP_HOME} className="inline-flex min-h-[44px] items-center no-underline" aria-label="ChaseLight dashboard"><BrandMark size={32} /></Link>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-5xl px-4 pb-32 pt-5 md:ml-64 md:max-w-none md:px-8 md:pb-10 md:pt-8">
        <div key={pathname} className="page-in mx-auto max-w-5xl">
          <Outlet />
        </div>
      </main>

      {/* Mobile: floating add button + bottom tabs */}
      {!onFormPage && (
        <Link
          to="/invoices/new"
          aria-label="New invoice"
          className="btn-primary fixed bottom-[calc(4.9rem+env(safe-area-inset-bottom))] right-4 z-10 !h-14 !min-h-0 !w-14 !rounded-full !p-0 text-3xl font-light leading-none md:hidden"
        >
          +
        </Link>
      )}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <div className="mx-auto grid max-w-3xl grid-cols-5">
          {NAV.map((n) => {
            const active = n.match(pathname);
            return (
              <Link
                key={n.to} to={n.to} aria-current={active ? 'page' : undefined}
                className={`flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold no-underline ${active ? 'text-accent' : 'text-ink-mute'}`}
              >
                {n.icon}{n.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
