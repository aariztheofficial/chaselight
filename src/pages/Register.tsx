import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import Alert from '../components/Alert';
import FormField, { PasswordField } from '../components/FormField';
import GoogleButton, { OrDivider } from '../components/GoogleButton';
import { BUSINESS } from '../config/business';
import { APP_HOME } from '../config/app';
import { supabase } from '../lib/supabase';
import { validateEmail, validatePassword, validatePasswordMatch } from '../lib/validation';
import { friendlyAuthError } from '../lib/authErrors';

export default function Register() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<{ email?: string | null; password?: string | null; confirm?: string | null; agree?: string | null }>({});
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
      agree: agreed ? null : 'Please confirm that you are 18 or older and accept the Terms and Privacy Policy.',
    };
    setErrors(next);
    if (next.email || next.password || next.confirm || next.agree) return;

    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
        // Keeps a record of what was accepted and when.
        data: { terms_accepted_at: new Date().toISOString(), terms_version: BUSINESS.policyVersion },
      },
    });
    setBusy(false);

    if (error) {
      setFormError(friendlyAuthError(error));
      return;
    }
    // Email confirmation off: Supabase returns a session straight away.
    if (data.session) {
      navigate(APP_HOME, { replace: true });
      return;
    }
    // Email confirmation on (also the answer for an already-registered email, so accounts cannot be guessed).
    setSentTo(email.trim());
  }

  if (sentTo) {
    return (
      <AuthShell title="Check your email" footer={<Link to="/login" className="link">Back to log in</Link>}>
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
      subtitle="Free to start. No credit card needed."
      footer={<>Already have an account? <Link to="/login" className="link">Log in</Link></>}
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
        <div>
          <label htmlFor="agree" className="flex min-h-[44px] cursor-pointer items-start gap-3 py-1 text-sm text-ink-soft">
            <input
              id="agree" type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 accent-signal"
              aria-invalid={errors.agree ? true : undefined}
              aria-describedby={errors.agree ? 'agree-error' : undefined}
            />
            <span>
              I am at least 18 years old and I agree to the{' '}
              <Link to="/terms" target="_blank" rel="noopener noreferrer" className="link">Terms</Link> and{' '}
              <Link to="/privacy" target="_blank" rel="noopener noreferrer" className="link">Privacy Policy</Link>.
            </span>
          </label>
          {errors.agree && <p id="agree-error" className="field-error">{errors.agree}</p>}
        </div>
        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {busy ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <OrDivider />
      <GoogleButton label="Sign up with Google" />
    </AuthShell>
  );
}
