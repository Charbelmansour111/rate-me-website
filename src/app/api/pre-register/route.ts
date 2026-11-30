import { RateLimiter } from '@/lib/rate-limit';
import { handlePreRegister } from '@/lib/waitlist/handler';
import { canReceiveMail } from '@/lib/waitlist/mail-domain';
import { getWaitlistProvider } from '@/lib/waitlist/provider';

/**
 * Per network address: room for a whole team signing up from one mobile network at once
 * (Lebanese carriers put many phones behind one address), not for a script.
 */
const limiter = new RateLimiter({ limit: 30, windowMs: 10 * 60 * 1000 });
/** Per email: a person who retries is fine; the same address sent over and over is not. */
const emailLimiter = new RateLimiter({ limit: 5, windowMs: 60 * 60 * 1000 });

/** The mock (local work and tests) takes made-up addresses: no mail-server lookup there. */
const lookUpMail = process.env.WAITLIST_PROVIDER?.trim() !== 'mock';

export function POST(request: Request) {
  return handlePreRegister(request, {
    getProvider: getWaitlistProvider,
    limiter,
    emailLimiter,
    canReceiveMail: lookUpMail ? (email) => canReceiveMail(email) : undefined,
  });
}
