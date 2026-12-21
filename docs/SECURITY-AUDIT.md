# ChaseLight security audit and hardening report (version 1.1)

Scope: the real ChaseLight code, database file and deployment files in this repository (React + Supabase + Netlify). Not a generic checklist.

## How to read this report (please read first)

I could read and run the code here, but I could **not** connect to your live Supabase project, your Netlify site or a browser. So every status below is one of:

- **Secure and verified**: confirmed by reading the code and/or by an automated test or scan I actually ran.
- **Unverified**: the code looks correct, but the result depends on the live system. A test is provided. Do not treat these as proven until you have run it.
- **Vulnerable**: a real gap. All gaps found are listed with their fix status.
- **Not applicable**: ChaseLight does not use that feature.

Nothing here claims that ChaseLight is "completely secure". It claims what was checked.

## Summary

| | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 (both fixed in code) |
| Low | 8 (5 fixed in code, 3 need an action from you) |
| Informational | 3 |

The most important property, **each freelancer's data is isolated from every other user**, is enforced by the database (Row Level Security), not by the app screens. It is **Unverified until you run `supabase/tests/rls-isolation-test.sql`** (5 minutes, instructions below). That test creates two fake users, tries to break every rule, and rolls itself back.

## What was inspected

All files in `src/`, `supabase/schema.sql`, `supabase/migrations/`, `netlify.toml`, `vercel.json`, `index.html`, `package.json`, `.gitignore`, `.env.example`, and the docs. Commands run: pattern scans for XSS sinks, browser storage and secrets across the repository; 94 automated logic and security tests; a TypeScript type-check (against stand-in library types, so library calls are not checked).

Not inspected, because it is not reachable from here: your live Supabase settings, your Netlify environment variables, the live production bundle, the GitHub repository's history and settings.

## Findings

| ID | Severity | Finding | Evidence | Status |
|----|----------|---------|----------|--------|
| F-01 | Medium | No Content-Security-Policy, and an inline script in `index.html` (v1.0) that would block a strict policy. Impact: if any script injection bug ever appeared, nothing would limit it. | `index.html` v1.0 line 16 | **Fixed in code.** Script moved to `public/theme-init.js`; CSP added at `netlify.toml:23` and in `vercel.json`. Needs live check (see tests) |
| F-02 | Medium | No way for a user to erase their account and data (privacy duty and your requirement). | No delete path in v1.0 | **Fixed in code.** `delete_my_account()` at `supabase/schema.sql:221`, called from `src/lib/api.ts:148`, screen at `src/pages/Settings.tsx:100`. Needs live check |
| F-03 | Low | The two trigger functions had mutable `search_path` and default public execute rights. | `schema.sql` v1.0 lines 73 and 101 | **Fixed in code** (`schema.sql:211-214`, migration 002) |
| F-04 | Low | The server-side minimum password length is Supabase's default (6), while the screens ask for 8. Someone calling the sign-up API directly could register with 6. | Supabase dashboard setting | **OPEN: action needed.** Authentication > Sign In / Providers > Email > Minimum password length = 8 (or more) |
| F-05 | Low | Missing HSTS and Permissions-Policy headers. | `netlify.toml` v1.0 | **Fixed in code** (`netlify.toml:21-22`) |
| F-06 | Low | Editing an invoice that no longer exists (or is not yours) reported "saved" because zero rows changed without an error. No data exposure, but misleading. | `src/lib/api.ts` v1.0 line 108 | **Fixed in code** (`api.ts:111`) |
| F-07 | Low | The post-login redirect check allowed the `/\host` form. Browsers refuse it (no redirect happens) but it should be rejected outright. | `src/lib/authErrors.ts` v1.0 | **Fixed** (`authErrors.ts:31`, 8 tests) |
| F-08 | Low | No record that a user accepted the Terms and Privacy Policy. | `Register.tsx` v1.0 | **Fixed in code.** Unticked checkbox plus `terms_accepted_at` and version saved with the account (`Register.tsx:42`). Google sign-ups see a "by continuing you agree" line |
| F-09 | Low | Supply chain: dependencies use version ranges, `npm audit` has never been run, and the lock file may not be committed. | `package.json` | **OPEN: action needed.** Run `npm run audit` (script added) and commit `package-lock.json`. I could not run it: no network access here |
| F-10 | Low | No CAPTCHA on public forms. Relies on Supabase's built-in rate limits. | `Login.tsx`, `Register.tsx`, `ForgotPassword.tsx` | **OPEN, accepted for launch.** Add Cloudflare Turnstile (free) if you see bot sign-ups: Supabase > Authentication > Attack Protection |
| F-11 | Info | Sign-in uses Supabase's implicit flow: tokens briefly appear in the URL fragment after Google sign-in or an email link, then the library removes them. PKCE is stricter but breaks email links that open in a different app or browser, which is common on phones. | `src/lib/supabase.ts:47` | Accepted trade-off |
| F-12 | Info | Supabase's built-in email sender only emails your own team and allows about 2 per hour, so real users would not get confirmation emails. | Supabase docs | Operational. Fix with custom SMTP (see `docs/FINAL-SETUP.md`) |
| F-13 | Info | A user can delete their own payment records and there is no audit trail. By design (they are their own records), but a future version could keep a history. | `InvoiceDetail.tsx` | Accepted for V1 |

