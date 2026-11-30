import { startHero } from './hero';
import { startTactics } from './tactics';
import { startDrawnLines } from './lines';

/** What says someone is using the page: until then nothing needs GSAP or smooth scrolling. */
const FIRST_USE = ['scroll', 'wheel', 'pointermove', 'pointerdown', 'touchstart', 'keydown'];
/** How long the page must be still before smooth scrolling takes over the scroll. */
const QUIET = 200;

/**
 * Runs `start` once nothing has scrolled for a moment. Taking over in the middle of a scroll would
 * stop it where it is: a jump to #faq, or a phone's fling.
 */
function whenStill(start: () => void, signal: AbortSignal) {
  const still = new AbortController();
  signal.addEventListener('abort', () => still.abort());
  let timer = 0;
  const wait = () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      still.abort();
      if (!signal.aborted) start();
    }, QUIET);
  };
  addEventListener('scroll', wait, { passive: true, signal: still.signal });
  wait();
}

export function startMotion(signal: AbortSignal) {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-walk]');
  // The walk, drawn (WEBSITE 31, src/motion/drawn-walk.ts): its own chunk, after the first paint,
  // which shows the locker room as a still (src/app/walk-stills.css). Not to save data, nor on 2G:
  // the still of the pitch stays (decided before the first paint, src/components/journey-walk.tsx)
  const root = document.documentElement;
  if (canvas && root.dataset.walkStill === undefined) {
    import('./drawn-walk').then(
      // Started a frame after its code is read, so the two are not one long task (WEBSITE 37)
      ({ startDrawnWalk }) =>
        requestAnimationFrame(() => {
          if (!signal.aborted) startDrawnWalk(canvas, signal);
        }),
      // Offline: the still stays
      () => {},
    );
  }
  forgetFrames();
  startDrawnLines(signal);
  const hero = document.querySelector<HTMLElement>('[data-hero-drill]');
  if (hero) startHero(hero, signal);
  const tactics = document.querySelector<HTMLElement>('[data-tactics]');
  if (tactics) startTactics(tactics, signal);

  // The heavier half (GSAP, Lenis) waits for the first sign of use, so it never slows the load.
  const used = new AbortController();
  signal.addEventListener('abort', () => used.abort());
  const load = () => {
    // Once: the first use and the idle moment may both come
    if (used.signal.aborted) return;
    used.abort();
    import('./rich').then(
      ({ startScroll, startRich }) => {
        if (signal.aborted) return;
        startScroll(signal);
        whenStill(() => startRich(signal), signal);
      },
      // Offline: the page works without it, with the still pictures behind it.
      () => {
        if (canvas) document.documentElement.dataset.journey = 'off';
      },
    );
  };
  for (const type of FIRST_USE) {
    addEventListener(type, load, { passive: true, signal: used.signal });
  }
  // On a computer it comes during the intro, once the page is idle (WEBSITE 35), so it never lands
  // in the middle of the first scroll. A phone runs little of it: there it waits for the first use
  if (matchMedia('(min-width: 48rem)').matches) {
    const early = window.setTimeout(() => {
      if ('requestIdleCallback' in window) requestIdleCallback(load, { timeout: 2500 });
      else load();
    }, 900);
    used.signal.addEventListener('abort', () => clearTimeout(early));
  }
}

/**
 * The photo walk kept its frames in the Cache API (WEBSITE 25-30): no longer needed, they go, once.
 */
function forgetFrames() {
  if (!('caches' in window)) return;
  void caches.delete('walk-frames').catch(() => {});
}
