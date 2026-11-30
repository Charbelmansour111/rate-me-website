import { Resolver } from 'node:dns/promises';

/**
 * Whether an email's domain can receive mail at all: it publishes mail servers (MX records), and
 * not the "null MX" that says it takes none. Catches typos (gmial.com) and invented domains before
 * they reach the list.
 *
 * It never turns a real person away for our own trouble: a lookup that is slow or fails for any
 * reason other than "this domain has no mail servers" lets the signup through.
 */
const TIMEOUT_MS = 2500;
/** Answers kept an hour; at most this many domains. */
const KEEP_MS = 60 * 60 * 1000;
const MAX_DOMAINS = 2000;
/** Lookups that say, for sure, that the domain takes no mail. */
const NO_MAIL = new Set(['ENOTFOUND', 'ENODATA', 'NXDOMAIN']);

const known = new Map<string, { mail: boolean; at: number }>();

export type MailLookup = (domain: string) => Promise<{ exchange: string }[]>;

function lookup(): MailLookup {
  const resolver = new Resolver({ timeout: TIMEOUT_MS, tries: 1 });
  return (domain) => resolver.resolveMx(domain);
}

export async function canReceiveMail(
  email: string,
  resolveMx: MailLookup = lookup(),
  now = Date.now(),
): Promise<boolean> {
  const domain = email.slice(email.lastIndexOf('@') + 1);
  const kept = known.get(domain);
  if (kept && now - kept.at < KEEP_MS) return kept.mail;

  let mail: boolean;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const records = await Promise.race([
      resolveMx(domain),
      new Promise<never>((_, fail) => {
        timer = setTimeout(
          () => fail(Object.assign(new Error('slow'), { code: 'ETIMEOUT' })),
          TIMEOUT_MS,
        );
      }),
    ]);
    // A null MX ("." or empty) means the domain says it accepts no mail
    mail = records.some(({ exchange }) => exchange !== '' && exchange !== '.');
  } catch (error) {
    // Only a sure "no mail here" turns the signup away, and only a sure answer is kept
    if (!NO_MAIL.has((error as { code?: string }).code ?? '')) return true;
    mail = false;
  } finally {
    clearTimeout(timer);
  }

  known.delete(domain);
  known.set(domain, { mail, at: now });
  if (known.size > MAX_DOMAINS) known.delete(known.keys().next().value as string);
  return mail;
}
