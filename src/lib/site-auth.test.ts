import { describe, expect, it } from 'vitest';
import { checkSiteAuth } from './site-auth';

const PASSWORD = 'correct horse ✓';

/** Builds a request with a Basic Auth header for `user:password`. */
function withLogin(credentials: string): Request {
  const bytes = new TextEncoder().encode(credentials);
  const b64 = btoa(String.fromCharCode(...bytes));
  return new Request('https://example.test/', {
    headers: { Authorization: `Basic ${b64}` },
  });
}

describe('checkSiteAuth', () => {
  it('lets the right password through, whatever the username', async () => {
    expect(await checkSiteAuth(withLogin(`anyone:${PASSWORD}`), PASSWORD)).toBeNull();
    expect(await checkSiteAuth(withLogin(`:${PASSWORD}`), PASSWORD)).toBeNull();
  });

  it('accepts a password that itself contains a colon', async () => {
    expect(await checkSiteAuth(withLogin('u:a:b'), 'a:b')).toBeNull();
  });

  it('asks for a login when no credentials are sent', async () => {
    const res = await checkSiteAuth(new Request('https://example.test/'), PASSWORD);
    expect(res?.status).toBe(401);
    expect(res?.headers.get('WWW-Authenticate')).toMatch(/^Basic realm="PATH"/);
    expect(res?.headers.get('Cache-Control')).toBe('no-store');
    expect(res?.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
  });

  it('refuses a wrong password', async () => {
    const res = await checkSiteAuth(withLogin('user:wrong'), PASSWORD);
    expect(res?.status).toBe(401);
  });

  it('refuses malformed headers', async () => {
    for (const header of ['Basic !!!notbase64', 'Bearer abc', `Basic ${btoa('no-colon')}`]) {
      const req = new Request('https://example.test/', { headers: { Authorization: header } });
      expect((await checkSiteAuth(req, PASSWORD))?.status).toBe(401);
    }
  });

  it('shuts everyone out when no password is configured', async () => {
    for (const unset of [undefined, '']) {
      const res = await checkSiteAuth(withLogin('user:'), unset);
      expect(res?.status).toBe(503);
    }
  });
});
