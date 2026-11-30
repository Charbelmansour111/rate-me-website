import { clientIp, hashIp, type RateLimiter } from '../rate-limit';
import { verifyTurnstile } from '../turnstile';
import type { FieldErrors } from './fields';
import { signupSchema, toFieldErrors } from './schema';
import { WaitlistProviderError, type WaitlistProvider } from './types';

export type SignupResponse =
  /** `confirm`: the person must open the link we emailed before they are on the list. */
  | { ok: true; confirm?: boolean }
  | {
      ok: false;
      error: 'bad_request' | 'invalid' | 'rate_limited' | 'challenge_failed' | 'unavailable';
      fields?: FieldErrors;
    };

const MAX_BODY = 8 * 1024;

const reply = (status: number, body: SignupResponse, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store', ...headers } });

/**
 * Browsers send Origin on every POST, and Sec-Fetch-Site too: another site's page must not post
 * here. A request with neither is a script, which the limits and the challenge are for.
 */
function sameOrigin(request: Request): boolean {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return false;
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    return new URL(origin).host === request.headers.get('host');
  } catch {
    return false;
  }
}

/** The body, read only up to `max` bytes, whether or not the request says how long it is. */
async function readCapped(request: Request, max: number): Promise<string | null> {
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

/**
 * Signups for one email that are under way in this instance. A second one for the same address
 * (a double tap, two devices at once) waits for the first and gets its answer, rather than
 * racing it at the provider, where a lookup-then-create could let one overwrite the other.
 */
const underWay = new Map<string, Promise<boolean>>();

export async function handlePreRegister(
  request: Request,
  deps: {
    getProvider: () => WaitlistProvider;
    /** Per network address. */
    limiter: RateLimiter;
    /** Per email: one address cannot be submitted over and over (nor, later, mailed over and over). */
    emailLimiter?: RateLimiter;
    /** Whether the email's domain can receive mail (src/lib/waitlist/mail-domain.ts). */
    canReceiveMail?: (email: string) => Promise<boolean>;
    now?: () => Date;
  },
): Promise<Response> {
  const isJson = request.headers.get('content-type')?.startsWith('application/json');
  if (!isJson || !sameOrigin(request)) return reply(400, { ok: false, error: 'bad_request' });

  // The same answer whatever happened: new, known, or caught by the honeypot
  const confirms = () => {
    try {
      return deps.getProvider().confirms === true;
    } catch {
      return false;
    }
  };
  const done = () => reply(200, confirms() ? { ok: true, confirm: true } : { ok: true });

  const ip = clientIp(request.headers);
  const limited = (retryAfterSeconds: number) =>
    reply(429, { ok: false, error: 'rate_limited' }, { 'retry-after': String(retryAfterSeconds) });
  const byIp = deps.limiter.check(hashIp(ip));
  if (!byIp.allowed) return limited(byIp.retryAfterSeconds);

  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY) {
    return reply(413, { ok: false, error: 'bad_request' });
  }
  let body: Record<string, unknown>;
  try {
    const text = await readCapped(request, MAX_BODY);
    if (text === null) return reply(413, { ok: false, error: 'bad_request' });
    const json: unknown = JSON.parse(text);
    if (typeof json !== 'object' || json === null || Array.isArray(json)) throw new Error();
    body = json as Record<string, unknown>;
  } catch {
    return reply(400, { ok: false, error: 'bad_request' });
  }

  // Honeypot: people never see this field. Answer like a success so bots learn nothing.
  if (body.website) return done();

  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return reply(422, { ok: false, error: 'invalid', fields: toFieldErrors(parsed.error) });
  }
  const { name, email, phone, role, city, club, locale } = parsed.data;
  // Hashed like the address: no list of emails is kept in memory
  const byEmail = deps.emailLimiter?.check(hashIp(`email:${email}`));
  if (byEmail && !byEmail.allowed) return limited(byEmail.retryAfterSeconds);
  if (deps.canReceiveMail && !(await deps.canReceiveMail(email))) {
    return reply(422, { ok: false, error: 'invalid', fields: { email: 'emailNoMail' } });
  }

  if (!(await verifyTurnstile(body.turnstileToken, { host: request.headers.get('host'), ip }))) {
    return reply(403, { ok: false, error: 'challenge_failed' });
  }

  const running = underWay.get(email);
  if (running) {
    return (await running) ? done() : reply(503, { ok: false, error: 'unavailable' });
  }
  const signup = subscribe();
  underWay.set(email, signup);
  try {
    return (await signup) ? done() : reply(503, { ok: false, error: 'unavailable' });
  } finally {
    underWay.delete(email);
  }

  async function subscribe(): Promise<boolean> {
    try {
      await deps.getProvider().subscribe({
        name,
        email,
        phone,
        role,
        city,
        club,
        locale,
        consentAt: (deps.now?.() ?? new Date()).toISOString(),
        source: 'website-pre-register',
      });
      return true;
    } catch (error) {
      // Provider errors are written to be safe to log; anything else might hold personal data.
      console.error(
        '[pre-register]',
        error instanceof WaitlistProviderError ? error.message : 'unexpected error',
      );
      return false;
    }
  }
}
