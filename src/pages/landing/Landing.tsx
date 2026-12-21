import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { LogoIcon } from '../../components/BrandMark';
import Reveal from '../../components/Reveal';
import { useAuth } from '../../context/AuthContext';
import { APP_HOME } from '../../config/app';
import { BUSINESS } from '../../config/business';
import { SEO_DEFAULT, useSeo } from '../../lib/seo';
import ProductPreview from './ProductPreview';
import '../../styles/landing.css';

const I = (d: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);
const icons = {
  invoice: I(<><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5M9 13h7M9 17h5" /></>),
  payment: I(<><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 10h18M7 15h3" /></>),
  dash: I(<><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>),
  bell: I(<><path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7" /><path d="M10 20a2 2 0 0 0 4 0" /></>),
  aging: I(<><circle cx="12" cy="12" r="9" /><path d="M12 3v9l6 3" /></>),
  users: I(<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 0 1 0 7M18 14.2c2 .7 3.5 2.6 3.5 5.8" /></>),
  csv: I(<><path d="M12 3v12M7 10l5 5 5-5M4 20h16" /></>),
  globe: I(<><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>),
  mail: I(<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>),
  chat: I(<><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" /></>),
};

const FEATURES: { icon: ReactNode; title: string; text: string; tag?: 'early' | 'plan' }[] = [
  { icon: icons.invoice, title: 'Invoice management', text: 'Create, edit and organise invoices with client details, due dates and notes. Download a clean PDF of any invoice.' },
  { icon: icons.payment, title: 'Payment tracking', text: 'Record full or part payments. ChaseLight works out what is paid, part paid and still owed.' },
  { icon: icons.dash, title: 'Smart dashboard', text: 'See what is unpaid, what is overdue and what to do today, the moment you open the app.' },
  { icon: icons.bell, title: 'Payment reminders', text: 'Friendly, firm and final reminders, filled in for you. You read, edit and send them yourself.' },
  { icon: icons.aging, title: 'Aging overview', text: 'See how late your money is: current, 1 to 7, 8 to 14, 15 to 30 and over 30 days.' },
  { icon: icons.users, title: 'Client management', text: 'Keep client names, emails and phone numbers in one place and see what each client owes.' },
  { icon: icons.csv, title: 'CSV export', text: 'Download all your invoices as a spreadsheet-ready file whenever you want.' },
  { icon: icons.globe, title: 'Multiple currencies', text: 'Invoice in 27 currencies. Totals are never mixed across currencies.' },
  { icon: icons.mail, title: 'Email with Gmail', text: 'Send invoices and reminders from your own Gmail, with the PDF attached, after you review them.', tag: 'early' },
  { icon: icons.chat, title: 'WhatsApp sharing', text: 'Open WhatsApp with the client and message ready. You press Send, so you stay in control.' },
];

const FAQ: [string, string][] = [
  ['Is ChaseLight really free?', 'Yes. ChaseLight is free to use today and there is no credit card to enter. If paid plans ever arrive, the price will be shown clearly before you pay.'],
  ['Does ChaseLight send messages by itself?', 'No. Nothing is sent automatically. WhatsApp opens with your message ready and you press Send. Gmail sends only after you review the message and confirm.'],
  ['Does it collect payments from my clients?', 'No. ChaseLight tracks invoices and payments you record. It does not process payments or hold money. You can add a payment link to an invoice so clients can pay you directly.'],
  ['Is my data private?', 'Each account can only reach its own clients and invoices. Connections use HTTPS, and you can export or permanently delete everything yourself in Settings. No system is perfectly secure, so use a strong password.'],
  ['What is the Gmail connection?', 'It lets ChaseLight send an email from your own Gmail, only when you press send. It asks for send-only permission, so it cannot read your inbox. It is in early access: until Google finishes its app review you may see a notice that the app is not yet verified.'],
  ['Which currencies and countries can I use?', 'Any freelancer or small business can use it. You can invoice in 27 currencies. WhatsApp links work with international phone numbers.'],
  ['Will it work on my phone?', 'Yes. ChaseLight is designed for phones first, including Android. You can add it to your home screen from Chrome.'],
  ['Which integrations are coming?', 'Microsoft Outlook and Google Calendar are planned. They are not available yet.'],
];

export default function Landing() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  useSeo({ title: SEO_DEFAULT.title, path: '/' });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const close = () => setOpen(false);
  const primaryTo = user ? APP_HOME : '/register';

  return (
    <div className="lp">
      <div className="lp-bg" aria-hidden="true">
        <div className="lp-bg-grid" />
        <div className="lp-beam" />
      </div>

      <header className="lp-nav">
        <div className="lp-wrap lp-nav-in">
          <Link to="/" className="lp-brand" aria-label="ChaseLight home"><LogoIcon size={38} />ChaseLight</Link>
          <nav className="lp-links" aria-label="Main">
            <a href="#product">Product</a>
            <a href="#features">Features</a>
            <a href="#how">How It Works</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className="lp-actions">
            {user ? (
              <Link to={APP_HOME} className="lp-btn lp-btn-primary lp-btn-small">Open dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="lp-btn lp-btn-ghost lp-btn-small">Login</Link>
                <Link to="/register" className="lp-btn lp-btn-primary lp-btn-small">Get Started</Link>
              </>
            )}
          </div>
          <button type="button" className="lp-burger" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="lp-drawer" onClick={() => setOpen((v) => !v)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
        {open && (
          <div className="lp-drawer" id="lp-drawer">
            <a href="#product" onClick={close}>Product</a>
            <a href="#features" onClick={close}>Features</a>
            <a href="#how" onClick={close}>How It Works</a>
            <a href="#faq" onClick={close}>FAQ</a>
            {user ? (
              <Link to={APP_HOME} className="lp-btn lp-btn-primary" onClick={close}>Open dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="lp-btn lp-btn-ghost" onClick={close}>Login</Link>
                <Link to="/register" className="lp-btn lp-btn-primary" onClick={close}>Get Started</Link>
              </>
            )}
          </div>
        )}
      </header>

      <main>
        {/* ---------------- hero ---------------- */}
        <section className="lp-hero" id="top">
          <div className="lp-wrap">
            <div className="lp-stagger">
              <span className="lp-pill"><i className="lp-dot" />Invoice and payment follow-up for freelancers</span>
              <h1>Get paid.<br /><span className="lp-grad">Without the awkward <span className="lp-nb">follow-ups.</span></span></h1>
              <p className="lp-sub">Manage your invoices, track outstanding payments and send professional payment reminders from one simple workspace.</p>
              <div className="lp-cta">
                <Link to={primaryTo} className="lp-btn lp-btn-primary">Get Started — It's Free</Link>
                <a href="#features" className="lp-btn lp-btn-ghost">Explore Features</a>
              </div>
              <div className="lp-trust"><span>Free to start</span><span>No credit card</span><span>You review every message</span></div>
            </div>
            <div className="lp-preview-wrap" id="product">
              <div className="lp-preview-glow" aria-hidden="true" />
              <div className="lp-preview-float"><ProductPreview /></div>
              <p className="lp-caption">Illustration with sample data. Your dashboard shows your own invoices.</p>
            </div>
          </div>
        </section>

        {/* ---------------- problem ---------------- */}
        <section className="lp-section lp-problem">
          <div className="lp-wrap lp-center">
            <Reveal>
              <p className="lp-eyebrow">The problem</p>
              <h2 className="lp-h2">Your work is done. Why are you still chasing payments?</h2>
              <p className="lp-lead">Late payments rarely come from bad clients. They come from lost track of dates, scattered notes and messages nobody wants to write.</p>
            </Reveal>
            <div className="lp-grid c2" style={{ textAlign: 'left' }}>
              {[
                ['Forgetting payment deadlines', 'A due date passes and nobody notices for weeks.'],
                ['Losing track of unpaid invoices', 'Invoices live in chats, folders and your memory.'],
                ['Calculating balances by hand', 'Part payments make the maths slow and easy to get wrong.'],
                ['Uncomfortable follow-ups', 'You never know how firm to be, or how to start.'],
                ['Disorganised client records', 'Who paid what, and when, is hard to find later.'],
              ].map(([t, s], i) => (
                <Reveal key={t} delay={i * 60}>
                  <div className="lp-pain"><span className="lp-x" aria-hidden="true">×</span><div><b>{t}</b><span>{s}</span></div></div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- features ---------------- */}
        <section className="lp-section" id="features">
          <div className="lp-wrap">
            <Reveal className="lp-center">
              <p className="lp-eyebrow">Features</p>
              <h2 className="lp-h2">Everything you need to follow up with confidence</h2>
              <p className="lp-lead">Built for one job: knowing who owes you money and getting paid on time.</p>
            </Reveal>
            <div className="lp-grid c5">
              {FEATURES.map((f, i) => (
                <Reveal key={f.title} delay={(i % 3) * 70}>
                  <article className="lp-card" style={{ height: '100%' }}>
                    <span className="lp-ico">{f.icon}</span>
                    {f.tag === 'early' && <span className="lp-badge early">Early access</span>}
                    <h3>{f.title}</h3>
                    <p>{f.text}</p>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- how it works ---------------- */}
        <section className="lp-section" id="how">
          <div className="lp-wrap lp-center">
            <Reveal>
              <p className="lp-eyebrow">How it works</p>
              <h2 className="lp-h2">Three simple steps</h2>
            </Reveal>
            <div className="lp-grid c3 lp-steps" style={{ textAlign: 'left' }}>
              {[
                ['01', 'Create an invoice', 'Add the client, amount and due date. It takes under a minute, and you can add a payment link and notes.'],
                ['02', 'Track payments', 'Record payments as they arrive. ChaseLight keeps the balance and shows what is overdue.'],
                ['03', 'Follow up professionally', 'Pick a friendly, firm or final reminder, edit it, then send it by WhatsApp or Gmail.'],
              ].map(([n, t, s], i) => (
                <Reveal key={n} delay={i * 90}>
                  <div className="lp-step"><div className="lp-step-n">{n}</div><h3>{t}</h3><p>{s}</p></div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- showcase ---------------- */}
        <section className="lp-section">
          <div className="lp-wrap">
            <Reveal className="lp-center">
              <p className="lp-eyebrow">Inside the product</p>
              <h2 className="lp-h2">Clear, calm and made for follow-ups</h2>
            </Reveal>
            <div className="lp-show">
              <Reveal>
                <div className="lp-panel">
                  <h3>Invoice management</h3>
                  <p>Search, filter and sort every invoice.</p>
                  <div className="pv-item"><div>Alpha Media<span>INV-101 · 3 days overdue</span></div><div style={{ textAlign: 'right' }}>$800.00<br /><i className="pv-tag od">Overdue</i></div></div>
                  <div className="pv-item"><div>TechVista<span>INV-102 · due in 1 day</span></div><div style={{ textAlign: 'right' }}>$1,200.00<br /><i className="pv-tag soon">Due soon</i></div></div>
                  <div className="pv-item"><div>Orbit Labs<span>INV-090 · paid</span></div><div style={{ textAlign: 'right' }}>$900.00<br /><i className="pv-tag ok">Paid</i></div></div>
                </div>
              </Reveal>
              <Reveal delay={90}>
                <div className="lp-panel">
                  <h3>Reminder generation</h3>
                  <p>Three tones, filled in and ready to edit.</p>
                  <div className="lp-tabs"><span>Friendly</span><span className="on">Firm</span><span>Final</span></div>
                  <div className="lp-msg">Hi Alpha Media,<br />I am following up on invoice INV-101 for $800.00, which was due on 15 Dec and is now 3 days overdue. Please arrange payment by 22 Dec.<br />Regards, Sam</div>
                </div>
              </Reveal>
              <Reveal>
                <div className="lp-panel">
                  <h3>Smart dashboard</h3>
                  <p>Money collected, month by month.</p>
                  <div className="pv-bars" aria-hidden="true">
                    {[34, 52, 40, 68, 58, 86].map((h, i) => <i key={i} style={{ height: `${h}%`, animationDelay: `${0.2 + i * 0.08}s` }} />)}
                  </div>
                </div>
              </Reveal>
              <Reveal delay={90}>
                <div className="lp-panel">
                  <h3>Integrations</h3>
                  <p>Simple, and always under your control.</p>
                  <div className="lp-int"><div>WhatsApp<small>Opens a prefilled message</small></div><span className="lp-badge" style={{ float: 'none' }}>Available</span></div>
                  <div className="lp-int"><div>Gmail<small>Send with PDF after you confirm</small></div><span className="lp-badge early" style={{ float: 'none' }}>Early access</span></div>
                  <div className="lp-int"><div>Microsoft Outlook<small>Not available yet</small></div><span className="lp-badge plan" style={{ float: 'none' }}>Planned</span></div>
                  <div className="lp-int"><div>Google Calendar<small>Not available yet</small></div><span className="lp-badge plan" style={{ float: 'none' }}>Planned</span></div>
                </div>
              </Reveal>
            </div>
            <p className="lp-caption">Sample data, for illustration.</p>
          </div>
        </section>

        {/* ---------------- FAQ ---------------- */}
        <section className="lp-section" id="faq">
          <div className="lp-wrap">
            <Reveal className="lp-center">
              <p className="lp-eyebrow">FAQ</p>
              <h2 className="lp-h2">Honest answers to common questions</h2>
            </Reveal>
            <div className="lp-faq">
              {FAQ.map(([q, a]) => (
                <details key={q}><summary>{q}</summary><p>{a}</p></details>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- final CTA ---------------- */}
        <div className="lp-wrap">
          <Reveal>
            <div className="lp-final">
              <h2>Stop chasing payments manually.</h2>
              <p>Set up in a minute. Free to start. You stay in control of every message.</p>
              <Link to={primaryTo} className="lp-btn lp-btn-primary">{user ? 'Open dashboard' : 'Get Started'}</Link>
            </div>
          </Reveal>
        </div>
      </main>

      <footer className="lp-foot">
        <div className="lp-wrap">
          <div className="lp-foot-grid">
            <div>
              <Link to="/" className="lp-brand"><LogoIcon size={36} />ChaseLight</Link>
              <p style={{ marginTop: 14, color: 'var(--lp-soft)', maxWidth: 320, lineHeight: 1.6 }}>Know who owes you money, what is overdue and who to follow up with today.</p>
            </div>
            <nav aria-label="Product"><h4>Product</h4><ul>
              <li><a href="#features">Features</a></li><li><a href="#how">How it works</a></li><li><a href="#faq">FAQ</a></li>
              <li><Link to={user ? APP_HOME : '/register'}>{user ? 'Dashboard' : 'Get started'}</Link></li>
            </ul></nav>
            <nav aria-label="Legal"><h4>Legal</h4><ul>
              <li><Link to="/privacy">Privacy Policy</Link></li><li><Link to="/terms">Terms</Link></li><li><Link to="/cookies">Cookies</Link></li>
            </ul></nav>
            <div><h4>Contact</h4>
              <address>
                Founded by {BUSINESS.founderName}<br />
                {BUSINESS.addressLines.join(', ')}<br />
                <a href={`mailto:${BUSINESS.contactEmail}`} style={{ color: '#ffa968' }}>{BUSINESS.contactEmail}</a>
              </address>
            </div>
          </div>
          <div className="lp-copy">
            <span>© {new Date().getFullYear()} ChaseLight. All rights reserved.</span>
            <span>Made in Kashmir, India</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