## The 30 categories

| # | Category | Status | Evidence and notes |
|---|----------|--------|--------------------|
| 1 | Broken authentication | Unverified | Pages are gated by `ProtectedRoute.tsx:10`, but the real protection is the database: with no valid login every query is refused (test: anon block in the isolation script) |
| 2 | Weak password and recovery | **Vulnerable (Low), open** | F-04. Recovery shows the same message whether or not an account exists (`ForgotPassword.tsx`), reset links expire and are single-use (Supabase) |
| 3 | OTP and session vulnerabilities | Not applicable (OTP) / Unverified (session lifetime) | No OTP login. Check Supabase > Authentication > Sessions: refresh token rotation is on by default |
| 4 | JWT verification | Not applicable | The app never verifies JWTs. Supabase does, before any query. The only JWT code in the app detects a leaked service key (`supabase.ts:13`) |
| 5 | Insecure session management | Unverified | Session is kept by Supabase in browser storage (standard). Logout clears it. Exposure to script theft is reduced by F-01's CSP and by the absence of XSS sinks (scan: none found) |
| 6 | OAuth and auth configuration | Unverified | Redirect URLs must be exactly your site (`docs/FINAL-SETUP.md`). Redirect target after login is filtered (F-07). Implicit-flow trade-off in F-11 |
| 7 | Supabase RLS bypass | Unverified (code reviewed) | RLS enabled on all 3 tables (`schema.sql:158-160`), 12 policies (`:163-192`), each `user_id = auth.uid()`; writes also have `with check`. Run the isolation test |
| 8 | IDOR / object-level authorization | Unverified (code reviewed) | Ids are random UUIDs and every read goes through RLS. `fetchInvoice` rejects non-UUID input (`api.ts:19`). Test: Account B opening A's invoice address, plus the isolation script |
| 9 | Broken access control | Unverified (code reviewed) | No admin roles or pages exist. Anonymous access revoked (`schema.sql:199`) |
| 10 | SQL / NoSQL injection | **Secure and verified** | Frontend uses the query builder only (parameterised). No raw SQL, no dynamic SQL in any function (`schema.sql`, whole file read) |
| 11 | Mass assignment | **Secure and verified** | Inserts and updates list fields explicitly (`api.ts:96`, payments insert). Ownership columns are not accepted from forms |
| 12 | Privilege escalation | Unverified (code reviewed) | One SECURITY DEFINER function (`delete_my_account`) with empty search_path, takes no arguments, uses only `auth.uid()`, execute revoked from anon (`schema.sql:221-243`). Isolation script tests it |
| 13 | Unauthorized database modification | Unverified (code reviewed) | `with check` on insert/update policies; composite foreign keys (`schema.sql:46, 62`) stop linking to another user's rows. Isolation script tests each attack |
| 14 | Insecure functions and views | Unverified (code reviewed) | View uses `security_invoker` (`schema.sql:126`). Trigger functions locked down (F-03). No storage buckets exist |
| 15 | Invoice amount manipulation | Unverified (code reviewed) | `amount > 0`, `numeric(14,2)`; editing below the paid total is blocked by trigger (`schema.sql:119`) |
| 16 | Negative or invalid values | Unverified (database) / Secure and verified (screens) | Database checks plus 94 passing tests on the form rules (negatives, zero, 3 decimals, text, huge numbers, bad dates, bad links) |
| 17 | Unauthorized status modification | **Secure and verified** (by design) | There is no status column. Status is calculated from payments (`src/lib/aging.ts`), so it cannot be written directly |
| 18 | Payment history manipulation | Unverified | Payments are owner-only through RLS. Overpayment is blocked by trigger (`schema.sql:96`). Owner can delete their own payments (F-13) |
| 19 | Unauthorized invoice deletion | Unverified (code reviewed) | Delete policy is owner-only. A delete of someone else's row affects 0 rows. Isolation script tests it |
| 20 | Cross-account data exposure | Unverified (code reviewed) | All screens read through RLS. Search, filters and dashboard totals run in the browser on the already-filtered list, so they cannot widen access |
| 21 | Cross-site scripting | **Secure and verified** | Scan found no `dangerouslySetInnerHTML`, `innerHTML` or `eval` anywhere in `src/`. React escapes text. Links only render for http/https (`InvoiceDetail.tsx:167`, `validation.ts:53`, database check at `schema.sql:38`). Mailto and WhatsApp text is URL-encoded (tested) |
| 22 | CSRF | Not applicable | The API is called with a bearer token in a header, not cookies. ChaseLight sets no cookies |
| 23 | CORS | Not applicable | The browser talks to Supabase's own API, whose access rules are the RLS policies. Supabase's CORS cannot be restricted per project. The CSP limits where the app itself may connect |
| 24 | Rate limiting and DoS | Unverified / accepted (F-10) | Sign-in and email limits are Supabase's. There are no custom endpoints to flood. Do not load-test production |
| 25 | Insecure API endpoints | Unverified | There are no custom API routes. Only Supabase's generated endpoints, protected by RLS. The only callable function is `delete_my_account` (authenticated only) |
| 26 | Input validation and sanitisation | **Secure and verified** (screens) | `validation.ts` (tested). Database re-checks everything. CSV export neutralises formulas (`csv.ts:5`, tested) |
| 27 | Exposed Supabase keys / environment variables | **Secure and verified** (repository) | Scan found no keys in the repository. `.env` files are ignored (`.gitignore:3`). The app refuses to start with a service-role or secret key (`supabase.ts:13`). The publishable key is public by design. Your live Netlify settings were not inspected |
| 28 | GitHub secret exposure | Unverified | Nothing sensitive in the files. Cannot inspect your repository history or settings. See the rotation advice below |
| 29 | Hosting misconfiguration | Unverified | Headers and HTTPS rules are in `netlify.toml`. Check them live with the steps in `docs/FINAL-SETUP.md` |
| 30 | Vulnerable dependencies and headers | **Open** (F-09) / Fixed in code (headers) | `npm audit` not yet run. Headers: CSP, HSTS, no-sniff, frame denial, referrer and permissions policies |

