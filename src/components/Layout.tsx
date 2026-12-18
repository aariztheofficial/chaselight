import { NavLink, Outlet } from 'react-router-dom';
import BrandMark from './BrandMark';

interface NavItem {
  to: string;
  label: string;
  end?: boolean;
  icon: JSX.Element;
}

const iconProps = {
  width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true,
};

// Add new pages here as they are built.
const NAV: NavItem[] = [
  {
    to: '/', label: 'Dashboard', end: true,
    icon: <svg {...iconProps}><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></svg>,
  },
  {
    to: '/settings', label: 'Settings',
    icon: <svg {...iconProps}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></svg>,
  },
];

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-xs font-medium no-underline md:flex-row md:gap-2 md:rounded-lg md:px-3 md:text-sm ${
    isActive ? 'text-ink md:bg-paper' : 'text-ink-mute hover:text-ink'
  }`;

export default function Layout() {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <BrandMark />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={linkClass}>{n.icon}{n.label}</NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pb-28 pt-6 md:pb-10">
        <Outlet />
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="mx-auto grid max-w-3xl" style={{ gridTemplateColumns: `repeat(${NAV.length}, minmax(0, 1fr))` }}>
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={linkClass}>{n.icon}{n.label}</NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
