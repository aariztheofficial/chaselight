# ChaseLight 2.0: final setup, in order

For an existing site (chaselight.netlify.app) that already runs 1.1. Use Chrome with **Desktop site** on. Tick each step.

## 1. Put the new code on GitHub
1. Download `chaselight-v2.0.zip` from the chat.
2. github.com > your repo > **Code** > **Codespaces** > open your Codespace.
3. Upload the zip (press and hold the repository name in the file list > **Upload...**).
4. In the terminal, one line at a time (use the zip's exact name):
   ```
   unzip -q chaselight-v2.0.zip
   cp -r chaselight/. .
   rm -rf chaselight chaselight-v2.0.zip
   npm install
   npm run typecheck
   npm test
   npm run audit
   npm run build
   ```
   - `npm install` adds one new package (the Manrope font). Version 2.0 is the first to need it.
   - Stop and send me the text if `typecheck`, `test` or `build` prints an error.
5. Save everything, including the lock file:
   ```
   git add -A
   git commit -m "ChaseLight 2.0"
   git push
   ```

## 2. Update the database (Supabase)
SQL Editor > New query, run these **in order**. Skip any you already ran.
1. `supabase/migrations/002_security_hardening.sql` (only if you have not run it)
2. `supabase/migrations/003_v2_features.sql` (**new**: client phone, invoice description, follow-up history, Gmail connection)
3. `supabase/tests/rls-isolation-test.sql`. The result must say `ALL ISOLATION TESTS PASSED`. If you see `TEST FAILED: ...`, send me that line and do not launch.

(Only brand-new projects use `schema.sql`. Never run it on an existing project.)

## 3. Supabase settings
- Authentication > URL Configuration: Site URL `https://chaselight.netlify.app`, Redirect URL `https://chaselight.netlify.app/**`.
- Authentication > Sign In / Providers > Email: minimum password length 8 or more.
- Authentication > SMTP Settings: custom SMTP connected (so sign-up emails reach real users).

## 4. Netlify
- Environment variables already there: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
- `VITE_CONTACT_EMAIL` and `VITE_LEGAL_NAME` are optional now (the site already shows `miuinote3defult@gmail.com` and "Aariz Anwar Khan").
- For the Gmail feature, add the three server settings from `docs/GMAIL-SETUP.md` (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `TOKEN_ENCRYPTION_KEY`).
- **Deploys > Trigger deploy > Clear cache and deploy site.**

Without the Gmail settings the rest of ChaseLight works normally. The Gmail button just reports that it is not set up yet.

## 5. Google login (optional, if not done yet)
Follow `docs/GOOGLE-LOGIN.md`. After signing in with Google, users now land on `/dashboard`.

## 6. Check the live site
1. https://chaselight.netlify.app shows the new landing page. Tap **Get Started** and **Login** both work.
2. Sign in: you land on the dashboard. Add an invoice with a client phone number (for example `+91 98765 43210`).
3. Open the invoice: **Download PDF**, **Send reminder > Send via WhatsApp** (WhatsApp should open with the chat and message ready), **Send invoice**.
4. Settings > Integrations: Gmail says "Not connected" until you complete `docs/GMAIL-SETUP.md`. Outlook and Google Calendar say "Planned".
5. securityheaders.com scan of your site: grade A or better.
6. Work through `docs/TESTING.md` (sections marked "2.0").

## 7. Before you invite real users
- [ ] Isolation test passed (2.3)
- [ ] Two-account test in the app passed (TESTING.md, X1 and X2)
- [ ] Custom SMTP connected and a sign-up email arrived at an address that is not yours
- [ ] `npm run audit` shows no high or critical items
- [ ] Gmail tested end to end with your own account (or consciously left off for launch)
- [ ] Test accounts deleted (Settings > Delete account)
- [ ] Only your real site is in Supabase Redirect URLs, and only your real redirect URI is in Google Cloud
- [ ] Nobody has the Google client secret, `TOKEN_ENCRYPTION_KEY`, Gmail app password or database password except Netlify, Supabase and you
- [ ] A local lawyer has read the Privacy Policy and Terms
