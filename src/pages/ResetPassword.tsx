import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import Alert from '../components/Alert';
import Spinner from '../components/Spinner';
import { PasswordField } from '../components/FormField';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { validatePassword, validatePasswordMatch } from '../lib/validation';
import { friendlyAuthError } from '../lib/authErrors';
import { APP_HOME } from '../config/app';

export default function ResetPassword() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ password?: string | null; confirm?: string | null }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (loading) return <Spinner label="Checking your reset link" />;

  // The emailed link signs the person in. No session means the link is missing, expired or already used.
  if (!user) {
    return (
      <AuthShell title="Link not valid" footer={<Link to="/login" className="link">Back to log in</Link>}>
        <Alert tone="error">
          This reset link has expired or was already used. <Link to="/forgot-password" className="link">Request a new link</Link>.
        </Alert>
      </AuthShell>
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const next = { password: validatePassword(password), confirm: validatePasswordMatch(password, confirm) };
    setErrors(next);
    if (next.password || next.confirm) return;

    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      setFormError(friendlyAuthError(error));
      return;
    }
    navigate(APP_HOME, { replace: true });
  }

  return (
    <AuthShell title="Choose a new password" subtitle={`For ${user.email ?? 'your account'}.`}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && <Alert tone="error">{formError}</Alert>}
        <PasswordField
          id="password" label="New password" autoComplete="new-password" hint="At least 8 characters."
          value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password}
        />
        <PasswordField
          id="confirm" label="Confirm new password" autoComplete="new-password"
          value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm}
        />
        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {busy ? 'Saving…' : 'Save new password'}
        </button>
      </form>
    </AuthShell>
  );
}
