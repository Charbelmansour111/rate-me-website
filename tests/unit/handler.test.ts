import { afterEach, describe, expect, it, vi } from 'vitest';

import { RateLimiter } from '@/lib/rate-limit';
import { handlePreRegister } from '@/lib/waitlist/handler';
import { MockProvider } from '@/lib/waitlist/mock';

const body = {
  name: 'Rami Haddad',
  email: 'Rami@Club.lb',
  phone: '',
  role: 'coach',
  city: 'Beirut',
  club: '',
  consent: true,
  locale: 'en',
  website: '',
};

function setup(limit = 100, emailLimit = 100) {
  const provider = new MockProvider();
  const limiter = new RateLimiter({ limit, windowMs: 60_000 });
  const emailLimiter = new RateLimiter({ limit: emailLimit, windowMs: 60_000 });
  const post = async (payload: unknown, headers: Record<string, string> = {}) => {
    const response = await handlePreRegister(
      new Request('https://getrateme.space/api/pre-register', {
        method: 'POST',
        headers: { 'content-type': 'application/json', host: 'getrateme.space', ...headers },
        body: typeof payload === 'string' ? payload : JSON.stringify(payload),
      }),
      {
        getProvider: () => provider,
        limiter,
        emailLimiter,
        now: () => new Date('2026-11-25T10:00:00Z'),
      },
    );
    return { status: response.status, headers: response.headers, json: await response.json() };
  };
  return { provider, post };
}

afterEach(() => vi.unstubAllEnvs());

