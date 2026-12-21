import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Alert from '../components/Alert';
import BusinessDetails from '../components/BusinessDetails';
import ConfirmDialog from '../components/ConfirmDialog';
import FormField, { PasswordField } from '../components/FormField';
import LegalLinks from '../components/LegalLinks';
import Sheet from '../components/Sheet';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { deleteAccount, fetchInvoices } from '../lib/api';
import { friendlyAuthError } from '../lib/authErrors';
import { downloadInvoicesCsv } from '../lib/csv';
import { todayISO } from '../lib/format';
import { disconnectGmail, getGmailConnection, startGmailConnect, type GmailConnection } from '../lib/gmail';
import { supabase } from '../lib/supabase';
import { getTheme, setTheme, type Theme } from '../lib/theme';
import { useBusiness } from '../lib/useBusiness';
import { CURRENCIES, validateEmail, validatePassword, validatePasswordMatch } from '../lib/validation';

const SECTIONS = [
  ['profile', 'Profile'], ['business', 'Business'], ['preferences', 'Preferences'],
  ['integrations', 'Integrations'], ['security', 'Security'], ['data', 'Data'], ['account', 'Account'],
] as const;

function Section({ id, title, intro, children }: { id: string; title: string; intro?: string; children: ReactNode }) {
  return (
    <section id={id} className="card scroll-mt-24" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`} className="text-lg">{title}</h2>
      {intro && <p className="mt-1 text-sm text-ink-soft">{intro}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function StatusPill({ kind }: { kind: 'available' | 'connected' | 'early' | 'planned' | 'off' }) {
  const map = {
    available: ['Available', 'bg-paid-tint text-paid'],
    connected: ['Connected', 'bg-paid-tint text-paid'],
    early: ['Early access', 'bg-signal-tint text-accent'],
    planned: ['Planned', 'bg-raised text-ink-soft'],
    off: ['Not connected', 'bg-raised text-ink-soft'],
  } as const;
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${map[kind][1]}`}>{map[kind][0]}</span>;
}

