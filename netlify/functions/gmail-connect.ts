import {
  GMAIL_SEND_SCOPE, HttpError, authenticate, db, emailFromIdToken, encryptToken, googleToken, handleError, json,
  redirectUri, requireSameOrigin, verifyState,
} from '../lib/server';

/** Step 2: the browser returns from Google with a one-time code. Exchange it and keep the (encrypted) refresh token. */
export default async (req: Request): Promise<Response> => {
  try {
    if (req.method !== 'POST') throw new HttpError(405, 'bad_request');
    requireSameOrigin(req);
    const user = await authenticate(req);

    let body: { code?: unknown; state?: unknown };
    try {
      body = (await req.json()) as typeof body;
    } catch {
      throw new HttpError(400, 'bad_request');
    }
    const code = typeof body.code === 'string' ? body.code : '';
    const state = typeof body.state === 'string' ? body.state : '';
    if (!code || code.length > 2000 || !state || state.length > 1000) throw new HttpError(400, 'bad_request');
    verifyState(state, user.id);

    const { ok, data } = await googleToken({ grant_type: 'authorization_code', code, redirect_uri: redirectUri() });
    if (!ok) throw new HttpError(400, 'google_error');

    const scopes = typeof data.scope === 'string' ? data.scope.split(' ') : [];
    if (!scopes.includes(GMAIL_SEND_SCOPE)) throw new HttpError(400, 'permission_missing');
    const refresh = typeof data.refresh_token === 'string' ? data.refresh_token : '';
    if (!refresh) throw new HttpError(400, 'google_error');
    const email = emailFromIdToken(data.id_token);
    if (!email) throw new HttpError(400, 'google_error');

    const res = await db(user, 'gmail_connections?on_conflict=user_id', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: { user_id: user.id, email, refresh_token_enc: encryptToken(refresh), connected_at: new Date().toISOString() },
    });
    if (!res.ok) throw new HttpError(500, 'error');
    return json(200, { email });
  } catch (e) {
    return handleError(e);
  }
};
