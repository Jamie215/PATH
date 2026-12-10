/**
 * Cloudflare Pages Function that runs before every request to the site.
 * Asks for the site password (see src/lib/site-auth.ts and DEPLOYMENT.md).
 *
 * Every file in this folder becomes a route on Cloudflare, so keep only
 * route files here: tests live next to src/lib/site-auth.ts.
 */
import { checkSiteAuth } from '../src/lib/site-auth';

interface Env {
  /** Set in Cloudflare: Settings → Variables and Secrets, as a Secret. */
  SITE_PASSWORD?: string;
}

interface Context {
  request: Request;
  env: Env;
  next: () => Promise<Response>;
}

export const onRequest = async ({ request, env, next }: Context): Promise<Response> =>
  (await checkSiteAuth(request, env.SITE_PASSWORD)) ?? next();
