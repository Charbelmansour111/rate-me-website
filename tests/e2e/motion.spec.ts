import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

import { ROLE_SHAPES } from '../../src/motion/tactics-data';
import { ARABIC_ENABLED } from '../../src/config/site';

/** Scrolls like a person does, so the observers see every part of the page. */
async function scrollThrough(page: Page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= height; y += 120) {
    await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), y);
    await page.waitForTimeout(16);
  }
  await page.waitForTimeout(2200);
}

/** Anything in the content that is transparent, outside the decorative drawings. */
const hidden = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('main *, footer *')]
      .filter(
        (el) =>
          !el.closest('svg, .walk, [aria-hidden="true"]') &&
          Number(getComputedStyle(el).opacity) < 1,
      )
      .map((el) => el.outerHTML.slice(0, 100)),
  );

for (const path of ARABIC_ENABLED ? ['/', '/ar'] : ['/']) {
  test(`${path}: the tactics section renders, described and labelled`, async ({ page }) => {
    await page.goto(path);
    const section = page.locator('#tactics');
    await expect(section.getByRole('heading', { level: 2 })).toHaveCount(1);
    await expect(section.locator('[data-caption]')).toHaveCount(3);
    await expect(section.locator('svg').last()).toHaveAttribute('aria-hidden', 'true');
    await expect(section.locator('.sr-only')).not.toBeEmpty();
    // The app's badges: Press, Cover, Mark on the defenders; two attackers on a Run
    await expect(section.locator('.tactics-badge')).toHaveText(['P', 'C', 'M', 'R', 'R']);
    // The key: the app's two sets of roles, Smart in both
    await expect(section.locator('.tactics-role b')).toHaveText([
      'S',
      'U',
      'R',
      'H',
      'P',
      'F',
      'S',
      'P',
      'C',
      'M',
      'Z',
      'I',
    ]);
    // An arrowhead for each pass, drawn in the finished frame too
    await expect(section.locator('[data-arrow]')).toHaveCount(3);
  });

  test(`${path}: nothing is hidden after scrolling, and nothing shifted`, async ({ page }) => {
    test.slow();
    await page.addInitScript(() => {
      const w = window as unknown as { cls: number };
      w.cls = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as (PerformanceEntry & {
          value: number;
          hadRecentInput: boolean;
        })[]) {
          if (!entry.hadRecentInput) w.cls += entry.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto(path, { waitUntil: 'networkidle' });
    await scrollThrough(page);
    expect(await hidden(page)).toEqual([]);
    expect(await page.evaluate(() => (window as unknown as { cls: number }).cls)).toBeLessThan(
      0.001,
    );
    // With motion on, as visitors get it, once the walk has come to rest: while it still eases, the
    // panels' colours are between two stages for a moment. A lasting violation still fails.
    const walk = page.locator('[data-walk]');
    const at = async () => Number(await walk.getAttribute('data-at'));
    await expect
      .poll(
        async () => {
          const a = await at();
          await page.waitForTimeout(300);
          return Math.abs(a - (await at())) < 0.01;
        },
        { timeout: 15_000 },
      )
      .toBe(true);
    await expect
      .poll(async () => (await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id), {
        timeout: 30_000,
      })
      .toEqual([]);
  });
}

/** The play's endless animations: ball, 3 lines, 3 arrowheads, 3 defenders, 2 runs, the pulse. */
const LOOPS = 13;

test('the steps follow the scroll (pinned) or play by themselves (phone)', async ({
  page,
  isMobile,
}) => {
  test.slow();
  await page.goto('/', { waitUntil: 'networkidle' });
  const section = page.locator('#tactics');
  await expect(section).toHaveAttribute('data-step', 'ready');
  if (isMobile) {
    await section.locator('[data-stage]').scrollIntoViewIfNeeded();
    await expect(section).toHaveAttribute('data-step', '2', { timeout: 10_000 });
  } else {
    const { top, vh, height } = await section.evaluate((el) => ({
      top: el.getBoundingClientRect().top + scrollY,
      vh: innerHeight,
      height: el.clientHeight,
    }));
    // No dead scroll (WEBSITE 17, 35): the pin holds the panel for at most 0.6 of a screen
    const pin = await section.locator('.tactics-pin').evaluate((el) => el.clientHeight);
    expect(height - pin).toBeLessThanOrEqual(vh * 0.6);
    // The first step starts within a quarter of a screen of the section coming in
    await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), top - vh * 0.74);
    await expect(section).toHaveAttribute('data-step', '0');
    // Then one step every 26% of a screen (markers 26vh apart, read at 75% of the screen)
    for (const step of [1, 2]) {
      await page.evaluate(
        (y) => scrollTo({ top: y, behavior: 'instant' }),
        top + (step * 0.26 + 0.13) * vh - 0.75 * vh,
      );
      await expect(section).toHaveAttribute('data-step', String(step));
    }
  }
  const running = () =>
    section.evaluate(
      (el) =>
        el
          .getAnimations({ subtree: true })
          .filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations === Infinity)
          .length,
    );
  await expect.poll(running).toBe(LOOPS);

  // Paused on request, and whenever it is off screen
  await section.getByRole('button', { name: 'Pause' }).click();
  await expect.poll(running).toBe(0);
  await section.getByRole('button', { name: 'Pause' }).click();
  await expect.poll(running).toBe(LOOPS);
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await expect.poll(running).toBe(0);
});

