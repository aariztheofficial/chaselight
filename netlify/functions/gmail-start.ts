import { HttpError, authenticate, env, handleError, json, redirectUri, requireSameOrigin, signState, GMAIL_SEND_SCOPE } from '../lib/server';

/** Step 1 of connecting Gmail: returns the Google consent-screen address for the logged-in user. */
export default async (req: Request): Promise<Response> => {
  try {
    if (req.method !== 'POST') throw new HttpError(405, 'bad_request');
    requireSameOrigin(req);
    const user = await authenticate(req);
    const state = signState(user.id);
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.search = new URLSearchParams({
      client_id: env('GOOGLE_CLIENT_ID'),
      redirect_uri: redirectUri(),
      response_type: 'code',
      scope: `openid email ${GMAIL_SEND_SCOPE}`, // send-only: ChaseLight cannot read your inbox
      access_type: 'offline',
      prompt: 'consent',
      include_granted_scopes: 'false',
      state,
      ...(user.email ? { login_hint: user.email } : {}),
    }).toString();
    return json(200, { url: url.toString(), state });
  } catch (e) {
    return handleError(e);
  }
};
