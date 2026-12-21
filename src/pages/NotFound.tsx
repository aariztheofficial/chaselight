import { Link } from 'react-router-dom';
import AuthShell from '../components/AuthShell';

export default function NotFound() {
  return (
    <AuthShell title="Page not found" subtitle="That address does not exist in ChaseLight.">
      <Link to="/" className="btn-primary w-full">Back to ChaseLight</Link>
    </AuthShell>
  );
}