Other issues considered and not found: open redirect (fixed, F-07), clickjacking (blocked by frame rules), account enumeration (same messages everywhere), open registration abuse (limits plus F-10), CSV formula injection (handled), email header injection through reminders (encoded and tested), leaked error details (messages are fixed text; tested).

## Credentials: what is public and what is not

| Item | Public? | Where it must live |
|------|---------|--------------------|
| Supabase Project URL | Public | Netlify variable, ships to browsers |
| Supabase publishable (anon) key | Public by design | Netlify variable, ships to browsers. Safe only because RLS is on |
| Supabase service-role / secret key | **Private** | Nowhere in ChaseLight. Never needed |
| Google OAuth client secret | **Private** | Only inside Supabase's Google provider settings |
| Gmail app password (SMTP) | **Private** | Only inside Supabase's SMTP settings |
| Database password | **Private** | Only in your password manager |

If a private item was ever pasted into a chat, a file or GitHub, rotate it: Google Cloud > Credentials (client secret), Google account > App passwords (delete and recreate), Supabase > Project Settings > Database (reset password), Supabase > API (roll keys). I did not see any private value in the files you shared.

## Tests

Run and passed here: 94 automated tests (money and date logic, aging, filters, reminders, validation, CSV, redirect filter, error messages, link encoding); XSS-sink scan; secret scan; inline-script check; TypeScript type-check against stand-in types.

**Not run here (you must run them; steps in `docs/FINAL-SETUP.md` and `docs/TESTING.md`):** database isolation script (two users, 36 checks), unauthenticated access, session expiry, live security headers, deleting an account end to end, production configuration.

I have not run the isolation script against a real database. If it fails or errors on your project, send me the exact message.

## Remaining risks and recommendations

1. Run the isolation script and the manual two-account test before inviting real users (they are the proof for categories 1, 7 to 9, 12 to 14, 18 to 20).
2. Complete the open items: F-04 (password length), F-09 (`npm run audit`, commit the lock file).
3. Connect custom SMTP so confirmation and reset emails reach real users (F-12).
4. Keep the app free of analytics until you add a proper consent banner.
5. Consider Cloudflare Turnstile if bots appear (F-10).
6. Have a local lawyer review the Privacy Policy and Terms. They are sensible plain-language drafts, not legal advice.
7. Re-run the audit whenever you add features that store new kinds of data, accept uploads or take payments.

