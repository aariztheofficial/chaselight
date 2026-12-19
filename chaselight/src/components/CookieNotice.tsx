import { useState } from 'react';
import { Link } from 'react-router-dom';

const KEY = 'cl-notice';

function alreadySeen(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * ChaseLight sets no cookies and runs no analytics or ads, so this is an honest notice,
 * not an accept/reject choice. If tracking is ever added, replace it with a real consent banner.
 */
export default function CookieNotice() {
  const [show, setShow] = useState(() => !alreadySeen());
  if (!show) return null;

  function dismiss() {
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      // Storage blocked: the notice simply returns next visit.
    }
    setShow(false);
  }

  return (
    <div
      role="region"
      aria-label="Storage notice"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-lg"
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-ink-soft">
          ChaseLight uses your browser's storage only to keep you signed in and remember your theme. No ads, no tracking, no
          analytics. <Link to="/cookies" className="link">Learn more</Link>
        </p>
        <button type="button" className="btn-primary shrink-0" onClick={dismiss}>OK, got it</button>
      </div>
    </div>
  );
}
