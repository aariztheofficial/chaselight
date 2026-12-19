import { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import BrandMark, { LogoIcon } from './BrandMark';
import { useAuth } from '../context/AuthContext';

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
    to: '/', label: 'Dashboard', match: (p) => p === '/',
    icon: <svg {...iconProps}><path d="M3 11l9-8 9 8" /><path d="M5 10v10h5v-6h4v6h5V10" /></svg>,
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

  const onFormPage = pathname === '/invoices/new' || pathname.endsWith('/edit');

  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2">
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col bg-side p-4 md:flex">
        <Link to="/" className="mb-6 mt-1 px-2 no-underline" aria-label="ChaseLight home"><BrandMark light /></Link>
        <Link to="/invoices/new" className="btn-primary mb-4 w-full">+ New invoice</Link>
        <nav aria-label="Main" className="flex-1 space-y-1">
          {NAV.map((n) => {
            const active = n.match(pathname);
            return (
              <Link
                key={n.to} to={n.to} aria-current={active ? 'page' : undefined}
                className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm font-medium no-underline ${
                  active ? 'bg-signal text-on-signal' : 'text-[#C4C6CE] hover:bg-white/5'
                }`}
              >
                {n.icon}{n.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 pt-3">
          <p className="truncate px-2 text-xs text-[#9A9CA6]">{user?.email}</p>
          <button
            type="button" onClick={onSignOut} disabled={leaving}
            className="mt-1 flex min-h-[44px] w-full items-center rounded-xl px-3 text-sm font-medium text-[#C4C6CE] hover:bg-white/5"
          >
            {leaving ? 'Logging out…' : 'Log out'}
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-10 border-b border-line bg-surface md:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Link to="/" className="no-underline" aria-label="ChaseLight home"><BrandMark size={32} /></Link>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-5xl px-4 pb-32 pt-5 md:ml-64 md:max-w-none md:px-8 md:pb-10 md:pt-8">
        <div className="mx-auto max-w-5xl">
          <Outlet />
        </div>
      </main>

      {/* Mobile: floating add button + bottom tabs */}
      {!onFormPage && (
        <Link
          to="/invoices/new"
          aria-label="New invoice"
          className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] right-4 z-10 flex h-14 w-14 items-center justify-center rounded-full bg-signal text-3xl font-light leading-none text-on-signal no-underline shadow-lg md:hidden"
        >
          +
        </Link>
      )}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
        <div className="mx-auto grid max-w-3xl grid-cols-4">
          {NAV.map((n) => {
            const active = n.match(pathname);
            return (
              <Link
                key={n.to} to={n.to} aria-current={active ? 'page' : undefined}
                className={`flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-xs font-medium no-underline ${active ? 'text-accent' : 'text-ink-mute'}`}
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
