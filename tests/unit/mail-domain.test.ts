import { describe, expect, it, vi } from 'vitest';

import { canReceiveMail } from '@/lib/waitlist/mail-domain';

const fails = (code: string) => () => Promise.reject(Object.assign(new Error(code), { code }));
// Each test its own domain: answers are kept an hour
let n = 0;
const fresh = () => `coach@domain-${++n}.lb`;

describe('canReceiveMail', () => {
  it('accepts a domain with mail servers', async () => {
    expect(await canReceiveMail(fresh(), async () => [{ exchange: 'mx.club.lb' }])).toBe(true);
  });

  it('refuses a domain that does not exist, or has no mail servers', async () => {
    expect(await canReceiveMail(fresh(), fails('ENOTFOUND'))).toBe(false);
    expect(await canReceiveMail(fresh(), fails('ENODATA'))).toBe(false);
  });

  it('refuses a domain that says it takes no mail (null MX)', async () => {
    expect(await canReceiveMail(fresh(), async () => [{ exchange: '' }])).toBe(false);
    expect(await canReceiveMail(fresh(), async () => [{ exchange: '.' }])).toBe(false);
  });

  it('lets the signup through when the lookup itself fails or is slow', async () => {
    expect(await canReceiveMail(fresh(), fails('ESERVFAIL'))).toBe(true);
    expect(await canReceiveMail(fresh(), fails('ECONNREFUSED'))).toBe(true);
    vi.useFakeTimers();
    const slow = canReceiveMail(fresh(), () => new Promise(() => {}));
    await vi.advanceTimersByTimeAsync(3000);
    expect(await slow).toBe(true);
    vi.useRealTimers();
  });

  it('keeps a sure answer for an hour, and asks again after', async () => {
    const email = fresh();
    const lookup = vi.fn(fails('ENOTFOUND'));
    expect(await canReceiveMail(email, lookup, 0)).toBe(false);
    expect(await canReceiveMail(email, lookup, 30 * 60 * 1000)).toBe(false);
    expect(lookup).toHaveBeenCalledTimes(1);
    await canReceiveMail(email, lookup, 61 * 60 * 1000);
    expect(lookup).toHaveBeenCalledTimes(2);
  });

  it('does not keep an unsure answer', async () => {
    const email = fresh();
    const lookup = vi.fn(fails('ETIMEOUT'));
    await canReceiveMail(email, lookup);
    await canReceiveMail(email, lookup);
    expect(lookup).toHaveBeenCalledTimes(2);
  });
});