test('reduced motion: the finished frame, no pinning, no animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/', { waitUntil: 'networkidle' });
  const section = page.locator('#tactics');
  await section.scrollIntoViewIfNeeded();
  await expect(section).not.toHaveAttribute('data-step');
  await expect(section.locator('[data-tactics-pause]')).toBeHidden();
  for (const badge of await section.locator('.tactics-badge').all()) {
    await expect(badge).toHaveCSS('opacity', '1');
  }
  await expect(section.locator('.tactics-pin')).toHaveCSS('position', 'static');
  expect(await hidden(page)).toEqual([]);
  await expect(page.locator('html')).not.toHaveAttribute('data-journey');
  // The walk is a still of the pitch, drawn: no motion, no image (WEBSITE 31)
  await expect(page.locator('[data-walk]')).not.toHaveAttribute('data-drawn');
  await expect(page.locator('[data-walk]')).toHaveCSS('background-image', /svg/);
  await expect(page.locator('[data-play-pause]')).toBeHidden();
  // No smooth scrolling: the wheel scrolls as the system does
  await page.mouse.move(600, 400);
  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(500);
  await expect(page.locator('html')).not.toHaveClass(/(^|\s)lenis(\s|$)/);
  // Nothing plays by itself. The header's progress line is moved by the scroll itself (a CSS
  // scroll timeline): it shows where you are, it does not animate.
  expect(
    await page.evaluate(
      () =>
        document
          .getAnimations()
          .filter(
            (a) => a.playState === 'running' && a.timeline?.constructor.name !== 'ScrollTimeline',
          ).length,
    ),
  ).toBe(0);
});

test('the hero runs different plays, and pauses', async ({ page }) => {
  test.slow();
  await page.goto('/');
  const hero = page.locator('[data-hero-drill]');
  await expect(hero).toHaveAttribute('data-play', 'rondo');
  // Skip to the end of each play instead of waiting for it
  const seen: string[] = [];
  for (let i = 0; i < 6; i++) {
    seen.push((await hero.getAttribute('data-play'))!);
    await hero.evaluate((el) => {
      for (const animation of el.getAnimations({ subtree: true })) animation.finish();
    });
    await expect(hero).not.toHaveAttribute('data-play', seen[i]);
  }
  expect(new Set(seen.slice(0, 5)).size).toBe(5);
  expect(seen[5]).toBe(seen[0]);

  const running = () =>
    hero.evaluate(
      (el) => el.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length,
    );
  await expect.poll(running).toBeGreaterThan(7);
  await hero.getByRole('button', { name: 'Pause' }).click();
  await expect.poll(running).toBe(0);
  await hero.getByRole('button', { name: 'Pause' }).click();
  await expect.poll(running).toBeGreaterThan(7);
  await page.evaluate(() => scrollTo({ top: 3000, behavior: 'instant' }));
  await expect.poll(running).toBe(0);
});

test('smooth scrolling: no CSS glide fights Lenis', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Lenis smooths the mouse wheel');
  await page.goto('/', { waitUntil: 'networkidle' });
  const behavior = () =>
    page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior);
  // Before Lenis, CSS glides jumps to a section; with Lenis, CSS steps aside
  expect(await behavior()).toBe('smooth');
  await page.mouse.move(5, 5);
  await expect(page.locator('html')).toHaveClass(/(^|\s)lenis(\s|$)/);
  expect(await behavior()).toBe('auto');
});

test('smooth scrolling never stops a scroll that is under way', async ({ page }) => {
  test.skip(
    test.info().project.name === 'mobile',
    'a phone scrolls as it does: no Lenis (WEBSITE 27)',
  );
  // Opening a link to a section glides there; the takeover must wait until it has arrived
  await page.goto('/#faq');
  const top = () => page.locator('#faq').evaluate((el) => el.getBoundingClientRect().top);
  await expect.poll(top, { timeout: 8000 }).toBeLessThan(120);
  expect(await top()).toBeGreaterThan(40);
  await page.mouse.move(5, 5);
  await expect(page.locator('html')).toHaveClass(/(^|\s)lenis(\s|$)/);
  await page.waitForTimeout(500);
  expect(Math.abs((await top()) - 88)).toBeLessThan(30);
});

test('the walk: a drawing, from the locker room through the tunnel to the pitch, no image fetched', async ({
  page,
}) => {
  const asked: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (url.includes('/journey/') || request.resourceType() === 'image') asked.push(url);
  });
  let workers = 0;
  page.on('worker', () => workers++);
  await page.goto('/', { waitUntil: 'networkidle' });
  const walk = page.locator('[data-walk]');
  await expect(walk).toHaveAttribute('data-drawn', '');
  await expect(page.locator('html')).toHaveAttribute('data-journey', 'on');
  const seen = new Set<string>();
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= height; y += 300) {
    await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), y);
    await page.waitForTimeout(60);
    seen.add((await page.locator('html').getAttribute('data-scene')) ?? '');
  }
  // Every scene, in order of the page
  expect([...seen].filter(Boolean)).toEqual(['locker', 'tunnel', 'pitch']);
  // The walk's end is the pitch, at the bottom of the walk
  await expect.poll(() => walk.getAttribute('data-at'), { timeout: 5000 }).toBe('1.000');
  // Nothing for the background: no frame, no file, no worker (the page's photos are its own)
  expect(asked.filter((url) => /journey|walk|\.bin/.test(url))).toEqual([]);
  expect(workers).toBe(0);
});