---

# Version 2.0 addendum: new features, new attack surface

Re-audited: Gmail integration (3 server functions), WhatsApp links, PDF creation, client phone numbers, follow-up history, the public landing page, and two new tables.

| Area | What was checked | Status |
|------|------------------|--------|
| Server functions: login | Every function verifies the caller's login token with Supabase itself before doing anything (`netlify/lib/server.ts` `authenticate`). Missing or forged tokens get 401 | **Secure and verified** (automated, fake servers) |
| Server functions: data access | They call the database **as the user** with the user's own token, so Row Level Security decides. No service-role key exists in the project | **Secure and verified** (automated) and by design |
| Recipient control | The "to" address is read from the user's own invoice record, never from the request. A request that includes a different address is ignored | **Secure and verified** (automated) |
| Ownership | Sending for an invoice that is not the caller's returns "not found" and sends nothing | **Secure and verified** (automated) |
| Email header injection | Line breaks are removed from the subject, the recipient is validated, the subject is encoded | **Secure and verified** (automated) |
| Attachments | Must be base64, start with `%PDF-`, and be 2.5 MB or less. Anything else is refused | **Secure and verified** (automated) |
| OAuth connect flow | `state` is signed (HMAC), tied to the user, expires in 10 minutes, and is also matched against the browser session. The code is exchanged on the server. Tampered or other-user state is refused | **Secure and verified** (automated) |
| Token storage | Refresh token is AES-256-GCM encrypted before storage. Tampered data is treated as "connect again". The key is only in Netlify settings | **Secure and verified** (automated) |
| Minimum permission | Only `gmail.send` plus the email address. The connection is refused if the send box was not ticked | **Secure and verified** (automated) |
| Revocation | Disconnect revokes at Google and deletes the row. If Google reports revoked access, the row is deleted and the user is told to reconnect. Account deletion removes everything | **Secure and verified** (automated for the server logic) |
| Abuse brake | Maximum 30 Gmail sends per hour per user | **Secure and verified** (automated) |
| Cross-site requests | POST only, bearer-token auth (no cookies), and an Origin check against the site address. Other sites get 403 | **Secure and verified** (automated) |
| Error replies | Fixed short codes. No internals, no secrets in replies or logs | **Secure and verified** (automated) |
| Real Google and Netlify behaviour | The functions were tested against **simulated** Google and Supabase servers, not the real ones | **Unverified**: run `docs/GMAIL-SETUP.md` step 6 |
| WhatsApp links | Built with URL encoding; the phone number is reduced to digits; opens in a new tab with `noopener noreferrer`; nothing is sent to ChaseLight's server | **Secure and verified** (automated and in a real browser) |
| PDF creation | Done in the browser from the user's own data; no server involved; file name sanitised | **Secure and verified** (real browser) |
| New tables | `follow_ups` (3 policies) and `gmail_connections` (4 policies), anonymous access revoked, composite foreign key ties follow-ups to the same user's invoice | **Unverified** until the updated isolation script is run (it now covers both tables: reading, changing, deleting, planting, anonymous access, account deletion) |
| Security headers | Unchanged. All new traffic is to the site's own address (`connect-src 'self'`). The Google redirect is a full-page navigation | Verified by reading; confirm with the live header scan |
| Public landing page | Static text and images. No user data, no forms, no third-party scripts, no external fonts | **Secure and verified** |

## New findings

| ID | Severity | Finding | Status |
|----|----------|---------|--------|
| F-14 | Low | The encrypted Gmail token can be read by its owner through the database API (the server functions need it and run as the user). It is useless without the encryption key, which only Netlify holds. If **both** the database and the key leaked, tokens could be decrypted | Accepted trade-off of not using a service-role key. Mitigation: keep the key secret, rotate it if in doubt |
| F-15 | Info | A user could insert fake rows in their own follow-up history by calling the database directly. It only affects their own screens | Accepted |
| F-16 | Info | While Google's app is in Testing, Gmail connections expire about every 7 days and are limited to 100 test users | Operational. Fixed only by Google's verification |
| F-17 | Medium (process) | The Gmail feature has not been exercised against real Google, Netlify and Supabase servers | **OPEN: you must run the live test in `docs/GMAIL-SETUP.md`** |

Updated totals for 2.0: 0 Critical, 0 High, 3 Medium (2 fixed in 1.1; F-17 open), 10 Low/Info items listed above. The earlier open items still stand: F-04 (password length), F-09 (`npm run audit`), F-10 (CAPTCHA).
