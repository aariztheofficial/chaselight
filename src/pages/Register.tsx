import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import Alert from '../components/Alert';
import FormField, { PasswordField } from '../components/FormField';
import { supabase } from '../lib/supabase';
import { validateEmail, validatePassword, validatePasswordMatch } from '../lib/validation';
import { friendlyAuthError } from '../lib/authErrors';

export default function Register() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ email?: string | null; password?: string | null; confirm?: string | null }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const next = {
      email: validateEmail(email),
      password: validatePassword(password),
      confirm: validatePasswordMatch(password, confirm),
    };
    setErrors(next);
    if (next.email || next.password || next.confirm) return;

    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo: `${window.location.origin}/login` },
    });
    setBusy(false);

    if (error) {
      setFormError(friendlyAuthError(error));
      return;
    }
    // Email confirmation off: Supabase returns a session straight away.
    if (data.session) {
      navigate('/', { replace: true });
      return;
    }
    // Email confirmation on (also the answer for an already-registered email, so accounts cannot be guessed).
    setSentTo(email.trim());
  }

  if (sentTo) {
    return (
      <AuthShell title="Check your email" footer={<Link to="/login">Back to log in</Link>}>
        <Alert tone="success">
          If this email can be registered, a confirmation link is on its way to <strong>{sentTo}</strong>.
          Tap the link, then log in. Check your spam folder if it does not arrive within a few minutes.
        </Alert>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Free to start. No card needed."
      footer={<>Already have an account? <Link to="/login">Log in</Link></>}
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && <Alert tone="error">{formError}</Alert>}
        <FormField
          id="email" label="Email" type="email" autoComplete="email" inputMode="email"
          value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email}
        />
        <PasswordField
          id="password" label="Password" autoComplete="new-password" hint="At least 8 characters."
          value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password}
        />
        <PasswordField
          id="confirm" label="Confirm password" autoComplete="new-password"
          value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm}
        />
        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {busy ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  );
}