test('the walk: it eases to where the page is, then stops drawing', async ({ page }) => {
  // The match always plays on the pitch (WEBSITE 36) and the tunnel flickers until the governor's
  // second step; in the locker room, at rest, nothing is drawn
  await page.addInitScript(() => localStorage.setItem('walk-quality', '2'));
  await page.goto('/', { waitUntil: 'networkidle' });
  const walk = page.locator('[data-walk]');
  await expect(walk).toHaveAttribute('data-drawn', '');
  const end = await page.evaluate(() => {
    const main = document.querySelector('main')!;
    return main.offsetTop + main.offsetHeight - innerHeight;
  });
  await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), Math.round(end * 0.4));
  // A small lerp: on its way at once, there within a second
  await expect
    .poll(async () => Number(await walk.getAttribute('data-at')), { timeout: 3000 })
    .toBeCloseTo(0.4, 2);
  // At rest it draws nothing more
  await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), Math.round(end * 0.1));
  await expect
    .poll(async () => Number(await walk.getAttribute('data-at')), { timeout: 3000 })
    .toBeCloseTo(0.1, 2);
  // Settled: the same frame twice in a row
  let last = '';
  await expect
    .poll(async () => [last, (last = (await walk.getAttribute('data-at')) ?? '')][0] === last, {
      intervals: [300],
    })
    .toBe(true);
  const draws = await page.evaluate(
    () =>
      new Promise<number>((done) => {
        const context = document.querySelector<HTMLCanvasElement>('[data-walk]')!.getContext('2d')!;
        let count = 0;
        const fill = context.fillRect.bind(context);
        context.fillRect = (...args) => {
          count++;
          fill(...args);
        };
        setTimeout(() => done(count), 800);
      }),
  );
  expect(draws).toBe(0);
});

test('the walk: under smooth scrolling it follows the page', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the mouse wheel');
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.locator('html')).toHaveAttribute('data-journey', 'on');
  await page.mouse.move(600, 400);
  await page.mouse.move(610, 410);
  await expect(page.locator('html')).toHaveClass(/(^|\s)lenis(\s|$)/);
  const y = () => page.evaluate(() => scrollY);
  // One notch glides: part of the way after a moment, more later
  await page.mouse.wheel(0, 800);
  await page.waitForTimeout(60);
  const early = await y();
  await expect.poll(y).toBeGreaterThan(early + 100);
  // Spun hard: the page is never held back, and the picture keeps up within a small lerp
  for (let i = 0; i < 30; i++) {
    await page.mouse.wheel(0, 700);
    await page.waitForTimeout(40);
  }
  const lag = await page.evaluate(() => {
    const main = document.querySelector('main')!;
    const end = main.offsetTop + main.offsetHeight - innerHeight;
    const at = Number(document.querySelector<HTMLElement>('[data-walk]')!.dataset.at);
    return Math.abs(Math.min(1, scrollY / end) - at);
  });
  expect(lag).toBeLessThan(0.08);
  // Settled: exactly where the page is
  let last = -1;
  await expect.poll(async () => [last, (last = await y())][0] === last).toBe(true);
  const progress = await page.evaluate(() => {
    const main = document.querySelector('main')!;
    return Math.min(1, scrollY / (main.offsetTop + main.offsetHeight - innerHeight));
  });
  await expect
    .poll(async () => Number(await page.locator('[data-walk]').getAttribute('data-at')))
    .toBeCloseTo(progress, 2);
});

test('the walk: sharp but within its budget, a phone at 1.5 times its pixels at most', async ({
  page,
  isMobile,
}) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const walk = page.locator('[data-walk]');
  await expect(walk).toHaveAttribute('data-drawn', '');
  const { width, height, inner, innerH, dpr } = await walk.evaluate((el) => ({
    width: (el as HTMLCanvasElement).width,
    height: (el as HTMLCanvasElement).height,
    inner: innerWidth,
    innerH: innerHeight,
    dpr: devicePixelRatio,
  }));
  const most = Math.min(isMobile ? 1.5 : 2, dpr);
  expect(width).toBe(Math.round(inner * most));
  expect(height).toBe(Math.round(innerH * most));
  // Under 80 MB of canvas: the screen's own pixels, and a 128 px bloom
  expect((width * height * 4) / 1e6).toBeLessThan(80);
});

test('the walk: the quality governor halves the resolution at its last step', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('walk-quality', '4'));
  await page.goto('/', { waitUntil: 'networkidle' });
  const walk = page.locator('[data-walk]');
  await expect(walk).toHaveAttribute('data-quality', '4');
  const ratio = await walk.evaluate((el) => (el as HTMLCanvasElement).width / innerWidth);
  expect(ratio).toBeLessThanOrEqual(1);
});

