/**
 * Site-wide password check, run by the Cloudflare Pages Function in
 * `functions/_middleware.ts` before any page or file is served.
 *
 * It uses HTTP Basic Auth: the browser shows its own login popup and sends
 * the answer with every request. The username is ignored; only the password
 * is checked, against the `SITE_PASSWORD` secret set in Cloudflare.
 *
 * Fails closed: if no password is configured, nobody gets in.
 */

const REALM = 'PATH';

/** Headers on every refusal: never cache it, never list it in search. */
const REFUSAL_HEADERS = {
  'Content-Type': 'text/plain; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
};

/**
 * Returns `null` when the request carries the right password, or the
 * response to send instead (401 asks for a login; 503 means no password is
 * configured).
 */
export async function checkSiteAuth(
  request: Request,
  password: string | undefined,
): Promise<Response | null> {
  if (!password) {
    return new Response('This site is not available.', {
      status: 503,
      headers: REFUSAL_HEADERS,
    });
  }

  const given = readBasicPassword(request.headers.get('Authorization'));
  if (given !== null && (await sameText(given, password))) return null;

  return new Response('Password required.', {
    status: 401,
    headers: {
      ...REFUSAL_HEADERS,
      'WWW-Authenticate': `Basic realm="${REALM}", charset="UTF-8"`,
    },
  });
}

/** Pulls the password out of a `Basic <base64(user:password)>` header. */
function readBasicPassword(header: string | null): string | null {
  const match = header?.match(/^Basic\s+(\S+)$/i);
  if (!match) return null;
  try {
    const bytes = Uint8Array.from(atob(match[1]), (c) => c.charCodeAt(0));
    const decoded = new TextDecoder().decode(bytes);
    const colon = decoded.indexOf(':');
    return colon === -1 ? null : decoded.slice(colon + 1);
  } catch {
    return null; // not valid base64
  }
}

/**
 * Compares two strings in constant time, so response timing doesn't hint at
 * how much of a guess was right. Hashing first makes both sides equal length.
 */
async function sameText(a: string, b: string): Promise<boolean> {
  const encode = (s: string) => new TextEncoder().encode(s);
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest('SHA-256', encode(a)),
    crypto.subtle.digest('SHA-256', encode(b)),
  ]);
  const x = new Uint8Array(ha);
  const y = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}