describe('POST /api/pre-register', () => {
  it('forwards a normalized signup with the consent time and source', async () => {
    const { post, provider } = setup();
    expect(await post(body)).toMatchObject({ status: 200, json: { ok: true } });
    expect(provider.entries).toEqual([
      {
        name: 'Rami Haddad',
        email: 'rami@club.lb',
        phone: '',
        role: 'coach',
        city: 'Beirut',
        club: '',
        locale: 'en',
        consentAt: '2026-11-25T10:00:00.000Z',
        source: 'website-pre-register',
      },
    ]);
  });

  it('answers a duplicate exactly like a new signup', async () => {
    const { post, provider } = setup();
    const first = await post(body);
    const second = await post(body);
    expect([second.status, second.json]).toEqual([first.status, first.json]);
    expect(provider.entries).toHaveLength(1);
  });

  it('drops a filled honeypot but answers like a success', async () => {
    const { post, provider } = setup();
    expect(await post({ ...body, website: 'http://spam' })).toMatchObject({
      status: 200,
      json: { ok: true },
    });
    expect(provider.entries).toHaveLength(0);
  });

  it('names the wrong fields', async () => {
    const { post, provider } = setup();
    expect(await post({ ...body, email: 'x@yopmail.com', consent: false })).toMatchObject({
      status: 422,
      json: { error: 'invalid', fields: { email: 'emailJunk', consent: 'consentRequired' } },
    });
    expect(provider.entries).toHaveLength(0);
  });

  it('limits each IP, and only that IP', async () => {
    const { post } = setup(1);
    await post(body, { 'x-forwarded-for': '1.1.1.1' });
    const blocked = await post(body, { 'x-forwarded-for': '1.1.1.1' });
    expect(blocked).toMatchObject({ status: 429, json: { error: 'rate_limited' } });
    expect(Number(blocked.headers.get('retry-after'))).toBeGreaterThan(0);
    expect((await post(body, { 'x-forwarded-for': '2.2.2.2' })).status).toBe(200);
  });

  it.each([
    ['another origin', body, { origin: 'https://evil.com' }, 400],
    ['a form post', body, { 'content-type': 'text/plain' }, 400],
    ['broken JSON', '{', {}, 400],
    ['an array', [], {}, 400],
    ['a huge body', { ...body, name: 'x'.repeat(9000) }, {}, 413],
  ])('refuses %s', async (_, payload, headers, status) => {
    const { post, provider } = setup();
    expect((await post(payload, headers as Record<string, string>)).status).toBe(status);
    expect(provider.entries).toHaveLength(0);
  });

  it('hides provider problems and logs no personal details', async () => {
    const { post, provider } = setup();
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(provider, 'subscribe').mockRejectedValue(new Error('rami@club.lb failed'));
    expect(await post(body)).toMatchObject({
      status: 503,
      json: { ok: false, error: 'unavailable' },
    });
    expect(JSON.stringify(log.mock.calls)).not.toContain('rami');
  });

  it('requires a valid Turnstile token once it is turned on', async () => {
    vi.stubEnv('TURNSTILE_ENABLED', 'true');
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'secret');
    const { post, provider } = setup();
    expect((await post(body)).status).toBe(403);

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ success: false })));
    expect((await post({ ...body, turnstileToken: 'bad' })).status).toBe(403);
    expect(provider.entries).toHaveLength(0);

    // Solved on another site: no use here
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(Response.json({ success: true, hostname: 'elsewhere.com' })),
    );
    expect((await post({ ...body, turnstileToken: 'theirs' })).status).toBe(403);
    expect(provider.entries).toHaveLength(0);

    const verify = vi
      .fn()
      .mockResolvedValue(Response.json({ success: true, hostname: 'getrateme.space' }));
    vi.stubGlobal('fetch', verify);
    expect(
      (await post({ ...body, turnstileToken: 'good' }, { 'x-forwarded-for': '203.0.113.9' }))
        .status,
    ).toBe(200);
    expect(provider.entries).toHaveLength(1);
    // The visitor's address goes to Cloudflare with the token
    expect(String(verify.mock.calls[0][1].body)).toContain('remoteip=203.0.113.9');
  });

  it('refuses an email whose domain cannot receive mail', async () => {
    const provider = new MockProvider();
    const response = await handlePreRegister(
      new Request('https://getrateme.space/api/pre-register', {
        method: 'POST',
        headers: { 'content-type': 'application/json', host: 'getrateme.space' },
        body: JSON.stringify({ ...body, email: 'rami@gmial.com' }),
      }),
      {
        getProvider: () => provider,
        limiter: new RateLimiter({ limit: 9, windowMs: 1000 }),
        canReceiveMail: async (email) => !email.endsWith('@gmial.com'),
      },
    );
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({
      ok: false,
      error: 'invalid',
      fields: { email: 'emailNoMail' },
    });
    expect(provider.entries).toHaveLength(0);
  });

  it('says to check the inbox when the provider asks to confirm, the same for everyone', async () => {
    const provider = Object.assign(new MockProvider(), { confirms: true });
    const post = (payload: object) =>
      handlePreRegister(
        new Request('https://getrateme.space/api/pre-register', {
          method: 'POST',
          headers: { 'content-type': 'application/json', host: 'getrateme.space' },
          body: JSON.stringify(payload),
        }),
        { getProvider: () => provider, limiter: new RateLimiter({ limit: 9, windowMs: 1000 }) },
      ).then((r) => r.json());
    const answer = { ok: true, confirm: true };
    expect(await post(body)).toEqual(answer);
    // Known, and caught by the honeypot: the very same answer
    expect(await post(body)).toEqual(answer);
    expect(await post({ ...body, website: 'x' })).toEqual(answer);
  });

  it("refuses another site's page, even without an Origin", async () => {
    const { post, provider } = setup();
    expect((await post(body, { 'sec-fetch-site': 'cross-site' })).status).toBe(400);
    expect((await post(body, { 'sec-fetch-site': 'same-origin' })).status).toBe(200);
    expect(provider.entries).toHaveLength(1);
  });

  it('stops reading a body that grows past the limit, said or not', async () => {
    const { provider } = setup();
    const huge = new ReadableStream({
      pull(controller) {
        controller.enqueue(new TextEncoder().encode('x'.repeat(4096)));
      },
    });
    const response = await handlePreRegister(
      new Request('https://getrateme.space/api/pre-register', {
        method: 'POST',
        headers: { 'content-type': 'application/json', host: 'getrateme.space' },
        body: huge,
        duplex: 'half',
      } as RequestInit),
      { getProvider: () => provider, limiter: new RateLimiter({ limit: 9, windowMs: 1000 }) },
    );
    expect(response.status).toBe(413);
  });

  it('limits one email, however many addresses send it', async () => {
    const { post } = setup(100, 2);
    const from = (ip: string) => ({ 'x-forwarded-for': ip });
    expect((await post(body, from('203.0.113.1'))).status).toBe(200);
    expect((await post(body, from('203.0.113.2'))).status).toBe(200);
    const third = await post(body, from('203.0.113.3'));
    expect(third.status).toBe(429);
    expect(Number(third.headers.get('retry-after'))).toBeGreaterThan(0);
    // Another email is not held up
    expect((await post({ ...body, email: 'nour@club.lb' }, from('203.0.113.3'))).status).toBe(200);
  });

  it('one signup at a time per email: the same address from two devices at once', async () => {
    const { post, provider } = setup();
    let release = () => {};
    const gate = new Promise<void>((done) => (release = done));
    const subscribe = vi.spyOn(provider, 'subscribe').mockImplementation(async () => {
      await gate;
    });
    const both = Promise.all([
      post(body, { 'x-forwarded-for': '203.0.113.1' }),
      post({ ...body, name: 'Someone Else' }, { 'x-forwarded-for': '203.0.113.2' }),
    ]);
    await new Promise((done) => setTimeout(done, 20));
    release();
    const answers = await both;
    expect(answers.map((a) => a.status)).toEqual([200, 200]);
    expect(subscribe).toHaveBeenCalledTimes(1);
    // Once done, the next one goes through again
    await post(body);
    expect(subscribe).toHaveBeenCalledTimes(2);
  });

  it('many people at once, from many devices: every one is kept, once', async () => {
    const { post, provider } = setup(1000, 1000);
    const people = Array.from({ length: 200 }, (_, i) => ({
      ...body,
      name: `Player ${String.fromCharCode(65 + (i % 26))}`,
      email: `player${i}@club.lb`,
    }));
    const answers = await Promise.all(
      [...people, ...people].map((person, i) =>
        post(person, { 'x-forwarded-for': `198.51.100.${i % 250}` }),
      ),
    );
    expect(answers.every((a) => a.status === 200)).toBe(true);
    expect(new Set(provider.entries.map((e) => e.email)).size).toBe(200);
    expect(provider.entries).toHaveLength(200);
  });
});
