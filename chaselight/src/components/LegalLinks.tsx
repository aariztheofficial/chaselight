import { Link } from 'react-router-dom';

export default function LegalLinks({ className = '' }: { className?: string }) {
  return (
    <nav aria-label="Legal" className={`flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm ${className}`}>
      <Link to="/privacy" className="link">Privacy Policy</Link>
      <Link to="/terms" className="link">Terms</Link>
      <Link to="/cookies" className="link">Cookies</Link>
    </nav>
  );
}
