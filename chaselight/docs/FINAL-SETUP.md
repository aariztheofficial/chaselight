# ChaseLight 1.1: final setup, in order

Do these on your Android phone, in Chrome with **Desktop site** switched on. Tick each step off. Your existing project, database and site stay as they are: this is an update.

## 1. Put the new code on GitHub
1. Download `chaselight-v1.1.zip` from the chat.
2. github.com > your repo > **Code** > **Codespaces** > open your Codespace (or create one).
3. Upload the zip (press and hold the repository name in the file list > **Upload...**).
4. In the terminal, one line at a time (use the zip's exact name):
   ```
   unzip -q chaselight-v1.1.zip
   cp -r chaselight/. .
   rm -rf chaselight chaselight-v1.1.zip
   npm install
   npm run typecheck
   npm test
   npm run audit
   npm run build
   ```
   - `npm test` should say all tests passed.
   - `npm run audit` checks your packages for known problems. If it lists "high" or "critical" items, send me the text.
   - If `typecheck` or `build` shows an error, send me the text before going further.
5. Then save everything, including the package lock file:
   ```
   git add -A
   git commit -m "ChaseLight 1.1"
   git push
   ```
6. Stop the Codespace (github.com/codespaces).

## 2. Update the database (Supabase)
1. Supabase > **SQL Editor** > **New query**.
2. Open `supabase/migrations/002_security_hardening.sql` from the zip (or the file card in the chat), copy all, paste, **Run**. Expect "Success".
   **Do not run `schema.sql` again.** It is only for brand-new projects.
3. Run the isolation test: new query, paste all of `supabase/tests/rls-isolation-test.sql`, **Run**.
   - Good: the result says `ALL ISOLATION TESTS PASSED`.
   - Bad: a red error says `TEST FAILED: ...`. Send me that line. Do not launch until it passes.
   - The test uses fake users inside a transaction that rolls back. Your real data is not touched.

## 3. Supabase settings (no code)
1. **Authentication > Sign In / Providers > Email**: set **Minimum password length** to 8 or more. Keep **Confirm email** on.
2. **Authentication > URL Configuration**: Site URL `https://chaselight.netlify.app`. Redirect URLs: only `https://chaselight.netlify.app/**`. Delete any `localhost` entries you added for testing.
3. **Authentication > SMTP Settings**: connect custom SMTP so real users get emails (Gmail steps in the chat; Supabase's built-in sender only reaches your own team).
4. **Authentication > Rate Limits**: raise emails per hour once SMTP is connected.
5. Optional: **Authentication > Sign In / Providers > Google** (`docs/GOOGLE-LOGIN.md`).

## 4. Netlify settings
1. **Site configuration > Environment variables**. Make sure these exist:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_CONTACT_EMAIL` = the email where users can send privacy and support requests
   - `VITE_LEGAL_NAME` = your name or business name (appears as "Operated by ...")
2. **Deploys > Trigger deploy > Clear cache and deploy site**. Wait for **Published**.

## 5. Check the live site
1. Open https://chaselight.netlify.app. You should see the login page and a notice at the bottom about browser storage. Tap **OK, got it**.
2. Tap **Privacy Policy**, **Terms** and **Cookies**: each opens. Your address (Sopore, Jammu and Kashmir) and your email should show.
3. If the page is blank or looks unstyled, the security policy is blocking something: see `docs/TROUBLESHOOTING.md` ("Blank page after the 1.1 update").
4. Check the security headers: open `securityheaders.com`, enter `https://chaselight.netlify.app`, run the scan. You should see an A or A+ grade.
5. Work through `docs/TESTING.md`, especially **Privacy**, **Account deletion** and **Legal**.

## 6. Before you invite real users
- [ ] Isolation test passed (step 2.3)
- [ ] Two-account test in the app passed (`docs/TESTING.md`, X1 to X2)
- [ ] Minimum password length is 8+ (3.1)
- [ ] Custom SMTP connected, and a sign-up email arrived at an address that is not yours (3.3)
- [ ] `VITE_CONTACT_EMAIL` and `VITE_LEGAL_NAME` set, legal pages show them (4.1)
- [ ] `npm run audit` has no high or critical items (1.4)
- [ ] You deleted your test accounts: log in to each one > Settings > **Delete account**
- [ ] Only your real site address is in Supabase Redirect URLs (3.2)
- [ ] Nobody has the Google client secret, Gmail app password, or database password except Supabase and you
- [ ] A local lawyer has read the Privacy Policy and Terms (recommended)

## 7. Running it day to day
- Updates: upload the new zip and repeat step 1 (and run any new file in `supabase/migrations/`).
- Deleting a user for them (if they email you): Supabase > **Authentication > Users** > the three dots > **Delete user**. Their data goes with them.
- If you ever suspect a leaked key: rotate it (see the table in `docs/SECURITY-AUDIT.md`).
