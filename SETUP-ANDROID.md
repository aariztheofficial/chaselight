# ChaseLight setup on an Android phone (Chrome)

Everything here is free. You need: Chrome on Android, an email address.
Tip: GitHub's code editor works best if you turn on Chrome menu (three dots) > **Desktop site**.

## 1. Supabase (database and login)
1. supabase.com > sign up > **New project**. Save the database password.
2. **SQL Editor** > **New query** > paste all of `supabase/schema.sql` > **Run**.
3. **Project Settings > API**: copy the Project URL and the anon/publishable key.
   Never use the service_role or secret key.

## 2. GitHub (stores your code)
1. github.com > sign up.
2. Tap **+** > **New repository**. Name: `chaselight`. Choose **Private**. Tick **Add a README file**. Create.

## 3. Put the code in GitHub using a Codespace (free browser code editor)
1. In your repo tap **Code** > **Codespaces** > **Create codespace on main**. Wait for the editor to load.
2. In the left file list, tap the **...** menu at the top of the Explorer > **Upload...**, and choose `chaselight-stage2.zip`.
3. Open the terminal (menu > **Terminal** > **New Terminal**) and run these lines one at a time:
   ```
   unzip chaselight-stage2.zip
   cp -r chaselight/. .
   rm -rf chaselight chaselight-stage2.zip
   git add -A
   git commit -m "ChaseLight stage 2"
   git push
   ```
4. Check github.com/YOUR-NAME/chaselight: you should see `src`, `supabase`, `package.json`.
5. Close the Codespace tab. (Free accounts have monthly Codespace hours. Stop it from github.com/codespaces when finished.)

## 4. Vercel (puts the app online)
1. vercel.com > **Continue with GitHub**.
2. **Add New > Project** > import `chaselight`.
3. Framework should say **Vite**. Open **Environment Variables** and add:
   - `VITE_SUPABASE_URL` = your Project URL
   - `VITE_SUPABASE_ANON_KEY` = your publishable key
4. Tap **Deploy**. When it finishes, copy your address (looks like `https://chaselight-xxxx.vercel.app`).

## 5. Tell Supabase your app address (needed for email links)
Supabase > **Authentication > URL Configuration**:
- **Site URL**: your Vercel address
- **Redirect URLs** > Add: `https://chaselight-xxxx.vercel.app/**` (use your own address)
Save.

## 6. Test
Open your Vercel address and follow docs/TESTING.md.

## Updating later
Each time I give you new files: Codespace > upload zip > repeat the unzip/copy/commit/push lines (change the zip name). Vercel redeploys automatically in about a minute.
