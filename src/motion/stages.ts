import { stageRanges } from '@/config/journey.config';
import {
  BLEND_SCREENS,
  STAGES,
  stageOf,
  stagePalettes,
  stageVars,
  type StageTokens,
} from '@/config/stages';
import type { StageId } from '@/config/journey.config';
import { luminance } from '@/lib/color';

/**
 * The panels change colour with the walk (src/config/stages.ts). Called with the walk's progress
 * from the walk's own loop (src/motion/walk-scroll.ts), so the colours and the picture move in the
 * same frame. Between stages the colours blend; inside a stage nothing is written.
 *
 * Where they are written decides what it costs (WEBSITE 26): a custom property changed on <html>
 * makes the browser restyle every element of the page, about 27 ms on a fast computer, whatever the
 * property. So the colours go only on what shows them: the panels on the screen (a panel coming
 * in gets them as it does), the header's bar, the scroll cue and the menu. Every part keeps its
 * own stage's colours in the stylesheet underneath (src/app/palette.css).
 *
 * Where a stage ends is measured on the page (WEBSITE 35): where the open gap between the last panel
 * of one scene and the first of the next is in the middle of the screen, for this screen's size,
 * again whenever the page's size changes. So a panel shows its own scene's colours, never a mix.
 *
 * On a phone, and on a computer that cannot keep up (the quality governor at 2 or more,
 * src/motion/walk-scroll.ts), there is no blend: the colours change once, at each boundary.
 * Without this (reduced motion, no JavaScript) each part of the page has its stage's colours.
 */
export function followStages(signal: AbortSignal, discreteNow: () => boolean = () => false) {
  const root = document.documentElement;
  const theme = () => (root.dataset.theme === 'dark' ? 'dark' : 'light');
  const cache = new Map<StageTokens, Record<string, string>>();
  let shown: StageTokens | undefined;
  let vars: Record<string, string> | undefined;
  let shownStep = -1;
  const fixed = [...document.querySelectorAll<HTMLElement>('.site-bar, .scroll-cue, .menu-dialog')];
  // The panels, each on its own: a step restyles only the one or two on the screen
  const groups = [...document.querySelectorAll<HTMLElement>('.walk-group .panel')];
  const onScreen = new Set<HTMLElement>();
  /** What each element was last given (by step), so nothing is written twice (WEBSITE 28). */
  const given = new WeakMap<HTMLElement, number>();
  const write = (el: HTMLElement) => {
    if (!vars || given.get(el) === shownStep) return;
    // Its own stage's colours, from the stylesheet, are these already: nothing to restyle
    const own = (el.closest<HTMLElement>('[data-stage]')?.dataset.stage ?? '') as StageId;
    if (!given.has(el) && shown === stagePalettes[theme()][own]) return;
    given.set(el, shownStep);
    for (const [name, value] of Object.entries(vars)) el.style.setProperty(name, value);
  };
  // A part of the page coming on to the screen takes the colours of the moment
  const seen = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        const group = target as HTMLElement;
        if (!isIntersecting) onScreen.delete(group);
        else if (!onScreen.has(group)) {
          onScreen.add(group);
          write(group);
        }
      }
    },
    { rootMargin: '25% 0px' },
  );
  for (const group of groups) seen.observe(group);

  // Where each stage ends, in walk progress, and how wide a blend is: measured from the panels
  const page = document.querySelector<HTMLElement>('main');
  const scenes = [...document.querySelectorAll<HTMLElement>('.walk-group')];
  let edges: number[] = STAGES.slice(0, -1).map((id) => stageRanges[id].to);
  let span = 0.03;
  const measure = () => {
    if (!page) return;
    const end = Math.max(1, page.offsetTop + page.offsetHeight - innerHeight);
    const measured: number[] = [];
    for (let i = 0; i < scenes.length - 1; i++) {
      const last = [...scenes[i].querySelectorAll<HTMLElement>('.panel')].at(-1);
      const next = scenes[i + 1].querySelector<HTMLElement>('.panel');
      if (!last || !next) return;
      const gap = (last.getBoundingClientRect().bottom + next.getBoundingClientRect().top) / 2;
      measured.push((gap + scrollY - innerHeight / 2) / end);
    }
    edges = measured;
    span = (innerHeight * BLEND_SCREENS) / end;
    // The same step may now be other colours
    shownStep = Number.NaN;
    prepare();
  };
  // Each blend's colours worked out ahead, while the page is idle (WEBSITE 35): pushing a mix's
  // text to AA is a search, too slow for a frame on a slow phone. One boundary per idle moment, so
  // it never becomes a long task as the page loads; none where nothing blends (a phone, WEBSITE 36)
  let preparing = 0;
  const prepare = () => {
    if (preparing || discreteNow()) return;
    let next = 0;
    const run = () => {
      preparing = 0;
      const edge = edges[next++];
      if (edge === undefined) return;
      for (let k = 0; k <= 32; k++) {
        const { tokens } = stageOf(edge - span / 2 + (span * k) / 32, theme(), edges, span);
        if (!cache.has(tokens)) cache.set(tokens, stageVars(tokens));
      }
      if (next < edges.length) schedule();
    };
    const schedule = () =>
      (preparing =
        'requestIdleCallback' in window
          ? requestIdleCallback(run, { timeout: 3000 })
          : Number(setTimeout(run, 500)));
    schedule();
  };
  measure();
  const sized = new ResizeObserver(measure);
  if (page) sized.observe(page);
  addEventListener('resize', measure, { signal });

  const apply = (progress: number) => {
    const p = Math.max(0, Math.min(1, progress));
    // Each theme has its own palettes (WEBSITE 31): its steps are counted apart. A phone: the
    // stage it is in, never a blend
    const mode = theme();
    const { key, tokens } = stageOf(p, mode, edges, discreteNow() ? 0 : span);
    const step = key + (mode === 'dark' ? 10_000 : 0);
    if (step === shownStep) return;
    shownStep = step;
    // Inside a stage it is the same object: nothing to write
    if (tokens === shown) return;
    shown = tokens;
    vars = cache.get(tokens);
    if (!vars) cache.set(tokens, (vars = stageVars(tokens)));
    for (const el of [...fixed, ...onScreen]) write(el);
    // Light or dark ground: the header's logo follows (src/app/chrome.css)
    const tone = luminance(tokens.surface.slice(0, 7)) > 0.3 ? 'light' : 'dark';
    if (root.dataset.tone !== tone) root.dataset.tone = tone;
  };
  root.dataset.stages = 'live';
  signal.addEventListener('abort', () => {
    seen.disconnect();
    sized.disconnect();
    delete root.dataset.stages;
    delete root.dataset.tone;
    const names = shown ? Object.keys(stageVars(shown)) : [];
    for (const el of [...fixed, ...groups]) for (const name of names) el.style.removeProperty(name);
  });
  return apply;
}