test('the walk: open gaps, with no titles on them', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const gaps = page.locator('[data-walk-gap]');
  await expect(gaps).toHaveCount(8);
  for (const gap of await gaps.all()) {
    await expect(gap).toBeEmpty();
    const share = await gap.evaluate((el) => (el as HTMLElement).offsetHeight / innerHeight);
    expect(share).toBeGreaterThanOrEqual(0.59);
    expect(share).toBeLessThanOrEqual(0.81);
  }
});

test('the walk: saving data is a still of the pitch, and its code never loads', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'connection', { value: { saveData: true } }),
  );
  const scripts: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'script') scripts.push(request.url());
  });
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.locator('html')).toHaveAttribute('data-walk-still', '');
  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(1500);
  const walk = page.locator('[data-walk]');
  await expect(walk).not.toHaveAttribute('data-drawn');
  await expect(walk).toHaveCSS('background-image', /svg/);
  // The pitch's still: its goal and its stands (the locker room's still has no clip of the pitch)
  expect(await walk.evaluate((el) => getComputedStyle(el).backgroundImage)).toBe(
    await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--walk-end').trim(),
    ),
  );
});

test('the walk: without a canvas, the still of the pitch', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.locator('html')).toHaveAttribute('data-journey', 'off');
  const walk = page.locator('[data-walk]');
  await expect(walk).toBeVisible();
  await expect(walk).toHaveCSS('background-image', /svg/);
});

test('the walk: before its code, a still of the locker room, drawn', async ({ page }) => {
  // Its code held back: what the first paint shows
  await page.route('**/*.js', async (route) => {
    if (/drawn-walk|_next\/static\/chunks/.test(route.request().url())) {
      await new Promise((done) => setTimeout(done, 2500));
    }
    await route.continue().catch(() => {});
  });
  await page.goto('/', { waitUntil: 'commit' });
  const walk = page.locator('[data-walk]');
  await expect(walk).toBeVisible();
  expect(await walk.evaluate((el) => getComputedStyle(el).backgroundImage)).toContain('svg');
});

test('cards: a light and a lean follow the mouse; touch screens only get the reveal', async ({
  page,
  isMobile,
}) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.locator('html')).toHaveAttribute('data-journey', 'on');
  const why = page.locator('#why-title ~ ul [data-spotlight]');
  await expect(why).toHaveCount(3);
  // Every feature card has its photo in the same shape (the carousel: tests/e2e/chrome.spec.ts)
  for (const art of await page.locator('#features .feature-photo').all()) {
    const box = (await art.boundingBox())!;
    expect(box.width / box.height).toBeCloseTo(16 / 10, 1);
  }
  const card = why.nth(1);
  await card.scrollIntoViewIfNeeded();
  const style = () =>
    card.evaluate((el) => ({
      on: Number(getComputedStyle(el).getPropertyValue('--spot-on') || 0),
      transform: getComputedStyle(el).transform,
    }));
  if (isMobile) {
    await card.tap();
    await page.waitForTimeout(600);
    expect(await style()).toEqual({ on: 0, transform: 'none' });
    return;
  }
  // GSAP comes with the first sign of use
  await page.mouse.move(5, 5);
  await expect(page.locator('html')).toHaveClass(/(^|\s)lenis(\s|$)/);
  const box = (await card.boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 20);
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.3, { steps: 5 });
  await expect.poll(async () => (await style()).on).toBeGreaterThan(0.9);
  expect((await style()).transform).toMatch(/^matrix3d/);
  // The title's underline is drawn
  await expect(card.locator('.card-title')).toHaveCSS('background-size', '100% 3px');
  await page.mouse.move(5, 5);
  await expect.poll(async () => (await style()).on).toBeLessThan(0.05);
});

test('cards below the screen rise in, one after the other, when they come into view', async ({
  page,
}) => {
  test.skip(
    test.info().project.name === 'mobile',
    'a phone: content as it is, no reveals (WEBSITE 27)',
  );
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.locator('html')).toHaveAttribute('data-journey', 'on');
  await page.evaluate(() => scrollTo({ top: 1, behavior: 'instant' }));
  const cards = page.locator('#features [data-card-reveal]');
  const opacity = (i: number) => cards.nth(i).evaluate((el) => getComputedStyle(el).opacity);
  await expect.poll(() => opacity(0)).toBe('0');
  // Still there for assistive tech while it waits
  await expect(cards.first()).toBeVisible();
  await page.locator('#features').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
  await expect.poll(() => opacity(0)).toBe('1');
  await cards.nth(2).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect.poll(() => opacity(2)).toBe('1');
});

