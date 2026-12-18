import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Settings() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  async function onSignOut() {
    setBusy(true);
    await signOut();
    navigate('/login', { replace: true });
  }

  return (
    <div>
      <h1 className="text-2xl">Settings</h1>
      <section className="card mt-4" aria-labelledby="account-heading">
        <h2 id="account-heading" className="text-lg">Account</h2>
        <p className="mt-1 text-ink-soft">Signed in as</p>
        <p className="break-all font-medium">{user?.email}</p>
        <button type="button" className="btn-secondary mt-4 w-full sm:w-auto" onClick={onSignOut} disabled={busy}>
          {busy ? 'Logging out…' : 'Log out'}
        </button>
      </section>
    </div>
  );
}
