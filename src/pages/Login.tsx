import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import Alert from '../components/Alert';
import FormField, { PasswordField } from '../components/FormField';
import GoogleButton, { OrDivider } from '../components/GoogleButton';
import { initialUrlError, supabase } from '../lib/supabase';
import { validateEmail } from '../lib/validation';
import { friendlyAuthError, safeInternalPath, urlErrorMessage } from '../lib/authErrors';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as { from?: string; notice?: string } | null;
  const from = safeInternalPath(state?.from);
  const deleted = state?.notice === 'deleted';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string | null; password?: string | null }>({});
  const [formError, setFormError] = useState<string | null>(urlErrorMessage(initialUrlError));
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
      title="Welcome back!"
      subtitle="Let's keep your payments on track."
      footer={<>Don't have an account? <Link to="/register" className="link">Sign up</Link></>}
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {deleted && <Alert tone="success">Your account and all its data have been deleted.</Alert>}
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
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="text-center text-sm"><Link to="/forgot-password" className="link inline-block py-2.5">Forgot your password?</Link></p>
      </form>
      <OrDivider />
      <GoogleButton label="Continue with Google" />
    </AuthShell>
  );
}