test('inside the app: three screens a view, arrows, dots and keys on phones', async ({
  page,
  isMobile,
}) => {
  await page.goto('/');
  const coach = page.getByRole('tabpanel', { name: 'Coach view' });
  const player = page.getByRole('tabpanel', { name: 'Player view' });
  await expect(coach.getByRole('listitem')).toHaveCount(3);
  await expect(player).toBeHidden();

  const current = coach.locator('[data-current]');
  await coach.scrollIntoViewIfNeeded();
  const next = coach.getByRole('button', { name: 'Next screen' });
  if (isMobile) {
    await expect(current).toContainText('Calendar');
    await next.click();
    await expect(current).toContainText('Roles');
    const list = coach.getByRole('list');
    await list.focus();
    await page.keyboard.press('ArrowRight');
    await expect(current).toContainText('Match requests');
    await expect(next).toBeDisabled();
    await page.keyboard.press('ArrowLeft');
    await expect(current).toContainText('Roles');
  } else {
    // All three side by side, the middle one in front: nothing to turn
    await expect(current).toContainText('Roles');
    await expect(next).toBeHidden();
    const width = page.viewportSize()!.width;
    for (const phone of await coach.locator('.phone').all()) {
      const box = (await phone.boundingBox())!;
      expect(box.x).toBeGreaterThan(0);
      expect(box.x + box.width).toBeLessThan(width);
    }
  }

  await page.getByRole('tab', { name: 'Coach view' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Player view' })).toBeFocused();
  await expect(coach).toBeHidden();
  // Players have no channel in the app
  await expect(player.getByRole('listitem')).toHaveCount(3);
  await expect(player).not.toContainText(/channel/i);
});

for (const path of ARABIC_ENABLED ? ['/', '/ar'] : ['/']) {
  test(`${path}: every screen is real, and loads`, async ({ page }) => {
    await page.goto(path);
    // No sketch is left: every phone has its picture; the player view ends on the player card,
    // the app's own screen
    for (const view of ['coach', 'player']) {
      const phones = page.locator(`#view-${view} .phone`);
      await expect(phones.locator('img')).toHaveCount(await phones.count());
      await expect(phones.locator('.phone-sketch')).toHaveCount(0);
    }
    const roles = page.locator('#inside .phone img[src*="coach-whiteboard-roles.webp"]');
    for (const role of ['Press', 'Cover', 'Mark', 'Intercept']) {
      await expect(roles).toHaveAttribute('alt', new RegExp(role));
    }
    for (const name of [
      'coach-calendar',
      'coach-whiteboard-roles',
      'coach-match',
      'player-home',
      'player-event',
      'player-card',
    ]) {
      const image = page.locator(`#inside .phone img[src*="${name}.webp"]`);
      await expect(image).toHaveCount(1);
      const url = (await image.getAttribute('src'))!;
      const response = await page.request.get(url);
      expect(response.status(), name).toBe(200);
      expect(response.headers()['content-type'], name).toMatch(/^image/);
    }
  });
}

test('inside the app: big phones with a glow, big tabs, and the pill glides', async ({
  page,
  isMobile,
}) => {
  // The widths the brief names: a 1440px computer, a 390px phone
  await page.setViewportSize(isMobile ? { width: 390, height: 844 } : { width: 1440, height: 900 });
  await page.goto('/', { waitUntil: 'networkidle' });
  const view = page.locator('#view-coach');
  await view.scrollIntoViewIfNeeded();
  const phones = view.locator('.phone');
  const widths = await phones.evaluateAll((els) =>
    els.map((el) => el.getBoundingClientRect().width),
  );
  const screen = page.viewportSize()!.width;
  if (isMobile) {
    // One big phone at a time, the next one peeking in
    expect(Math.max(...widths)).toBeGreaterThan(screen * 0.6);
  } else {
    // Three side by side, each sized so its height stays under 72% of the screen (WEBSITE 15)
    expect(Math.max(...widths)).toBeGreaterThanOrEqual(250);
    expect(Math.max(...widths)).toBeLessThanOrEqual(350);
    const heights = await phones.evaluateAll((els) =>
      els.map((el) => el.getBoundingClientRect().height),
    );
    expect(Math.max(...heights)).toBeLessThanOrEqual(page.viewportSize()!.height * 0.72);
    const boxes = await phones.evaluateAll((els) => els.map((el) => el.getBoundingClientRect()));
    for (const box of boxes) expect(box.right).toBeLessThanOrEqual(screen);
  }
  // A soft glow behind each, no hard border
  await expect(view.locator('.phone-glow')).toHaveCount(3);
  // One frame everywhere (WEBSITE 18): an ink bezel; the middle glow is the orange one
  expect(
    await phones.evaluateAll((els) => els.map((el) => getComputedStyle(el).backgroundColor)),
  ).toEqual(['rgb(23, 23, 26)', 'rgb(23, 23, 26)', 'rgb(23, 23, 26)']);
  expect(
    await view
      .locator('.phone-glow')
      .evaluateAll((els) => els.map((el) => el.getAttribute('data-look'))),
  ).toEqual(['black', 'orange', 'white']);
  for (const phone of await phones.all()) await expect(phone).toHaveCSS('outline-style', 'none');
  // Tabs: 44px tall at least, 16px text; captions 16px and up
  const tabs = page.locator('#inside [role="tab"]');
  for (const tab of await tabs.all()) {
    expect((await tab.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect(
      parseFloat(await tab.evaluate((el) => getComputedStyle(el).fontSize)),
    ).toBeGreaterThanOrEqual(16);
  }
  const title = view.locator('figcaption .text-lg').first();
  expect(
    parseFloat(await title.evaluate((el) => getComputedStyle(el).fontSize)),
  ).toBeGreaterThanOrEqual(18);
  const text = view.locator('figcaption .text-muted').first();
  expect(
    parseFloat(await text.evaluate((el) => getComputedStyle(el).fontSize)),
  ).toBeGreaterThanOrEqual(16);
  // With GSAP in, one pill glides to the chosen tab
  if (isMobile) await page.touchscreen.tap(5, 300);
  else await page.mouse.move(5, 5);
  const pill = page.locator('#inside .tab-pill');
  await expect(pill).toHaveCount(1);
  const left = () => pill.evaluate((el) => el.getBoundingClientRect().left);
  const tab = (i: number) => tabs.nth(i).evaluate((el) => el.getBoundingClientRect().left);
  await expect.poll(left).toBeCloseTo(await tab(0), 0);
  await tabs.nth(1).click();
  await expect.poll(left).toBeCloseTo(await tab(1), 0);
});

for (const path of ARABIC_ENABLED ? ['/', '/ar'] : ['/']) {
  test(`${path}: a phone opens what its screen does, in a dialog`, async ({ page, isMobile }) => {
    await page.goto(path, { waitUntil: 'networkidle' });
    const phone = page.locator('#view-coach .phone-button').first();
    await phone.scrollIntoViewIfNeeded();
    await expect(phone).toHaveAttribute('aria-haspopup', 'dialog');
    // By keyboard: Enter opens it
    await phone.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute('aria-labelledby', 'screen-dialog-title');
    await expect(page.locator('#screen-dialog-title')).not.toBeEmpty();
    await expect(dialog.locator('.screen-dialog-facts li')).toHaveCount(3);
    await expect(dialog.locator('a[href="#pre-register"]')).toBeVisible();
    // Focus starts on Close and stays inside
    await expect(dialog.locator('.screen-dialog-close')).toBeFocused();
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab');
      expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    }
    // Esc closes it and gives focus back to the phone
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(phone).toBeFocused();
    // By mouse or finger too, and the close button closes it
    if (isMobile) await phone.tap();
    else await phone.click();
    await expect(dialog).toBeVisible();
    await dialog.locator('.screen-dialog-close').click();
    await expect(dialog).toBeHidden();
  });
}

test('inside the app: the player card is the app’s own screen, in a phone, said to be an example', async ({
  page,
}) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.locator('#tab-player').click();
  // WEBSITE 20: no drawn card; the app's card screen in the one phone frame
  const view = page.locator('#view-player');
  await expect(view.locator('.shield-card, .card-tilt')).toHaveCount(0);
  await expect(view.locator('.phone')).toHaveCount(3);
  const card = view.locator('.phone img[src*="player-card.webp"]');
  await expect(card).toHaveAttribute('alt', /player card/i);
  await expect(view.locator('figcaption .feature-example')).toHaveText(['Example']);
  await card.scrollIntoViewIfNeeded();
  await expect
    .poll(() => card.evaluate((el) => (el as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
});

test('plan, build, organize: each card opens for a closer look, 18px text', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const buttons = page.locator('.why-button');
  await expect(buttons).toHaveCount(3);
  for (const button of await buttons.all()) {
    await expect(button).toHaveAttribute('aria-expanded', 'false');
  }
  const first = buttons.first();
  const panel = page.locator('#why-a-0');
  await expect(panel.locator('p')).toBeHidden();
  await first.scrollIntoViewIfNeeded();
  await first.click();
  await expect(first).toHaveAttribute('aria-expanded', 'true');
  await expect(panel.locator('p')).toBeVisible();
  await expect(panel.locator('svg')).toBeVisible();
  for (const text of await page.locator('.why-card p').all()) {
    expect(
      parseFloat(await text.evaluate((el) => getComputedStyle(el).fontSize)),
    ).toBeGreaterThanOrEqual(18);
  }
  // By keyboard too
  await first.focus();
  await page.keyboard.press('Enter');
  await expect(first).toHaveAttribute('aria-expanded', 'false');
});

for (const reduced of [false, true]) {
  test(`the whiteboard: roles are buttons that move the defenders${reduced ? ', at once with reduced motion' : ''}`, async ({
    page,
  }) => {
    if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/', { waitUntil: 'networkidle' });
    const chips = page.locator('[data-try]');
    await expect(chips).toHaveText(['Smart', 'Press', 'Cover', 'Mark', 'Zone', 'Intercept']);
    await expect(chips.first()).toHaveAttribute('aria-pressed', 'true');
    const where = () =>
      page.locator('[data-defender]').evaluateAll((els) =>
        els.map((el) => {
          const m = new DOMMatrix(getComputedStyle(el).transform);
          return [Math.round(m.e), Math.round(m.f)];
        }),
      );
    const press = page.locator('[data-try="press"]');
    await press.scrollIntoViewIfNeeded();
    await press.click();
    await expect(press).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-tactics]')).toHaveAttribute('data-role', 'press');
    // With reduced motion there and then, as soon as the click lands; otherwise after the glide
    await expect.poll(where, { timeout: reduced ? 1000 : 5000 }).toEqual(ROLE_SHAPES.press);
    await expect(page.locator('.tactics-try + p')).toContainText('Press');
    // Arrow keys move along and choose
    await press.focus();
    await page.keyboard.press('ArrowRight');
    const cover = page.locator('[data-try="cover"]');
    await expect(cover).toBeFocused();
    await expect(cover).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(where).toEqual(ROLE_SHAPES.cover);
    // Mark draws who marks whom
    await page.locator('[data-try="mark"]').click();
    await expect(page.locator('[data-show="mark"]').first()).toHaveCSS('opacity', '1');
    // Smart gives the board back to the play
    await page.locator('[data-try="smart"]').click();
    await expect(page.locator('[data-tactics]')).not.toHaveAttribute('data-role', /./);
  });
}

test('inside the app: the phones hold still as the page scrolls (WEBSITE 26)', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'one phone at a time on a phone');
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.mouse.move(5, 5);
  await expect(page.locator('html')).toHaveClass(/(^|\s)lenis(\s|$)/);
  await page.locator('#inside').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
  await page.waitForTimeout(600);
  // No scroll timeline of their own: only the picture follows the scroll
  const moved = await page
    .locator('#view-coach figure')
    .evaluateAll((els) => els.map((el) => new DOMMatrix(getComputedStyle(el).transform).m42));
  for (const y of moved) expect(Math.abs(y)).toBeLessThan(0.5);
});

test('inside the app: undistorted phones, the one in front larger, tilting to the mouse', async ({
  page,
  isMobile,
}) => {
  await page.goto('/');
  const slides = page.locator('#view-coach .showcase-slide');
  await slides.first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  const at = isMobile ? 0 : 1;
  await expect(slides.nth(at)).toHaveAttribute('data-current');
  // The screenshot keeps its own shape under the status bar
  const shot = await slides
    .first()
    .locator('.phone-shot img')
    .evaluate((el) => {
      const img = el as HTMLImageElement;
      return { shown: img.offsetHeight / img.offsetWidth, own: 2532 / 1170 };
    });
  // Within a pixel of its own shape (rounding at small sizes)
  expect(Math.abs(shot.shown - shot.own)).toBeLessThan(0.01);
  const width = (i: number) =>
    slides
      .nth(i)
      .locator('.phone')
      .evaluate((el) => el.getBoundingClientRect().width);
  // The front one grows over a short transition: wait for it to settle
  await expect.poll(async () => (await width(at)) - (await width(at + 1))).toBeGreaterThan(1);
  if (isMobile) {
    // Part of the next screen shows
    const next = (await slides
      .nth(at + 1)
      .locator('.phone')
      .boundingBox())!;
    expect(page.viewportSize()!.width - 20 - next.x).toBeGreaterThan(16);
  }

  // React Bits TiltedCard, on GSAP: it turns towards the mouse, and a glare follows
  const tilt = slides.nth(at).locator('[data-tilt]');
  const transform = () => tilt.evaluate((el) => getComputedStyle(el).transform);
  if (isMobile) return;
  await page.mouse.move(5, 5);
  await expect(page.locator('html')).toHaveClass(/(^|\s)lenis(\s|$)/);
  const box = (await tilt.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
  await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.5, { steps: 4 });
  await expect.poll(transform).toContain('matrix3d');
  await expect
    .poll(() => tilt.evaluate((el) => Number(getComputedStyle(el).getPropertyValue('--tc-glare'))))
    .toBeGreaterThan(0.3);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(transform).toBe('none');
});

for (const width of [360, 390, 430, 1440]) {
  test(`at ${width}px: nothing sideways, 44px targets, readable text`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const path of [...(ARABIC_ENABLED ? ['/', '/ar'] : ['/']), '/privacy']) {
      await page.goto(path);
      const found = await page.evaluate(() => {
        const size = (el: Element) => el.getBoundingClientRect();
        const targets = 'a, button, select, label.role-chip, input[type=text]';
        return {
          sideways: document.documentElement.scrollWidth - innerWidth,
          small: [...document.querySelectorAll(targets)]
            .filter((el) => size(el).width > 1 && !el.closest('[inert], [aria-hidden=true]'))
            .filter((el) => size(el).width < 43.5 || size(el).height < 43.5)
            .map((el) => el.outerHTML.slice(0, 120)),
          tiny: [...document.querySelectorAll('body *')]
            // The phones' clock and tab labels are part of the picture, like a screenshot's text
            .filter((el) => !el.closest('svg, script, [aria-hidden="true"]') && size(el).width > 1)
            .filter((el) =>
              [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()),
            )
            .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 14)
            .map((el) => el.outerHTML.slice(0, 80)),
        };
      });
      expect(found, path).toEqual({ sideways: 0, small: [], tiny: [] });
    }
  });
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('everything is there', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#tactics .tactics-pin')).toHaveCSS('position', 'static');
    // The walk: a still of the pitch, drawn in CSS (WEBSITE 31)
    await expect(page.locator('[data-walk]')).toHaveCSS('background-image', /svg/);
    for (const view of await page.locator('.showcase-view').all()) await expect(view).toBeVisible();
    for (const el of await page.locator('[data-reveal]').all()) {
      await expect(el).toHaveCSS('opacity', '1');
    }
    // Every answer is open, and its link works
    for (const answer of await page.locator('.faq-panel p').all()) {
      await expect(answer).toBeVisible();
    }
  });
});

