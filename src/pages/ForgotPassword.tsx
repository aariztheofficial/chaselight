import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import Alert from '../components/Alert';
import FormField from '../components/FormField';
import { supabase } from '../lib/supabase';
import { validateEmail } from '../lib/validation';
import { friendlyAuthError } from '../lib/authErrors';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const emailError = validateEmail(email);
    setError(emailError);
    if (emailError) return;

    setBusy(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (err) {
      setFormError(friendlyAuthError(err));
      return;
    }
    setSent(true); // same message whether or not the email has an account
  }

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your email and we will send you a reset link."
      footer={<Link to="/login" className="link">Back to log in</Link>}
    >
      {sent ? (
        <Alert tone="success">
          If an account exists for <strong>{email.trim()}</strong>, a reset link is on its way. Open it on this phone.
        </Alert>
      ) : (
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {formError && <Alert tone="error">{formError}</Alert>}
          <FormField
            id="email" label="Email" type="email" autoComplete="email" inputMode="email"
            value={email} onChange={(e) => setEmail(e.target.value)} error={error}
          />
          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {busy ? 'Sending…' : 'Send reset link'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
