/** Cloudflare Turnstile, off unless TURNSTILE_ENABLED=true. */
export const turnstileEnabled = () => process.env.TURNSTILE_ENABLED === 'true';

/** The site key is public; it is empty when Turnstile is off. */
export const turnstileSiteKey = () =>
  turnstileEnabled() ? (process.env.TURNSTILE_SITE_KEY ?? '') : '';

/** Cloudflare's published test secrets answer for example.com: no host to compare them with. */
const TEST_SECRET = /^[123]x0{22}/;

/**
 * True when Cloudflare says the token is good, was solved on this site (`host`, so a token from
 * another site's widget is no use here) and, where known, by this visitor (`ip`).
 */
export async function verifyTurnstile(
  token: unknown,
  { host, ip }: { host?: string | null; ip?: string } = {},
): Promise<boolean> {
  if (!turnstileEnabled()) return true;
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret || typeof token !== 'string' || !token || token.length > 2048) return false;
  try {
    const form = new URLSearchParams({ secret, response: token });
    if (ip && ip !== 'unknown') form.set('remoteip', ip);
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(6000),
    });
    const result = (await response.json()) as { success?: boolean; hostname?: string };
    if (result.success !== true) return false;
    const site = host?.split(':')[0].toLowerCase();
    return !site || TEST_SECRET.test(secret) || result.hostname?.toLowerCase() === site;
  } catch {
    return false;
  }
}
