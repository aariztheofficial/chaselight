# Troubleshooting

## The app shows "Connect your database"
The two environment variables are missing. In Netlify: **Site configuration > Environment variables**. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then **Deploys > Trigger deploy**. Variables only apply to builds made after they were added.

## "A Supabase secret key was found in the frontend settings"
You pasted the wrong key. Use the **anon / publishable** key (starts with `sb_publishable_` or `eyJ…`). Never use `service_role` or `sb_secret_`. If a secret key was ever pasted anywhere public, rotate it in Supabase (Project Settings > API).

## Email links open "localhost" and fail
Supabase > **Authentication > URL Configuration**. Set **Site URL** to `https://chaselight.netlify.app` and add `https://chaselight.netlify.app/**` under **Redirect URLs**. Request a new email afterwards. Old emails keep the old address.

## "Too many attempts" or the email never arrives
Supabase's built-in sender allows only a few emails per hour. Wait an hour, check spam, or connect a free SMTP provider (Authentication > SMTP Settings).

## "Email not confirmed"
Open the confirmation email and tap its link first. You can also resend by registering again.

## Page not found after refreshing on Netlify
`netlify.toml` must be in the repository root and contain the `/*` redirect. Check it is on GitHub, then redeploy.

## Netlify build fails
Open the failed deploy and read the red lines at the bottom.
- "Secrets scanning found secrets": make sure `netlify.toml` contains the `SECRETS_SCAN_OMIT_KEYS` line.
- A TypeScript error: copy it to me with the file name.
- "Cannot find module": the zip was not fully unpacked. Repeat the unzip and push steps.

## "The database tables are missing"
Run `supabase/schema.sql` in the Supabase SQL Editor. Run it only once on a project. If it complains something already exists, the tables are already there.

## Saving an invoice says "You already have an invoice with this number"
Invoice numbers must be unique per account. Change the number.

## "Your session has expired"
Log out and log in again.

## Google button says "not switched on yet"
Follow `docs/GOOGLE-LOGIN.md`. Check the redirect URI is exactly `https://omegfjdthlrejviblkqi.supabase.co/auth/v1/callback`, and that the Google app is published.

## Google says "Error 400: redirect_uri_mismatch"
The redirect URI in Google Cloud does not exactly match the one above. Fix it there (there must be no space or trailing slash).

## Google says "access blocked" or "app not verified"
The Google app is still in "Testing". Go to Google Cloud > Audience > **Publish app**.

## The copy button says "Copy failed"
Select the message text in the box and use Android's Copy option.

## The CSV file did not download
Check Chrome's Downloads (three-dot menu > Downloads). Chrome may ask you to allow downloads from the site.

## Codespace problems
- Upload option missing: press and hold the repository name in the file list, or use the **...** menu at the top of the Explorer.
- `git push` rejected: run `git pull --rebase` then `git push`.
- Codespace hours used up: stop old Codespaces at github.com/codespaces. Free hours reset monthly.

## Still stuck
Copy the exact red error text or send a screenshot, and say which step you were on.

---

# Added in version 1.1

## Blank page, or the page looks unstyled, after the 1.1 update
The new security policy (CSP) may be blocking something. First do **Deploys > Trigger deploy > Clear cache and deploy site**, then refresh. If it is still broken, tell me what you see. To check whether the policy is the cause, you can temporarily rename the header line `Content-Security-Policy` to `Content-Security-Policy-Report-Only` in `netlify.toml` and redeploy. The page should then load. Put the name back afterwards. Do not leave it that way.

## Delete account says "not set up on the database yet"
Run `supabase/migrations/002_security_hardening.sql` in the Supabase SQL Editor (step 2 of `docs/FINAL-SETUP.md`).

## The legal pages show no email address
Add `VITE_CONTACT_EMAIL` (and `VITE_LEGAL_NAME`) in Netlify > Environment variables, then **Clear cache and deploy site**.

## The isolation test fails or errors
- `TEST FAILED: ...` means a security rule did not hold. Do not launch. Send me the exact line.
- An error about `auth.users` columns means Supabase changed its user table. Send me the message and I will adjust the script.
- Run only `supabase/tests/rls-isolation-test.sql` once per attempt. It rolls everything back, so it is safe to repeat.

## "npm run audit" reports problems
Send me the summary lines (the ones that say how many are low, moderate, high or critical). Do not run `npm audit fix --force`, it can break the app.

## Account deleted but the person can still see the site
Their browser may show the page for a moment. They are signed out on the next action. Data is already gone.


---

# Added in version 2.0

## The home page shows the landing page, but I want my dashboard
Log in. The dashboard is now at `/dashboard`. Bookmarks to `/` show the landing page.

## The font looks different / `npm install` fails on "@fontsource-variable/manrope"
Run `npm install` again with a working internet connection. The font is installed as a package and served from your own site (no Google Fonts).

## A page is blank after the 2.0 update
Netlify > Deploys > Trigger deploy > Clear cache and deploy site. If it persists, send me the page address and what you see.

## WhatsApp opens but not on the client's chat
The client's phone number is missing or has no country code. Edit the invoice (or Clients page) and use international format such as `+91 98765 43210`.

## The PDF button does nothing or the file is blank
Use Chrome. If your phone is very low on memory, close other apps and try again. Send me the exact message you see.

## Everything about Gmail
See the table at the end of `docs/GMAIL-SETUP.md`.