export default function Settings() {
  const { user, signOut } = useAuth();
  const business = useBusiness();
  const toast = useToast();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const today = useMemo(() => todayISO(), []);
  const provider = String(user?.app_metadata?.provider ?? 'email');

  // ---- business + preferences
  const [bName, setBName] = useState(business.name);
  const [bAddress, setBAddress] = useState(business.address ?? '');
  const [bEmail, setBEmail] = useState(String(user?.user_metadata?.business_email ?? ''));
  const [bPhone, setBPhone] = useState(business.phone ?? '');
  const [bErrors, setBErrors] = useState<{ name?: string; address?: string; email?: string; phone?: string }>({});
  const [savingBiz, setSavingBiz] = useState(false);

  const [currency, setCurrency] = useState(business.defaultCurrency);
  const [cc, setCc] = useState(business.defaultCountryCode);
  const [ccErr, setCcErr] = useState<string | null>(null);
  const [theme, setThemeState] = useState<Theme>(getTheme());
  const [savingPrefs, setSavingPrefs] = useState(false);

  // ---- gmail
  const [gmail, setGmail] = useState<GmailConnection | null | undefined>(undefined);
  const [gmailMsg, setGmailMsg] = useState<string | null>(null);
  const [gmailBusy, setGmailBusy] = useState(false);
  const [discOpen, setDiscOpen] = useState(false);

  // ---- security / data / account
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [pwErrors, setPwErrors] = useState<{ password?: string | null; confirm?: string | null }>({});
  const [pwMsg, setPwMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [savingPw, setSavingPw] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [delBusy, setDelBusy] = useState(false);
  const [delError, setDelError] = useState<string | null>(null);

  useEffect(() => {
    getGmailConnection().then(setGmail).catch(() => setGmail(null));
  }, []);

  useEffect(() => {
    if (hash) window.setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }, [hash]);

  async function saveMetadata(data: Record<string, string>) {
    const { error } = await supabase.auth.updateUser({ data });
    return error ? friendlyAuthError(error) : null;
  }

  async function onSaveBusiness(e: FormEvent) {
    e.preventDefault();
    const errs = {
      name: bName.trim().length > 80 ? 'Use 80 characters or fewer.' : undefined,
      address: bAddress.length > 200 ? 'Use 200 characters or fewer.' : undefined,
      email: bEmail.trim() ? validateEmail(bEmail) ?? undefined : undefined,
      phone: bPhone.length > 30 || /[^\d\s\-().+]/.test(bPhone) ? 'Use digits, spaces and + only (30 characters at most).' : undefined,
    };
    setBErrors(errs);
    if (errs.name || errs.address || errs.email || errs.phone) return;
    setSavingBiz(true);
    const err = await saveMetadata({
      business_name: bName.trim(), business_address: bAddress.trim(), business_email: bEmail.trim(), business_phone: bPhone.trim(),
    });
    setSavingBiz(false);
    toast.show(err ?? 'Business details saved.', err ? 'error' : 'success');
  }

  async function onSavePrefs(e: FormEvent) {
    e.preventDefault();
    const digits = cc.replace(/\D/g, '');
    if (cc.trim() && (!/^\+?\d{1,4}$/.test(cc.trim()) || digits.length === 0)) {
      setCcErr('Enter a country code such as +91.');
      return;
    }
    setCcErr(null);
    setSavingPrefs(true);
    const err = await saveMetadata({ default_currency: currency, default_country_code: cc.trim() ? `+${digits}` : '' });
    setSavingPrefs(false);
    toast.show(err ?? 'Preferences saved.', err ? 'error' : 'success');
  }

  function onTheme(next: Theme) {
    setTheme(next);
    setThemeState(next);
  }

  async function onConnectGmail() {
    setGmailBusy(true);
    setGmailMsg(null);
    try {
      await startGmailConnect(); // leaves for Google
    } catch (e) {
      setGmailMsg(e instanceof Error ? e.message : 'Something went wrong.');
      setGmailBusy(false);
    }
  }

  async function onDisconnectGmail() {
    setGmailBusy(true);
    try {
      await disconnectGmail();
      setGmail(null);
      toast.show('Gmail disconnected.');
    } catch (e) {
      toast.show(e instanceof Error ? e.message : 'Could not disconnect.', 'error');
    }
    setDiscOpen(false);
    setGmailBusy(false);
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
    toast.show('Password updated.');
  }

  async function onExport() {
    setExporting(true);
    try {
      const list = await fetchInvoices();
      if (list.length === 0) toast.show('There are no invoices to export yet.', 'info');
      else {
        downloadInvoicesCsv(list, today);
        toast.show('CSV saved to your Downloads.');
      }
    } catch (e) {
      toast.show(e instanceof Error ? e.message : 'Something went wrong.', 'error');
    }
    setExporting(false);
  }

  async function onSignOut() {
    setLeaving(true);
    await signOut();
    navigate('/login', { replace: true });
  }

  async function onDeleteAccount() {
    setDelBusy(true);
    setDelError(null);
    try {
      if (gmail) await disconnectGmail().catch(() => undefined); // revoke ChaseLight's access at Google first
      await deleteAccount();
    } catch (e) {
      setDelBusy(false);
      setDelError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
      return;
    }
    await supabase.auth.signOut({ scope: 'local' });
    navigate('/login', { replace: true, state: { notice: 'deleted' } });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-2xl md:text-3xl">Settings</h1>
        <p className="text-ink-soft">Your profile, business, integrations and account.</p>
      </div>
      <nav aria-label="Settings sections" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
        {SECTIONS.map(([id, label]) => (
          <a key={id} href={`#${id}`} className="chip shrink-0 no-underline">{label}</a>
        ))}
      </nav>

      <Section id="profile" title="Profile">
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          <dt className="text-ink-mute">Email</dt><dd className="break-all text-right font-medium">{user?.email}</dd>
          <dt className="text-ink-mute">Sign-in method</dt><dd className="text-right font-medium">{provider === 'google' ? 'Google' : 'Email and password'}</dd>
        </dl>
      </Section>

      <form onSubmit={onSaveBusiness} noValidate>
        <Section id="business" title="Business" intro="Shown on your invoice PDFs and used to sign your messages.">
          <div className="space-y-4">
            <FormField id="bName" label="Business or your name" maxLength={80} autoComplete="organization" value={bName} onChange={(e) => setBName(e.target.value)} error={bErrors.name} />
            <div>
              <label htmlFor="bAddress" className="field-label">Address (optional)</label>
              <textarea id="bAddress" className="field-input min-h-[80px] py-3" maxLength={200} value={bAddress} onChange={(e) => setBAddress(e.target.value)} aria-invalid={bErrors.address ? true : undefined} />
              {bErrors.address && <p className="field-error">{bErrors.address}</p>}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="bEmail" label="Business email (optional)" type="email" inputMode="email" value={bEmail} onChange={(e) => setBEmail(e.target.value)} error={bErrors.email} />
              <FormField id="bPhone" label="Business phone (optional)" type="tel" inputMode="tel" value={bPhone} onChange={(e) => setBPhone(e.target.value)} error={bErrors.phone} />
            </div>
            <button type="submit" className="btn-primary w-full sm:w-auto" disabled={savingBiz}>{savingBiz ? 'Saving…' : 'Save business details'}</button>
          </div>
        </Section>
      </form>

      <form onSubmit={onSavePrefs} noValidate>
        <Section id="preferences" title="Preferences">
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="defaultCurrency" className="field-label">Default currency</label>
                <select id="defaultCurrency" className="field-input" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                  {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <FormField
                id="defaultCc" label="Default country code" placeholder="+91" inputMode="tel" maxLength={5}
                hint="Used when a phone number is typed without one."
                value={cc} onChange={(e) => setCc(e.target.value)} error={ccErr}
              />
            </div>
            <div>
              <p className="field-label">Appearance</p>
              <div className="flex gap-2" role="group" aria-label="Theme">
                <button type="button" className="chip" aria-pressed={theme === 'dark'} onClick={() => onTheme('dark')}>Dark</button>
                <button type="button" className="chip" aria-pressed={theme === 'light'} onClick={() => onTheme('light')}>Light</button>
              </div>
            </div>
            <button type="submit" className="btn-primary w-full sm:w-auto" disabled={savingPrefs}>{savingPrefs ? 'Saving…' : 'Save preferences'}</button>
          </div>
        </Section>
      </form>

      <Section id="integrations" title="Integrations" intro="Connect the tools you already use. ChaseLight only sends something after you press send.">
        <ul className="divide-y divide-line">
          <li className="py-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">Gmail</p>
                <p className="text-sm text-ink-soft">Send invoices and reminders from your own Gmail, with the invoice PDF attached.</p>
              </div>
              {gmail === undefined ? <StatusPill kind="off" /> : gmail ? <StatusPill kind="connected" /> : <StatusPill kind="early" />}
            </div>
            {gmail && (
              <p className="mt-2 text-sm">Connected as <strong className="break-all">{gmail.email}</strong> since {new Date(gmail.connected_at).toLocaleDateString()}.</p>
            )}
            {gmailMsg && <div className="mt-3"><Alert tone="error">{gmailMsg}</Alert></div>}
            <div className="mt-3 flex flex-wrap gap-2">
              {gmail ? (
                <button type="button" className="btn-secondary btn-small" onClick={() => setDiscOpen(true)} disabled={gmailBusy}>Disconnect Gmail</button>
              ) : (
                <button type="button" className="btn-primary btn-small" onClick={onConnectGmail} disabled={gmailBusy || gmail === undefined}>
                  {gmailBusy ? 'Opening Google…' : 'Connect Gmail'}
                </button>
              )}
            </div>
            <p className="mt-2 text-xs text-ink-mute">
              ChaseLight asks for send-only permission. It cannot read your inbox. You may see a Google notice that the app is not yet verified while Google's review is pending.
            </p>
          </li>
          <li className="py-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">WhatsApp</p>
                <p className="text-sm text-ink-soft">Opens WhatsApp with your client and message ready. You press Send. No account to connect.</p>
              </div>
              <StatusPill kind="available" />
            </div>
          </li>
          <li className="py-4">
            <div className="flex items-start justify-between gap-3">
              <div><p className="font-semibold">Microsoft Outlook</p><p className="text-sm text-ink-soft">Send invoices and reminders through Microsoft accounts.</p></div>
              <StatusPill kind="planned" />
            </div>
          </li>
          <li className="py-4">
            <div className="flex items-start justify-between gap-3">
              <div><p className="font-semibold">Google Calendar</p><p className="text-sm text-ink-soft">Add payment due dates and follow-ups to your calendar.</p></div>
              <StatusPill kind="planned" />
            </div>
          </li>
        </ul>
      </Section>

      <form onSubmit={onChangePassword} noValidate>
        <Section id="security" title="Security" intro={provider === 'google' ? 'You sign in with Google. You can also set a password to use email login.' : undefined}>
          <div className="space-y-4">
            {pwMsg && <Alert tone={pwMsg.tone}>{pwMsg.text}</Alert>}
            <PasswordField id="newPassword" label="New password" autoComplete="new-password" hint="At least 8 characters." value={password} onChange={(e) => setPassword(e.target.value)} error={pwErrors.password} />
            <PasswordField id="confirmPassword" label="Confirm new password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={pwErrors.confirm} />
            <button type="submit" className="btn-secondary w-full sm:w-auto" disabled={savingPw}>{savingPw ? 'Saving…' : 'Change password'}</button>
          </div>
        </Section>
      </form>

      <Section id="data" title="Data" intro="Your invoices are yours. Download them whenever you like.">
        <button type="button" className="btn-secondary w-full sm:w-auto" onClick={onExport} disabled={exporting}>{exporting ? 'Preparing…' : 'Export invoices (CSV)'}</button>
      </Section>

      <Section id="account" title="Account">
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn-secondary" onClick={onSignOut} disabled={leaving}>{leaving ? 'Logging out…' : 'Log out'}</button>
          <button type="button" className="btn-danger" onClick={() => { setConfirmText(''); setDelError(null); setDelOpen(true); }}>Delete my account…</button>
        </div>
        <p className="mt-3 text-sm text-ink-mute">Deleting your account permanently removes your login and every client, invoice, payment and follow-up record.</p>
        <div className="mt-5 space-y-3 border-t border-line pt-4">
          <BusinessDetails />
          <LegalLinks className="!justify-start" />
        </div>
      </Section>

      <p className="pb-2 text-center text-xs text-ink-mute">ChaseLight v2.0</p>

      <ConfirmDialog
        open={discOpen} title="Disconnect Gmail?" confirmLabel="Disconnect"
        message="ChaseLight will stop being able to send email for you and Google will be told to revoke its access. You can connect again any time."
        busy={gmailBusy} onConfirm={onDisconnectGmail} onCancel={() => setDiscOpen(false)}
      />

      <Sheet open={delOpen} onClose={() => { if (!delBusy) setDelOpen(false); }} title="Delete your account?">
        <p className="text-ink-soft">Everything will be deleted straight away: your login, clients, invoices, payments and follow-up history. We cannot get it back for you.</p>
        <button type="button" className="btn-secondary mt-4 w-full" onClick={onExport} disabled={exporting || delBusy}>{exporting ? 'Preparing…' : 'Download my invoices first (CSV)'}</button>
        <div className="mt-4">
          <FormField id="confirmDelete" label="Type DELETE to confirm" autoComplete="off" autoCapitalize="characters" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
        </div>
        {delError && <div className="mt-3"><Alert tone="error">{delError}</Alert></div>}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button type="button" className="btn-secondary" onClick={() => setDelOpen(false)} disabled={delBusy}>Cancel</button>
          <button type="button" className="btn-danger" onClick={onDeleteAccount} disabled={delBusy || confirmText.trim() !== 'DELETE'}>{delBusy ? 'Deleting…' : 'Delete everything'}</button>
        </div>
      </Sheet>
    </div>
  );
}
