# Switch on Google sign-in (free)

The Google button is already in the app. It shows "Google sign-in is not switched on yet" until you finish these steps. It takes about 15 minutes. Use **Desktop site** in Chrome.

## A. Google Cloud (creates the Google login)
1. Open console.cloud.google.com and sign in with any Google account. No payment is needed.
2. Top bar > project picker > **New project**. Name `ChaseLight` > **Create**. Select it.
3. Menu > **APIs & Services** > **OAuth consent screen** (it may be called **Google Auth Platform**). Tap **Get started**.
   - App name: `ChaseLight`. User support email: yours.
   - Audience: **External**. Contact email: yours. Agree and **Create**.
4. Go to **Clients** > **Create client**.
   - Application type: **Web application**. Name: `ChaseLight web`.
   - **Authorized JavaScript origins** > Add: `https://chaselight.netlify.app`
   - **Authorized redirect URIs** > Add: `https://omegfjdthlrejviblkqi.supabase.co/auth/v1/callback`
   - **Create**. Copy the **Client ID** and **Client secret**.
5. Go to **Audience** and tap **Publish app** (move it to "In production"). While it says "Testing", only people you list as test users can sign in. The basic email and profile permissions do not need Google's review.

## B. Supabase (connects to it)
1. Supabase > **Authentication > Sign In / Providers** > **Google**.
2. Turn it on, paste the Client ID and Client secret, **Save**.
3. **Authentication > URL Configuration**: Site URL `https://chaselight.netlify.app`, and Redirect URL `https://chaselight.netlify.app/**`.

## Keep safe
The Client secret goes **only** into Supabase. Never put it in GitHub, Netlify, or a chat.

## Test
Open the site > **Continue with Google** > choose your account. You should land on the dashboard. The same email as an existing password account is usually linked to the same account by Supabase.
