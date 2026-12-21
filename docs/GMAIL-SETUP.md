# Gmail integration: setup (about 25 minutes, free)

What it does: lets a ChaseLight user send an invoice or reminder **from their own Gmail**, with the invoice PDF attached, after they review it and press "Send now".

How it is built (so you know what you are switching on):
- The browser never sees Google's client secret or any Gmail token.
- Three small server functions on Netlify (`netlify/functions/gmail-*.ts`) do the Google steps.
- The function acts **as the logged-in user** (it forwards their login), so the database's privacy rules apply. No Supabase service-role key is used anywhere.
- Permission asked from Google: **send-only** (`gmail.send`) plus the user's email address. ChaseLight cannot read the inbox.
- The refresh token is stored **encrypted** (AES-256-GCM). The key exists only in Netlify.

Use Chrome with **Desktop site** on.

## 1. Run the database update
Supabase > SQL Editor > run `supabase/migrations/003_v2_features.sql` (once). It creates the Gmail connection table and the follow-up history.

## 2. Make a secret encryption key
1. Open your Codespace terminal (github.com > your repo > Code > Codespaces).
2. Run: `openssl rand -base64 32`
3. Copy the result (44 characters ending in `=`). **Keep it private.** It goes only into Netlify (step 5). If you lose it, users just reconnect Gmail.

## 3. Turn on the Gmail API in Google Cloud
1. console.cloud.google.com, with the same project you used for Google login.
2. **APIs & Services > Library** > search **Gmail API** > **Enable**.
3. **Google Auth Platform > Data Access** (or "OAuth consent screen > Scopes") > **Add or remove scopes** > add:
   `https://www.googleapis.com/auth/gmail.send` (also `openid` and `email` if not listed) > **Update** > **Save**.

## 4. Create a separate Gmail login client
1. **Google Auth Platform > Clients > Create client** > **Web application**, name `ChaseLight Gmail`.
2. **Authorized redirect URIs** > Add exactly: `https://chaselight.netlify.app/auth/gmail/callback`
3. **Create**. Copy the **Client ID** and **Client secret**. (Do not reuse the Google *login* client. Keeping them separate limits damage if one leaks.)

## 5. Give Netlify the three server settings
Netlify > your site > **Site configuration > Environment variables** > **Add a variable**. Use these exact names:

| Name | Value | Notes |
|------|-------|-------|
| `GOOGLE_CLIENT_ID` | the Client ID from step 4 | |
| `GOOGLE_CLIENT_SECRET` | the Client secret from step 4 | Mark as **secret** |
| `TOKEN_ENCRYPTION_KEY` | the key from step 2 | Mark as **secret** |

If Netlify offers "Scopes", choose **Functions** (and Builds). Then **Deploys > Trigger deploy > Clear cache and deploy site**.
These names do **not** start with `VITE_`, so they are never put into the website that browsers download.

## 6. Test it (you are the "test user")
1. Google Auth Platform > **Audience**. While the app is in **Testing**, add your Gmail address under **Test users**.
2. Open ChaseLight > **Settings > Integrations > Connect Gmail**.
3. Google shows "Google hasn't verified this app". Tap **Advanced** > **Go to ChaseLight (unsafe)**. This is expected until Google's review is done. Tick the box allowing ChaseLight to send email, then **Continue**.
4. You return to Settings and Gmail shows **Connected as your@gmail.com**.
5. Make an invoice for a client whose email is a second address of yours. Open the invoice > **Send reminder** > **Send with Gmail...** > check the preview > **Send now**.
6. Check that second inbox (and Gmail's Sent folder). The invoice's **Follow-up history** shows "Gmail accepted the message".

## What to know before real users
- **Testing mode limits:** up to 100 test users, a warning screen, and Google expires the connection about every **7 days** (users must tap Connect Gmail again). This is Google's rule for apps still in Testing that use sensitive permissions.
- **Going public needs Google's verification** because `gmail.send` is a "sensitive" permission. Expect: a public home page and Privacy Policy (ChaseLight has both, including the required "Limited Use" statement), a short screen-recorded demo video, an explanation of why send-only is needed, and proof you control the website's domain. I could not confirm whether a `netlify.app` address is accepted for the domain step. A custom domain (a few hundred rupees a year) makes it simpler. Review can take days or weeks.
- **Gmail's own limits** apply (roughly 500 emails a day for a normal Gmail account). ChaseLight also stops at 30 sends per hour per user.
- **"Accepted" is not "delivered".** Gmail says it accepted the message. It cannot promise the client's inbox received it, and ChaseLight words it that way.

## Turning it off or rotating secrets
- A user disconnects in Settings (this also revokes access at Google). They can also remove it at myaccount.google.com/permissions.
- To invalidate **every** stored connection at once: change `TOKEN_ENCRYPTION_KEY` in Netlify. Users will be asked to connect again.
- To change the Google client secret: Google Cloud > Clients > your client > add a new secret, put it in Netlify, redeploy, then delete the old one.

## Troubleshooting
| Message in the app | Meaning and fix |
|--------------------|-----------------|
| "not available on this site yet" | The functions are not deployed. Check `netlify/functions` is on GitHub, and Netlify > Functions lists `gmail-start`, `gmail-connect`, `gmail-send`, `gmail-disconnect` |
| "Gmail is not set up on this site yet" | One of the three variables in step 5 is missing. Add it and redeploy |
| Google page says "Error 400: redirect_uri_mismatch" | The redirect URI in step 4 does not match exactly (no trailing slash, https) |
| Google page says "access blocked" | Your Gmail is not in **Test users** (step 6.1) |
| "Sending permission was not granted" | The send box was not ticked. Connect again and tick it |
| "no longer allows ChaseLight" | Access was revoked or the 7-day Testing limit ended. Tap Connect Gmail again |
| "Gmail did not accept the message" | Nothing was sent. Try again. If it repeats, check Gmail's sending limits |
