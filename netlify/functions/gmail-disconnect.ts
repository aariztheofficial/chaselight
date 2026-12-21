import { HttpError, authenticate, db, decryptToken, handleError, json, requireSameOrigin } from '../lib/server';

/** Revokes ChaseLight's access at Google, then forgets the connection. */
export default async (req: Request): Promise<Response> => {
  try {
    if (req.method !== 'POST') throw new HttpError(405, 'bad_request');
    requireSameOrigin(req);
    const user = await authenticate(req);

    let revoked = false;
    const get = await db(user, 'gmail_connections?select=refresh_token_enc');
    if (get.ok) {
      const rows = (await get.json()) as { refresh_token_enc?: string }[];
      if (rows[0]?.refresh_token_enc) {
        try {
          const token = decryptToken(rows[0].refresh_token_enc);
          const r = await fetch('https://oauth2.googleapis.com/revoke', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ token }),
          });
          revoked = r.ok;
        } catch {
          revoked = false; // still remove it from ChaseLight below
        }
      }
    }
    const del = await db(user, 'gmail_connections', { method: 'DELETE', prefer: 'return=minimal' });
    if (!del.ok) throw new HttpError(500, 'error');
    return json(200, { ok: true, revoked });
  } catch (e) {
    return handleError(e);
  }
};
