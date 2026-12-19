import { useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import Alert from '../components/Alert';
import FormField, { PasswordField } from '../components/FormField';
import { useAuth } from '../context/AuthContext';
import BusinessDetails from '../components/BusinessDetails';
import LegalLinks from '../components/LegalLinks';
import Sheet from '../components/Sheet';
import { deleteAccount, fetchInvoices } from '../lib/api';
import { friendlyAuthError } from '../lib/authErrors';
import { downloadInvoicesCsv } from '../lib/csv';
import { todayISO } from '../lib/format';
import { supabase } from '../lib/supabase';
import { getTheme, setTheme, type Theme } from '../lib/theme';
import { CURRENCIES, validateBusinessName, validatePassword, validatePasswordMatch } from '../lib/validation';

export default function Settings() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const today = useMemo(() => todayISO(), []);
  const meta = user?.user_metadata ?? {};

  const [businessName, setBusinessName] = useState(String(meta.business_name ?? ''));
  const [currency, setCurrency] = useState(String(meta.default_currency ?? 'USD'));
  const [profileMsg, setProfileMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [theme, setThemeState] = useState<Theme>(getTheme());

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [pwErrors, setPwErrors] = useState<{ password?: string | null; confirm?: string | null }>({});
  const [pwMsg, setPwMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  const [exportMsg, setExportMsg] = useState<{ tone: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [exporting, setExporting] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const [delOpen, setDelOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [delBusy, setDelBusy] = useState(false);
  const [delError, setDelError] = useState<string | null>(null);

  async function onSaveProfile(e: FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    const err = validateBusinessName(businessName);
    setProfileErr(err);
    if (err) return;
    setSavingProfile(true);
    const { error } = await supabase.auth.updateUser({
      data: { business_name: businessName.trim(), default_currency: currency },
    });
    setSavingProfile(false);
    setProfileMsg(error ? { tone: 'error', text: friendlyAuthError(error) } : { tone: 'success', text: 'Saved.' });
  }

  function onTheme(next: Theme) {
    setTheme(next);
    setThemeState(next);
  }

  async function onChangePassword(e: FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    const next = { password: validatePassword(password), confirm: validatePasswordMatch(password, confirm) };
    setPwErrors(next);
    if (next.password || next.confirm) return;
    setSavingPw(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSavingPw(false);
    if (error) {
      setPwMsg({ tone: 'error', text: friendlyAuthError(error) });
      return;
    }
    setPassword('');
    setConfirm('');
    setPwMsg({ tone: 'success', text: 'Password updated.' });
  }

  async function onExport() {
    setExporting(true);
    setExportMsg(null);
    try {
      const list = await fetchInvoices();
      if (list.length === 0) {
        setExportMsg({ tone: 'info', text: 'There are no invoices to export yet.' });
      } else {
        downloadInvoicesCsv(list, today);
        setExportMsg({ tone: 'success', text: 'Your CSV file was saved to your Downloads.' });
      }
    } catch (e) {
      setExportMsg({ tone: 'error', text: e instanceof Error ? e.message : 'Something went wrong. Please try again.' });
    }
    setExporting(false);
  }

  async function onDeleteAccount() {
    setDelBusy(true);
    setDelError(null);
    try {
      await deleteAccount();
    } catch (e) {
      setDelBusy(false);
      setDelError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
      return;
    }
    // The login no longer exists. Clear this device's session and say goodbye.
    await supabase.auth.signOut({ scope: 'local' });
    navigate('/login', { replace: true, state: { notice: 'deleted' } });
  }

  async function onSignOut() {
    setLeaving(true);
    await signOut();
    navigate('/login', { replace: true });
  }

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <h1 className="text-2xl md:text-3xl">Settings</h1>

      <form onSubmit={onSaveProfile} noValidate className="card space-y-4" aria-labelledby="profile-heading">
        <h2 id="profile-heading" className="text-lg">Your business</h2>
        {profileMsg && <Alert tone={profileMsg.tone}>{profileMsg.text}</Alert>}
        <FormField
          id="businessName" label="Name used to sign reminders" maxLength={80} autoComplete="organization"
          hint="For example your name or your business name."
          value={businessName} onChange={(e) => setBusinessName(e.target.value)} error={profileErr}
        />
        <div>
          <label htmlFor="defaultCurrency" className="field-label">Default currency for new invoices</label>
          <select id="defaultCurrency" className="field-input" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <button type="submit" className="btn-primary w-full sm:w-auto" disabled={savingProfile}>
          {savingProfile ? 'Saving…' : 'Save'}
        </button>
      </form>

      <section className="card" aria-labelledby="theme-heading">
        <h2 id="theme-heading" className="text-lg">Appearance</h2>
        <div className="mt-3 flex gap-2" role="group" aria-label="Theme">
          <button type="button" className="chip" aria-pressed={theme === 'dark'} onClick={() => onTheme('dark')}>Dark</button>
          <button type="button" className="chip" aria-pressed={theme === 'light'} onClick={() => onTheme('light')}>Light</button>
        </div>
      </section>

      <form onSubmit={onChangePassword} noValidate className="card space-y-4" aria-labelledby="pw-heading">
        <h2 id="pw-heading" className="text-lg">Password</h2>
        {pwMsg && <Alert tone={pwMsg.tone}>{pwMsg.text}</Alert>}
        <PasswordField
          id="newPassword" label="New password" autoComplete="new-password" hint="At least 8 characters."
          value={password} onChange={(e) => setPassword(e.target.value)} error={pwErrors.password}
        />
        <PasswordField
          id="confirmPassword" label="Confirm new password" autoComplete="new-password"
          value={confirm} onChange={(e) => setConfirm(e.target.value)} error={pwErrors.confirm}
        />
        <button type="submit" className="btn-secondary w-full sm:w-auto" disabled={savingPw}>
          {savingPw ? 'Saving…' : 'Change password'}
        </button>
      </form>

      <section className="card" aria-labelledby="data-heading">
        <h2 id="data-heading" className="text-lg">Your data</h2>
        <p className="mt-1 text-sm text-ink-soft">Download all your invoices as a spreadsheet-ready CSV file.</p>
        {exportMsg && <div className="mt-3"><Alert tone={exportMsg.tone}>{exportMsg.text}</Alert></div>}
        <button type="button" className="btn-secondary mt-4 w-full sm:w-auto" onClick={onExport} disabled={exporting}>
          {exporting ? 'Preparing…' : 'Export invoices (CSV)'}
        </button>
      </section>

      <section className="card" aria-labelledby="account-heading">
        <h2 id="account-heading" className="text-lg">Account</h2>
        <p className="mt-1 text-ink-soft">Signed in as</p>
        <p className="break-all font-medium">{user?.email}</p>
        <button type="button" className="btn-secondary mt-4 w-full sm:w-auto" onClick={onSignOut} disabled={leaving}>
          {leaving ? 'Logging out…' : 'Log out'}
        </button>
      </section>

      <section className="card space-y-3" aria-labelledby="legal-heading">
        <h2 id="legal-heading" className="text-lg">About and legal</h2>
        <BusinessDetails />
        <LegalLinks className="!justify-start" />
      </section>

      <section className="card border-overdue/40" aria-labelledby="danger-heading">
        <h2 id="danger-heading" className="text-lg text-overdue">Delete account</h2>
        <p className="mt-1 text-sm text-ink-soft">
          Permanently deletes your login and all your clients, invoices and payment records. This cannot be undone.
        </p>
        <button
          type="button" className="btn-danger mt-4 w-full sm:w-auto"
          onClick={() => { setConfirmText(''); setDelError(null); setExportMsg(null); setDelOpen(true); }}
        >
          Delete my account…
        </button>
      </section>

      <Sheet open={delOpen} onClose={() => { if (!delBusy) setDelOpen(false); }} title="Delete your account?">
        <p className="text-ink-soft">
          Everything will be deleted straight away: your login, clients, invoices and payment history. We cannot get it back for you.
        </p>
        <button type="button" className="btn-secondary mt-4 w-full" onClick={onExport} disabled={exporting || delBusy}>
          {exporting ? 'Preparing…' : 'Download my invoices first (CSV)'}
        </button>
        {exportMsg && <div className="mt-3"><Alert tone={exportMsg.tone}>{exportMsg.text}</Alert></div>}
        <div className="mt-4">
          <FormField
            id="confirmDelete" label="Type DELETE to confirm" autoComplete="off" autoCapitalize="characters"
            value={confirmText} onChange={(e) => setConfirmText(e.target.value)}
          />
        </div>
        {delError && <div className="mt-3"><Alert tone="error">{delError}</Alert></div>}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button type="button" className="btn-secondary" onClick={() => setDelOpen(false)} disabled={delBusy}>Cancel</button>
          <button
            type="button" className="btn-danger" onClick={onDeleteAccount}
            disabled={delBusy || confirmText.trim() !== 'DELETE'}
          >
            {delBusy ? 'Deleting…' : 'Delete everything'}
          </button>
        </div>
      </Sheet>

      <p className="pb-2 text-center text-xs text-ink-mute">ChaseLight v1.1</p>
    </div>
  );
}