test.describe('the drawn lines (WEBSITE 31)', () => {
  test('one system: under headings, on cards, in buttons, bands on most panels', async ({
    page,
    isMobile,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const count = (variant: string) => page.locator(`[data-drawn="${variant}"]`).count();
    expect(await count('underline')).toBeGreaterThanOrEqual(6);
    expect(await count('corner')).toBeGreaterThanOrEqual(3);
    expect(await count('button')).toBeGreaterThanOrEqual(1);
    expect(await count('rule')).toBe(1);
    // No band across the screen between the panels (WEBSITE 32): bands live on the panels only,
    // on most of them but not all, each its own place
    expect(await page.locator('[data-walk-gap] *').count()).toBe(0);
    const hosts = await page
      .locator('.panel')
      .evaluateAll((panels) =>
        panels.map((p) => p.querySelector(':scope > [data-drawn="band"], .brush-strokes') !== null),
      );
    const share = hosts.filter(Boolean).length / hosts.length;
    expect(share).toBeGreaterThanOrEqual(0.6);
    expect(share).toBeLessThan(1);
    const places = await page
      .locator('[data-drawn="band"]')
      .evaluateAll((bands) =>
        bands.map((b) => `${b.getAttribute('class')} ${b.getAttribute('style')}`),
      );
    expect(new Set(places).size).toBe(places.length);
    // Decorative, never in the way
    for (const line of await page.locator('[data-drawn]').all()) {
      await expect(line).toHaveAttribute('aria-hidden', 'true');
      await expect(line).toHaveCSS('pointer-events', 'none');
    }
    // A phone shows fewer
    if (isMobile) await expect(page.locator('.band-extra').first()).toBeHidden();
  });

  test('a heading line draws in once as it comes, and never sits over the heading', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.mouse.move(5, 5);
    await expect(page.locator('html')).toHaveAttribute('data-lines', 'live');
    const line = page.locator('#faq [data-drawn="underline"]');
    const heading = page.locator('#faq-title');
    // Not yet: wiped out of sight
    await expect(line).not.toHaveAttribute('data-in');
    await heading.scrollIntoViewIfNeeded();
    await expect(line).toHaveAttribute('data-in', '');
    await expect(line).toHaveCSS('transform', 'none');
    const [h, l] = await Promise.all([heading.boundingBox(), line.boundingBox()]);
    expect(l!.y).toBeGreaterThanOrEqual(h!.y + h!.height - 1);
  });

  test('reduced motion: every line is simply there, drawn and still', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('html')).not.toHaveAttribute('data-lines');
    for (const line of await page.locator('[data-drawn="underline"]').all()) {
      await expect(line).toHaveCSS('transform', 'none');
    }
  });

  test('Arabic: the lines run the other way', async ({ page }) => {
    test.skip(!ARABIC_ENABLED, 'Arabic is off');
    await page.goto('/ar', { waitUntil: 'networkidle' });
    await expect(page.locator('[data-drawn="underline"] path').first()).toHaveCSS(
      'transform',
      'matrix(-1, 0, 0, 1, 0, 0)',
    );
  });
});

