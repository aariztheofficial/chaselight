import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import Alert from '../components/Alert';
import FormField, { PasswordField } from '../components/FormField';
import { supabase } from '../lib/supabase';
import { validateEmail } from '../lib/validation';
import { friendlyAuthError, safeInternalPath } from '../lib/authErrors';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = safeInternalPath((location.state as { from?: string } | null)?.from);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string | null; password?: string | null }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const next = {
      email: validateEmail(email),
      password: password ? null : 'Enter your password.',
    };
    setErrors(next);
    if (next.email || next.password) return;

    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) {
      setFormError(friendlyAuthError(error));
      return;
    }
    navigate(from, { replace: true });
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to see who owes you money."
      footer={<>New to ChaseLight? <Link to="/register">Create an account</Link></>}
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && <Alert tone="error">{formError}</Alert>}
        <FormField
          id="email" label="Email" type="email" autoComplete="email" inputMode="email"
          value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email}
        />
        <PasswordField
          id="password" label="Password" autoComplete="current-password"
          value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password}
        />
        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>
        <p className="text-sm"><Link to="/forgot-password">Forgot your password?</Link></p>
      </form>
    </AuthShell>
  );
}
