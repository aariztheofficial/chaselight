# ChaseLight setup on an Android phone (Chrome)

> Updating an existing site to version 1.1? Use `docs/FINAL-SETUP.md` instead. This guide is for a brand-new setup.

Everything here is free. Tip: turn on **Desktop site** in Chrome's three-dot menu when using GitHub, Supabase and Netlify. It makes their pages easier to use.

## 1. Supabase (database and login)
1. supabase.com > sign up > **New project**. Save the database password.
2. **SQL Editor** > **New query** > paste all of `supabase/schema.sql` > **Run** (it already includes the 1.1 hardening). You should see "Success. No rows returned".
3. **Project Settings > API**: copy the **Project URL** and the **anon / publishable** key. Never use the service_role or secret key.

## 2. GitHub (stores the code)
1. github.com > sign up > **+** > **New repository**. Name `chaselight`, **Private**, tick **Add a README file**.

## 3. Put the code into GitHub (Codespace)
1. In the repo: **Code** > **Codespaces** > **Create codespace on main**.
2. Upload the zip: press and hold the repository name in the left file list > **Upload...**, then choose the zip from Downloads.
3. In the terminal (menu > Terminal > New Terminal) run, one line at a time. Replace `chaselight-v1.zip` with your zip's exact name:
   ```
   unzip -q chaselight-v1.zip
   cp -r chaselight/. .
   rm -rf chaselight chaselight-v1.zip
   git add -A
   git commit -m "ChaseLight v1"
   git push
   ```
4. Stop the Codespace when finished (github.com/codespaces > the three dots > Stop) to save your free hours.

## 4. Netlify (puts the app online)
1. app.netlify.com > **Add new site** > **Import an existing project** > GitHub > choose `chaselight`.
2. Build settings come from `netlify.toml`. Leave them as they are.
3. **Site configuration > Environment variables**, add:
   - `VITE_SUPABASE_URL` = your Project URL
   - `VITE_SUPABASE_ANON_KEY` = your publishable key
   - `VITE_CONTACT_EMAIL` = your email for privacy and support requests
   - `VITE_LEGAL_NAME` = your name or business name
4. **Deploys** > **Trigger deploy** > **Deploy site**. Wait for **Published**.

(Vercel works too: import the repo, add the same two variables, deploy.)

## 5. Tell Supabase your site address
Supabase > **Authentication > URL Configuration**:
- **Site URL**: `https://chaselight.netlify.app`
- **Redirect URLs** > Add URL: `https://chaselight.netlify.app/**`

Without this, email links open "localhost" instead of your app.

## 6. Test
Open your site and follow `docs/TESTING.md`.

## Updating later
When you get a new zip: Codespace > upload the zip > run the same six lines from step 3 (with the new zip's name). Netlify redeploys by itself in about a minute.

## Install on your home screen
In Chrome, open the site, tap the three-dot menu, then **Add to Home screen** (or **Install app** if shown).