test.describe('the footer (WEBSITE 31)', () => {
  for (const path of ARABIC_ENABLED ? ['/', '/ar'] : ['/']) {
    test(`${path}: logo, line, three columns of links, language; no placeholder`, async ({
      page,
    }) => {
      await page.goto(path);
      const footer = page.locator('footer');
      await expect(footer.locator('[data-drawn="rule"]')).toBeAttached();
      await expect(footer.locator('nav h2')).toHaveCount(3);
      expect(await footer.locator('nav a, nav button').count()).toBeGreaterThanOrEqual(8);
      expect(await footer.innerText()).not.toMatch(/TODO/);
      // Cream on a dark base
      const colours = await footer.evaluate((el) => ({
        ground: getComputedStyle(el).backgroundColor,
        text: getComputedStyle(el.querySelector('nav a')!).color,
      }));
      expect(colours.ground).toBe('rgb(13, 12, 11)');
      expect(colours.text).toBe('rgb(246, 241, 232)');
      // Keyboard focus is visible on its links
      const link = footer.locator('nav a').first();
      await link.focus();
      await expect(link).toHaveCSS('outline-style', 'solid');
    });
  }
});

for (const quality of ['full', '4']) {
  test(`the walk: eleven a side all the way down, at quality ${quality} (WEBSITE 36)`, async ({
    page,
  }) => {
    test.slow();
    await page.addInitScript((q) => localStorage.setItem('walk-quality', q), quality);
    await page.goto('/', { waitUntil: 'networkidle' });
    const walk = page.locator('[data-walk]');
    await expect(walk).toHaveAttribute('data-drawn', '');
    // A full scroll, top to bottom, the count read every frame once the pitch is drawn
    const seen = await page.evaluate(
      () =>
        new Promise<string[]>((done) => {
          const canvas = document.querySelector<HTMLCanvasElement>('[data-walk]')!;
          const end = document.documentElement.scrollHeight - innerHeight;
          const start = performance.now();
          const counts = new Set<string>();
          const frame = (t: number) => {
            const k = Math.min(1, (t - start) / 6000);
            scrollTo({ top: Math.round(end * k), behavior: 'instant' });
            if (canvas.dataset.players) counts.add(canvas.dataset.players);
            if (k < 1) requestAnimationFrame(frame);
            else done([...counts]);
          };
          requestAnimationFrame(frame);
        }),
    );
    expect(seen).toEqual(['11v11']);
  });
}
