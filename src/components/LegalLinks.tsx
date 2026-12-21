import { Link } from 'react-router-dom';

export default function LegalLinks({ className = '' }: { className?: string }) {
  return (
    <nav aria-label="Legal" className={`flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm ${className}`}>
      <Link to="/privacy" className="link inline-block px-1 py-2.5">Privacy Policy</Link>
      <Link to="/terms" className="link inline-block px-1 py-2.5">Terms</Link>
      <Link to="/cookies" className="link inline-block px-1 py-2.5">Cookies</Link>
    </nav>
  );
}
