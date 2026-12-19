# ChaseLight

**Know who owes you money, what is overdue, and who to follow up with today.**

ChaseLight is a small web app for freelancers, agencies and solo service businesses. It tracks unpaid invoices and helps you follow up with clients, without accounting software.

Live app: https://chaselight.netlify.app

## What it does

- **Accounts**: email and password, Google sign-in, email confirmation, password reset, and self-service account deletion. Every user only ever sees their own data.
- **Dashboard**: total unpaid, overdue amount, number of overdue invoices, paid this month, a "follow up today" list, upcoming payments, and an aging chart (current, 1-7, 8-14, 15-30, 30+ days).
- **Invoices**: add, edit, delete. Client name and email, invoice number, amount, currency, invoice and due dates, payment link, notes.
- **Payments**: record full or part payments, see the payment history, remove a payment. Paid / part paid / unpaid is calculated automatically.
- **Reminders**: friendly, firm and final templates that fill in the client name, amount, invoice number and days overdue. You review and edit the text, then copy it, open it in your email app or share it on WhatsApp. ChaseLight never sends anything for you.
- **Search, filter, sort**: search by client or invoice number, filter paid / unpaid / overdue, sort by due date or amount, jump from an aging row to its invoices.
- **Settings**: business name for reminder signatures, default currency, dark or light theme, password change, CSV export, delete account.
- **Legal pages**: Privacy Policy, Terms and Cookie Policy, an honest storage notice, and a sign-up consent box (18+).

Amounts in different currencies are never added together. If you invoice in more than one currency, the dashboard shows one currency at a time.

## Tech

React + TypeScript + Vite, Tailwind CSS, Supabase (Postgres, Auth, Row Level Security), hosted on Netlify (Vercel also works). Everything runs on free tiers. No paid APIs and no AI services.

## Setup

**Updating to 1.1? Follow `docs/FINAL-SETUP.md`.** First-time setup: `docs/SETUP-ANDROID.md` (written for an Android phone, no laptop needed). In short:

1. Create a Supabase project and run `supabase/schema.sql` in the SQL Editor.
2. Put the code in a GitHub repository.
3. Connect the repository to Netlify and add two environment variables.
4. Tell Supabase your site address (Authentication > URL Configuration).
5. Optional: switch on Google sign-in with `docs/GOOGLE-LOGIN.md`.

### Environment variables

| Name | Value |
|------|-------|
| `VITE_SUPABASE_URL` | Your Supabase Project URL |
| `VITE_SUPABASE_ANON_KEY` | The anon / publishable key |
| `VITE_CONTACT_EMAIL` | Your email for privacy and support requests (shown on the legal pages) |
| `VITE_LEGAL_NAME` | Your name or business name (shown as the operator) |

Copy `.env.example` to `.env.local` for local use. **Never** put a `service_role` or secret key in these. The app refuses to start if it detects one.

## Commands

```
npm install        install packages
npm run dev        run locally
npm run typecheck  check TypeScript
npm test           run the automated tests
npm run build      build for production (output in dist/)
```

## Project structure

```
supabase/schema.sql      tables, rules, Row Level Security (new projects)
supabase/migrations/     updates for existing projects (run 002 for version 1.1)
supabase/tests/          two-user database isolation test
src/lib/                 logic: aging, filters, reminders, validation, API calls
src/components/          reusable pieces (forms, cards, sheets, chart)
src/pages/               one file per screen (src/pages/legal for the policies)
src/config/business.ts   operator name, address and contact details
src/context/             login state
docs/                    setup, Google login, testing, troubleshooting, security review
netlify.toml             Netlify build and routing settings
```

## Documentation

- `docs/SETUP-ANDROID.md`: step by step setup and updating
- `docs/GOOGLE-LOGIN.md`: switch on Google sign-in
- `docs/TESTING.md`: test cases and how to run them
- `docs/TROUBLESHOOTING.md`: fixes for common problems
- `docs/FINAL-SETUP.md`: ordered setup and launch checklist for version 1.1
- `docs/SECURITY-AUDIT.md`: full security audit, findings and remaining risks
- `docs/COMPLIANCE-CHECKLIST.md`: privacy, terms, cookies, accessibility checklist

## Known limits of V1

- Lists load up to 1,000 invoices (Supabase's default page size).
- Reminders are copied or opened in your own apps. There is no automatic sending.
- Supabase's built-in email sender only reaches your own team and allows about 2 emails an hour. For real users, connect custom SMTP in Supabase (Authentication > SMTP Settings).
- No CAPTCHA yet. Supabase's own rate limits apply.
- The Privacy Policy and Terms are plain-language drafts. Have a local lawyer review them.
