import {
  frameAt,
  frameFormat,
  frameUrl,
  heldKey,
  journey,
  loading,
  pairWindow,
  sceneAt,
  sharpWalk,
  type Sequence,
  type Shape,
} from '@/config/journey.config';
import { walkPacks } from '@/config/walk-pack';

import {
  apart,
  blend,
  bracket,
  frameList,
  merge,
  nearest,
  outward,
  spacingOf,
  strideFor,
  wanted,
} from './walk-frames';

export { blend, frameList, nearest, strideFor, wanted };

/** Notes that this visit held a set whole: the next has no intro (journey.config.ts, heldKey). */
function remember({ sequence, stride }: { sequence: Sequence; stride: number }) {
  try {
    localStorage.setItem(heldKey(sequence, stride), '1');
  } catch {
    // Private windows, storage off: the gate shows again next time
  }
}

/**
 * Whether the page is drawn without a graphics card (SwiftShader, llvmpipe: a virtual machine, a
 * remote desktop, a blocked driver): the walk then starts light (WEBSITE 26). A page can force it
 * either way with localStorage `walk-quality` (`full` or `light`), as the tests do.
 */
export function softwareRendering() {
  try {
    const forced = localStorage.getItem('walk-quality');
    if (forced === 'full') return false;
    if (forced === 'light') return true;
    const gl = document.createElement('canvas').getContext('webgl');
    const info = gl?.getExtension('WEBGL_debug_renderer_info');
    const renderer = info ? String(gl!.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return /swiftshader|llvmpipe|software|basic render/i.test(renderer);
  } catch {
    return false;
  }
}

/** How long level 1's file comes before the line is judged too slow for it (WEBSITE 30). */
const SLOW_AFTER = 1500;

/** A one-pixel AVIF: decoded, the browser takes the walk's AVIF frames (WEBSITE 29). */
const AVIF =
  'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAAB0AAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAIAAAACAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQ0MAAAAABNjb2xybmNseAACAAIAAYAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACVtZGF0EgAKCBgANogQEAwgMg8f8D///8WfhwB8+ErK42A=';

/** Chooses the walk's file format before it starts: AVIF where it decodes, else WebP. */
export async function chooseFormat() {
  // Forced either way with localStorage `walk-format` (`webp` or `avif`), as the tests do
  let forced: string | null = null;
  try {
    forced = localStorage.getItem('walk-format');
  } catch {}
  if (forced === 'webp' || forced === 'avif') {
    frameFormat.avif = forced === 'avif';
    return;
  }
  try {
    const image = new Image();
    image.src = AVIF;
    await image.decode();
    frameFormat.avif = image.naturalWidth > 0;
  } catch {
    frameFormat.avif = false;
  }
}

type Connection = { saveData?: boolean; effectiveType?: string; downlink?: number };
const connectionOf = () => (navigator as Navigator & { connection?: Connection }).connection;

/** A level forced with localStorage `walk-level` (0, 1 or 2), as the tests and the measures do. */
function forcedLevel() {
  try {
    const forced = localStorage.getItem('walk-level');
    return forced === '0' || forced === '1' || forced === '2' ? Number(forced) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The walk's level to start at (WEBSITE 30): 0, the drawing, no photo (to save data, on 2G, on a
 * line the browser puts under `loading.drawingMbps`: the page's first script says so on <html
 * data-walk-level>; on a software renderer); else 1. Level 2 comes later, once level 1's file has
 * shown how fast the line is (see `sharpAllowed`). Reduced motion never runs the motion code: CSS
 * shows the still drawing.
 */
export function chooseLevel(): 0 | 1 {
  const forced = forcedLevel();
  if (forced !== undefined) return forced === 0 ? 0 : 1;
  if (document.documentElement.dataset.walkLevel === '0') return 0;
  const connection = connectionOf();
  if (connection?.saveData || /^(slow-2g|2g)$/.test(connection?.effectiveType ?? '')) return 0;
  if (connection?.downlink && connection.downlink < loading.drawingMbps) return 0;
  return softwareRendering() ? 0 : 1;
}

/** Where a visit notes how fast its line carried level 1's file, for the next (Mbit/s). */
const RATE_KEY = 'walk-mbps';

/**
 * Whether level 2 may follow level 1 (WEBSITE 30): a computer, AVIF, and a line measured at
 * `loading.sharpMbps` or more (this visit's level 1 file, else the last visit's).
 */
export function sharpAllowed(phone: boolean, mbps: number | undefined) {
  const forced = forcedLevel();
  if (forced !== undefined) return forced === 2 && frameFormat.avif;
  if (phone || !frameFormat.avif || connectionOf()?.saveData) return false;
  let rate = mbps;
  try {
    rate ??= Number(localStorage.getItem(RATE_KEY)) || undefined;
  } catch {}
  return rate !== undefined && rate >= loading.sharpMbps;
}

const idle = (run: () => void) => {
  if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 1000 });
  else setTimeout(run, 100);
};

/** A frame, decoded. */
type Frame = {
  source: CanvasImageSource;
  width: number;
  height: number;
  close?: () => void;
  /** From level 2's set (WEBSITE 30). */
  sharp?: boolean;
};

/** Decodes a frame on the page, where there is no worker: the browser still decodes off-thread. */
async function decodeHere(url: string): Promise<Frame> {
  const image = new Image();
  image.src = url;
  await image.decode();
  return { source: image, width: image.naturalWidth, height: image.naturalHeight };
}

const fromBitmap = (bitmap: ImageBitmap): Frame => ({
  source: bitmap,
  width: bitmap.width,
  height: bitmap.height,
  close: () => bitmap.close(),
});

/**
 * Fetches, keeps and decodes frames in a worker (src/motion/frames.worker.ts): the page only
 * receives whole bitmaps. Without workers or createImageBitmap, or if the worker cannot start, the
 * frames are decoded here instead, and nothing is fetched ahead.
 */
function frameDecoder(onStored: (count: number, urls: string[]) => void, signal: AbortSignal) {
  const waiting = new Map<
    number,
    { url: string; resolve: (frame: Frame) => void; reject: () => void }
  >();
  let worker: Worker | undefined;
  let next = 0;
  try {
    if ('createImageBitmap' in window && 'Worker' in window) {
      worker = new Worker(new URL('./frames.worker.ts', import.meta.url), { type: 'module' });
      worker.postMessage({ type: 'cache', name: loading.cache });
    }
  } catch {
    worker = undefined;
  }
  worker?.addEventListener(
    'message',
    ({
      data,
    }: MessageEvent<
      | { type: 'decoded'; id: number; bitmap?: ImageBitmap }
      | { type: 'stored'; count: number; urls: string[] }
    >) => {
      if (data.type === 'stored') return onStored(data.count, data.urls);
      const job = waiting.get(data.id);
      waiting.delete(data.id);
      if (!job) return data.bitmap?.close();
      if (data.bitmap) job.resolve(fromBitmap(data.bitmap));
      else job.reject();
    },
  );
  worker?.addEventListener('error', () => {
    worker?.terminate();
    worker = undefined;
    for (const { url, resolve, reject } of waiting.values()) decodeHere(url).then(resolve, reject);
    waiting.clear();
  });
  return {
    decode(url: string, width?: number): Promise<Frame> {
      if (!worker) return decodeHere(url);
      const id = next++;
      return new Promise((resolve, reject) => {
        waiting.set(id, { url, resolve, reject });
        worker!.postMessage({ type: 'decode', id, url, width });
      });
    },
    /** While the page scrolls the background list waits (WEBSITE 26). */
    pause(on: boolean) {
      worker?.postMessage({ type: 'pause', on });
    },
    /** The files to have, in order, fetched in the background. */
    fetch(urls: string[], parallel: number, near: string[] = []) {
      worker?.postMessage({ type: 'fetch', urls, parallel, near });
    },
    /** Only the frames near the walk, nearest first (while the page moves). */
    near(urls: string[]) {
      worker?.postMessage({ type: 'near', urls });
    },
    /**
     * Several frames in one file (src/config/walk-pack.ts), fetched here, where it can start before
     * the worker's own code is in: each frame goes to the worker as its bytes come in, kept under
     * its own address. Not when most of them are in the cache already. It measures the line as the
     * file comes (WEBSITE 30): slower than `loading.drawingMbps` over its first `SLOW_AFTER` ms,
     * `onSlow` decides (the drawing takes over: the file stops). Resolves to the line's speed, in
     * Mbit/s, once the whole file is in (undefined if it was not fetched or did not finish).
     */
    async pack(
      url: string,
      files: { url: string; size: number }[],
      { priority = 'high', onSlow }: { priority?: 'high' | 'low'; onSlow?: () => boolean } = {},
    ): Promise<number | undefined> {
      if (!worker) return;
      const urls = files.map((file) => file.url);
      worker.postMessage({ type: 'expect', urls });
      let next = 0;
      try {
        const store = await caches.open(loading.cache);
        const kept = await Promise.all(urls.map((one) => store.match(one)));
        if (kept.filter(Boolean).length > urls.length / 2) throw new Error('held');
      } catch (error) {
        if ((error as Error).message === 'held') {
          worker?.postMessage({ type: 'drop', urls });
          return;
        }
      }
      try {
        const response = await fetch(url, { priority } as RequestInit);
        if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
        const reader = response.body.getReader() as ReadableStreamDefaultReader<
          Uint8Array<ArrayBuffer>
        >;
        let parts: BlobPart[] = [];
        let partsFrom = 0;
        let received = 0;
        let start = 0;
        /** From the first bytes: the wait for the server is no part of the line's speed. */
        let firstAt = 0;
        let judged = false;
        const rate = () => (received * 8) / Math.max(1, performance.now() - firstAt) / 1000;
        for (;;) {
          const { done, value } = await reader.read();
          if (value) {
            parts.push(value);
            if (!received) firstAt = performance.now();
            received += value.length;
          }
          // Slow: the drawing instead (level 0), the rest of the file not taken
          if (!judged && !done && received && performance.now() - firstAt >= SLOW_AFTER) {
            judged = true;
            if (rate() < loading.drawingMbps && onSlow?.()) {
              void reader.cancel();
              return;
            }
          }
          // Every frame whose bytes are all in
          while (next < files.length && start + files[next].size <= received) {
            const { url: frame, size } = files[next];
            const all = new Blob(parts);
            const type = /\.avif\?/.test(frame) ? 'image/avif' : 'image/webp';
            const blob = all.slice(start - partsFrom, start - partsFrom + size, type);
            start += size;
            next++;
            worker?.postMessage({ type: 'put', url: frame, blob });
            // What is left of the file from here on
            parts = [all.slice(start - partsFrom)];
            partsFrom = start;
          }
          if (done || signal.aborted) break;
        }
        if (next < files.length && !signal.aborted) throw new Error('short');
        // The whole file: how fast it came, the first bytes' share left out
        return received > files[0].size ? rate() : undefined;
      } catch {
        worker?.postMessage({ type: 'drop', urls: urls.slice(next) });
      }
    },
    stop() {
      worker?.terminate();
      waiting.clear();
    },
    /** Whether files are fetched ahead (a worker runs). */
    get fetches() {
      return Boolean(worker);
    },
  };
}

/** Which sequence a screen gets. */
export const shapeFor = (width: number, height: number, hasPortrait: boolean): Shape =>
  // A phone held upright (WEBSITE 28); tablets and computers keep the landscape walk
  hasPortrait && width < loading.phoneWidth && height > width ? 'portrait' : 'landscape';

/**
 * A sequence: the frames it can show (its set at its stride, and those of tier 2 already held;
 * while a first visit's set is still coming, only the frames held), those decoded and those on
 * their way.
 */
type Reel = {
  sequence: Sequence;
  stride: number;
  all: number[];
  /** The set at its stride (tier 1, level 1) and level 2's frames (tier 2, WEBSITE 30). */
  tier1: number[];
  tier2: number[];
  /** Positions whose level 2 frame failed: their level 1 frame stays. */
  dull: Set<number>;
  /** The frames of each tier the worker holds. */
  held1: Set<number>;
  held2: Set<number>;
  /** Tier 2 asked for (once the set is held). */
  askedTwo: boolean;
  byUrl: Map<string, { tier: 1 | 2; at: number }>;
  images: Map<number, Frame>;
  pending: Set<number>;
  /** Frames that failed: not asked for again; their neighbours stand in. */
  broken: Set<number>;
};

/** The walk, for the scroll to drive: src/motion/rich.ts ties it to ScrollTrigger and Lenis. */
export type Walk = {
  /**
   * Shows the walk at `progress` (0 to 1). `resting`: it has stopped there, so it shows the nearest
   * frame alone rather than two blended.
   */
  seek(progress: number, resting?: boolean): void;
  /** Where it is now, 0 to 1. */
  progress(): number;
  /** One frame of the set's 381 (whatever is in use), in progress (0 to 1). */
  frame(): number;
  /**
   * One step of the list in use, in progress: an in-between frame once tier 2 is in, else a frame
   * of the set at its stride. The walk moves a few of these a screen frame at most.
   */
  step(): number;
  /**
   * How far from `from` toward `to` (progress) the picture can go on decoded frames alone: `to` if
   * the frames either side of it are decoded, else the furthest decoded frame of the list on the
   * way, else `from` (it waits).
   */
  reach(from: number, to: number): number;
  /**
   * Of the intro's frames (every `loading.introEvery`-th of the set and those round the walk), how
   * many the worker holds; whether the frames round the walk are decoded.
   */
  held(): { held: number; total: number; ready: boolean };
  /**
   * The first visit (src/motion/walk-gate.ts): the intro's frames are fetched now, first, then the
   * rest of the set and tier 2; until the set is whole the walk shows only the frames held, so it
   * never waits on the network.
   */
  fetchNow(): void;
  /** Whether this browser held the whole set on an earlier visit (in its Cache API). */
  known(): boolean;
  /** Where the walk ends: the scroll position of its last frame. */
  end(): number;
  /** Whether the exact frames for `progress` are decoded (it can be shown as it is). */
  has(progress: number): boolean;
  /**
   * The walk at `progress` without its exact frames (a fast scroll, a jump, WEBSITE 26): the
   * nearest of the decoded frames and the thumbnail track, while the exact ones are decoded.
   */
  glance(progress: number): void;
  /**
   * How much the walk does (src/motion/walk-scroll.ts, the quality governor): 0 all; 1 without
   * level 2's frames (WEBSITE 30); 2 without blending (a cut between frames); 3 at half resolution
   * too; 4 the drawing instead, for good (level 0).
   */
  quality(level?: number): number;
};

/**
 * Loads the image sequence and draws it where it is told to: the walk has no loop or scroll
 * listener of its own, so it moves in the same frame as the page. On any failure the still
 * pictures take over.
 */
export function startWalk(
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
  /**
   * Level 0, the drawing (WEBSITE 28, 30): when the set fails, the line is too slow for level 1's
   * file, or the frames too slow to draw.
   */
  fallback?: () => void,
): Walk | undefined {
  const root = document.documentElement;
  const page = canvas.parentElement!;
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) {
    root.dataset.journey = 'off';
    return;
  }
  // The frames are drawn at their own size (CSS scales the canvas on the compositor): the best
  // filter, should a frame ever be drawn scaled (a turn to a set of another size)
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  const connection = connectionOf();
  const saveData = Boolean(connection?.saveData);
  /** Below 4G: the thinned set, as on a phone. */
  const slow = ['slow-2g', '2g', '3g'].includes(connection?.effectiveType ?? '');
  /** Level 2 on (WEBSITE 30): a computer's line measured fast enough (see `sharpAllowed`). */
  let sharp = false;
  /** Level 0 took over (a slow line, frames too slow to draw): the walk draws nothing more. */
  let off = false;
  /** Level 1's file is on its way or in (it is asked for once). */
  let packed = false;
  /** The intro waits on the first part of level 1's file (else on the frames round the walk). */
  let fromPack = false;
  /** Until the first window round the walk is in, it is decoded a few at a time when quiet. */
  let warmed = false;
  let quiet = false;
  /** Nothing is fetched until the page has loaded and painted (see `afterPaint` below). */
  let started = false;
  /** A first visit's set still coming: the walk shows the frames held (see `listOf`). */
  let filling = false;
  /** The intro's frames all held: the rest of the set is fetched. */
  let introIn = false;
  /** The frame the kept window was last centred on, which way and how fast the walk was going. */
  let centre = -Infinity;
  let direction = 0;
  let speed = 0;
  let last = NaN;
  /** Where the background list was last ordered from. */
  let fetchedFrom = -Infinity;
  /** Where the whole background list was last ordered from (fetchedFrom: the near list too). */
  let orderedFrom = -Infinity;
  /** Only the near list was sent since (while moving): the whole list again once still. */
  let nearSent = false;
  /** Both are kept, so turning the phone back loads nothing twice. */
  const reels = new Map<Shape, Reel>();
  let hasPortrait = canvas.dataset.portrait !== undefined;
  /** The sequence for this screen, and the one on show: the old one, until the new one starts. */
  let reel: Reel;
  let shown: Reel;
  const gapEls = [...document.querySelectorAll<HTMLElement>('[data-walk-gap]')];
  /**
   * Where the walk ends, in px of scroll. Read every frame (the scroll's speed limit, src/motion/
   * smooth.ts), so measured only when the page or the window changes size: a read of offsetTop
   * after any change forces the browser to lay the page out there and then (WEBSITE 25).
   */
  let endAt = 1;
  const measureEnd = () => {
    endAt = Math.max(1, page.offsetTop + page.offsetHeight - innerHeight);
  };
  measureEnd();
  const end = () => endAt;
  const sized = new ResizeObserver(measureEnd);
  sized.observe(page);
  /** Along the walk, 0 to 1: until the scroll drives it, where the page was opened. */
  let position = Math.min(1, Math.max(0, scrollY / end()));
  let resting = true;
  const decoder = frameDecoder(stored, signal);
  /**
   * The thumbnail track (WEBSITE 26): every `introEvery`-th frame of the landscape set at 480 px
   * (about 0.5 MB each, 34 MB in all), decoded when the page is still. What a fast scroll or a jump
   * shows until the exact frames are in.
   */
  const thumbs = new Map<number, Frame>();
  const thumbing = new Set<number>();
  /**
   * The page moving: the background list waits (the network is the walk's). Tier 2 is still
   * decoded: without its in-between frames the walk would step (WEBSITE 27).
   */
  let moving = false;
  let stillTimer = 0;
  /** The quality governor's level (see Walk.quality): 0 all, 1 without level 2's frames, ... */
  let level = 0;

  /**
   * Files the worker has come to hold: level 2's frames join the walk as they arrive (in between
   * level 1's, or in place of one), and once level 1's set is whole, level 2 is asked for.
   */
  function stored(count: number, urls: string[]) {
    canvas.dataset.stored = String(count);
    for (const one of reels.values()) {
      let grew = false;
      for (const url of urls) {
        const found = one.byUrl.get(url);
        if (!found) continue;
        const held = found.tier === 1 ? one.held1 : one.held2;
        if (held.has(found.at)) continue;
        held.add(found.at);
        // A frame of the set only changes the list while the list is the frames held
        if (found.tier === 2 || filling) grew = true;
      }
      const whole = one.held1.size === one.tier1.length;
      if (grew) {
        one.all = listOf(one);
        // New frames round the walk: decode them (the walk may be waiting on one)
        if (one === reel) {
          markReady(one);
          pump(one);
        }
      }
      if (one === reel) {
        canvas.dataset.dense = String(one.held2.size);
        // Their bytes are here: the thumbnail track, when the page is still
        if (thumbs.size < thumbList(one).length) idle(loadThumbs);
        // The intro's frames are in: now the rest of the set
        if (filling && !introIn && introSet(one).every((i) => one.held1.has(i))) {
          introIn = true;
          fetchAll(one);
        }
        // Held whole: a later visit finds it in the Cache API and has no intro
        if (whole) remember(one);
        // Level 1 is held: now level 2, from where the walk is
        if (one.tier2.length && whole && !one.askedTwo) {
          one.askedTwo = true;
          fetchAll(one);
        }
      }
    }
  }

  /** Level 2's frames on show: on, and the quality governor has not stepped down. */
  const sharpShown = () => sharp && level < 1;

  /**
   * The frames a reel can show: its set and level 2's frames held between them; on a first visit,
   * until the set is whole, only the frames of it held, so the walk moves on what is here (thinner
   * where the rest has not come yet) and never waits on the network.
   */
  function listOf(one: Reel) {
    const base =
      !filling || one.held1.size === one.tier1.length
        ? one.tier1
        : [...one.held1].sort((a, b) => a - b);
    if (!sharpShown() || !one.held2.size) return base;
    const inSet = new Set(one.tier1);
    return merge(
      base,
      [...one.held2].filter((i) => !inSet.has(i)).sort((a, b) => a - b),
    );
  }

  /** The file a position is decoded from: level 2's where it is held and shown, else level 1's. */
  const sharpAt = (one: Reel, i: number) => sharpShown() && one.held2.has(i) && !one.dull.has(i);
  const urlOf = (one: Reel, i: number) =>
    sharpAt(one, i) ? frameUrl(sharpWalk, i) : frameUrl(one.sequence, i);

  /** Every `loading.introEvery`-th frame of the set: the thumbnail track (a computer). */
  const thumbList = (one: Reel) =>
    one.tier1.filter((i) => i % loading.introEvery === 0 || i === one.tier1[one.tier1.length - 1]);

  /** Level 1's file for a reel (src/config/walk-pack.ts). */
  const packOf = (one: Reel) =>
    walkPacks[one.sequence === journey.portrait ? 'light-portrait' : 'light'];

  /**
   * The intro's frames: the first part of level 1's file (every twelfth frame, then the first
   * scene); without the file (the page opened further down), every `loading.introEvery`-th of the
   * set and those round the walk.
   */
  function introSet(one: Reel) {
    if (fromPack) {
      const pack = packOf(one);
      return pack.frames.slice(0, pack.intro) as number[];
    }
    const at = frameOf(one);
    const last = one.tier1[one.tier1.length - 1];
    return one.tier1.filter(
      (i) => i % loading.introEvery === 0 || i === last || Math.abs(i - at) <= loading.introWindow,
    );
  }

  /** What is on the canvas: the set, its two frames and the fade in 255ths (the finest shown). */
  let drawn = '';
  /** The decoded frames on the canvas now. */
  const onShow = new Set<number>();
  /** A phone: its first frame is drawn on the canvas at once (below). */
  const narrow = matchMedia('(max-width: 47.99rem)');

  /**
   * Never a cut in one jump: two neighbouring frames of every frame (level 2) at least a short
   * crossfade (`loading.softGap` of the way either side of the middle); two of level 1's, every
   * second frame apart or further while its file still comes, `loading.lightFade` (WEBSITE 30:
   * softness, never a step).
   */
  function soften(window: number, span: number) {
    if (span > 1.5) return Math.max(window, loading.lightFade);
    return span > 0.99 && span < 1.01 ? Math.max(window, loading.softGap) : window;
  }

  /** A frame being replaced by its level 2 one where it is on show: it fades out (WEBSITE 30). */
  let fading: { i: number; old: Frame; start: number } | undefined;
  function fadeOut(i: number, old: Frame) {
    fading?.old.close?.();
    fading = { i, old, start: performance.now() };
    const step = () => {
      if (!fading || signal.aborted || off) return;
      drawn = '';
      if (performance.now() - fading.start >= loading.sharpFade) {
        fading.old.close?.();
        fading = undefined;
        draw();
        return;
      }
      draw();
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /**
   * Sizes the canvas for a frame (half in light mode); whether it changed. With level 2 on, at its
   * size: level 1's frames are drawn up to it until theirs come (WEBSITE 30).
   */
  function size(frame: Frame) {
    const scale = level >= 3 ? 0.5 : 1;
    const base = shown.sequence === journey.landscape && sharpShown() ? sharpWalk : frame;
    const [w, h] = [Math.round(base.width * scale), Math.round(base.height * scale)];
    if (canvas.width === w && canvas.height === h) return false;
    canvas.width = w;
    canvas.height = h;
    return true;
  }

  /** A frame over the whole canvas. The canvas is the frames' own size: CSS scales it. */
  function paint(frame: Frame, alpha: number) {
    context!.globalAlpha = alpha;
    context!.drawImage(frame.source, 0, 0, canvas.width, canvas.height);
  }

  /** Sets an attribute only when it changes: a write to <html> would restyle the page. */
  function mark(el: HTMLElement, key: string, value: string) {
    if (el.dataset[key] !== value) el.dataset[key] = value;
  }

  /**
   * The two frames around the position, the next one fading in by how far along it is, over a
   * window that narrows the more the picture moves between them (src/config/journey.config.ts,
   * `pairWindow`). At rest, the nearest alone. Nothing is drawn when the picture would be the same,
   * and one frame alone is one draw.
   */
  function draw() {
    if (off) return;
    if (reel.images.size) shown = reel;
    const { sequence, images } = shown;
    const at = position * (sequence.count - 1);
    let mix = blend(
      images.keys(),
      at,
      resting || level >= 2 ? 0 : (from, to) => soften(pairWindow(sequence, from, to), to - from),
    );
    if (!mix) return;
    // Never across a frame of the set between the two, decoded or not, but for one not decoded yet
    // (WEBSITE 29, 30: level 2's between level 1's): the two either side blend over it; else the
    // nearest alone
    if (mix.from !== mix.to && mix.to - mix.from > 2.01 && apart(shown.all, mix.from, mix.to)) {
      const only = at - mix.from <= mix.to - at ? mix.from : mix.to;
      mix = { from: only, to: only, alpha: 0 };
    }
    const below = images.get(mix.from)!;
    // Sized to the frames, not the screen: a turn or a resize redraws nothing. Never more than the
    // frame itself (960 x 540, under the shown size x 1.5 everywhere); half that in light mode
    if (size(below)) drawn = '';
    delete canvas.dataset.thumb;
    const fade = Math.round(mix.alpha * 255);
    // The set as well: turning the phone swaps it for one with the same frame numbers.
    const key = `${sequence.path} ${mix.from} ${mix.to} ${fade}`;
    if (key !== drawn) {
      drawn = key;
      onShow.clear();
      onShow.add(mix.from).add(mix.to);
      if (fade === 255) paint(images.get(mix.to)!, 1);
      else {
        paint(below, 1);
        if (fade > 0) paint(images.get(mix.to)!, fade / 255);
      }
      // A level 1 frame on show that its level 2 one has just replaced: over it, fading out
      if (fading && (fading.i === mix.from || fading.i === mix.to)) {
        const share = mix.from === mix.to ? 1 : fading.i === mix.from ? 1 - mix.alpha : mix.alpha;
        const t = Math.min(1, (performance.now() - fading.start) / loading.sharpFade);
        if (share * (1 - t) > 0.004) paint(fading.old, share * (1 - t));
      }
      context!.globalAlpha = 1;
      // The blend: the tests read it.
      canvas.dataset.blend = `${mix.from} ${mix.to} ${mix.alpha.toFixed(3)}`;
    }
    // Where the walk is, in frames; the frame mostly on show, the set, and the part of the walk.
    canvas.dataset.at = (position * (sequence.count - 1)).toFixed(3);
    mark(canvas, 'frame', String(nearest(images.keys(), frameAt(sequence, position))));
    mark(canvas, 'shape', sequence === journey.portrait ? 'portrait' : 'landscape');
    // The level on show (WEBSITE 30), and whether the frame mostly on show is level 2's
    mark(canvas, 'level', sharpShown() ? '2' : '1');
    mark(canvas, 'sharp', images.get(fade > 127 ? mix.to : mix.from)?.sharp ? '1' : '0');
    mark(root, 'scene', sceneAt(position));
  }

  /** Where the walk is on a reel, in frames. */
  const frameOf = (from: Reel) => position * (from.sequence.count - 1);
  /** Narrower where tier 2 makes the frames denser than the set's stride: as many stay decoded. */
  const want = (from: Reel) =>
    wanted(
      from.all,
      frameOf(from),
      direction,
      speed,
      Math.min(1, spacingOf(from.all) / from.stride) *
        (from.sequence === journey.portrait ? loading.phoneScale : 1),
    );

  /**
   * At most this many decoded or on their way: `loading.decodedBytes` of the largest frames in use
   * (WEBSITE 30: under 100 MB with the thumbnails), fewer on a phone (WEBSITE 28: iOS Safari).
   */
  const cap = (from: Reel) => {
    const big = from.sequence === journey.landscape && sharp ? sharpWalk : from.sequence;
    const most = Math.floor(loading.decodedBytes / (big.width * big.height * 4));
    return from.sequence === journey.portrait ? Math.min(loading.phoneMaxDecoded, most) : most;
  };

  /** Says, for the tests, whether every frame around the walk's position is in. */
  function markReady(from: Reel) {
    // As many as may be held decoded, the nearest first (cap)
    const at = frameOf(from);
    const list = want(from)
      .sort((a, b) => Math.abs(a - at) - Math.abs(b - at))
      .slice(0, cap(from));
    const missing = list.some((i) => !from.images.has(i) && !from.broken.has(i));
    canvas.dataset.cap = String(cap(from));
    mark(canvas, 'ready', missing ? 'false' : 'true');
    canvas.dataset.loaded = String(from.images.size);
    canvas.dataset.decoded = String(from.images.size + from.pending.size);
    canvas.dataset.wanted = String(list.length);
  }

  /**
   * The frames still to decode around the position: the nearest first, the anchors after. Moving
   * fast, nearest to where the walk will be when they arrive, a few screen frames on.
   */
  function toLoad(from: Reel) {
    const at = frameOf(from) + (speed > from.stride ? direction * speed * 4 : 0);
    const close = (i: number) => Math.abs(i - at) <= loading.window;
    // While the page moves, the frames of the set before level 2's between them (WEBSITE 29): the
    // walk moves on through those, and level 2 fills in behind as the lanes allow
    const between = (i: number) => (moving && i % from.stride !== 0 ? 1 : 0);
    // A level 1 frame decoded whose level 2 one is held: decoded again from that, when still
    // (WEBSITE 30), after every frame missing
    const dull = (i: number) => (from.images.has(i) ? 1 : 0);
    return want(from)
      .filter(
        (i) =>
          (!from.images.has(i) || (!moving && sharpAt(from, i) && !from.images.get(i)!.sharp)) &&
          !from.pending.has(i) &&
          !from.broken.has(i),
      )
      .sort(
        (a, b) =>
          dull(a) - dull(b) ||
          between(a) - between(b) ||
          Number(close(b)) - Number(close(a)) ||
          Math.abs(a - at) - Math.abs(b - at),
      );
  }

  /**
   * Room for one more decoded frame (WEBSITE 25): never more than `cap` held or on
   * their way, those the walk waits on included (WEBSITE 30: under 100 MB). When full, the frame
   * furthest from the walk makes way, if it is further than this one; the two on show never do.
   */
  function makeRoom(from: Reel, i: number) {
    if (from.images.size + from.pending.size < cap(from)) return true;
    const at = frameOf(from);
    const kept = new Set(want(from));
    // A frame no longer wanted makes way first, then the furthest of the rest
    let far: number | undefined;
    let farKept = true;
    for (const k of from.images.keys()) {
      if (Math.abs(k - at) <= from.stride) continue;
      const isKept = kept.has(k);
      const further = far === undefined || Math.abs(k - at) > Math.abs(far - at);
      if ((farKept && !isKept) || (isKept === farKept && further)) {
        far = k;
        farKept = isKept;
      }
    }
    if (far === undefined || (farKept && Math.abs(far - at) <= Math.abs(i - at))) return false;
    from.images.get(far)!.close?.();
    from.images.delete(far);
    return true;
  }

  async function load(from: Reel, i: number) {
    // A frame decoded again from level 2's file takes no more room
    if (!from.images.has(i) && !makeRoom(from, i)) return;
    from.pending.add(i);
    const isSharp = sharpAt(from, i);
    let frame: Frame | undefined;
    try {
      frame = await decoder.decode(urlOf(from, i));
      frame.sharp = isSharp;
    } catch {
      // The frames either side stand in.
    } finally {
      from.pending.delete(i);
    }
    if (!frame) {
      // Level 2's file failed: level 1's stays, or is decoded instead
      if (isSharp) {
        from.dull.add(i);
        return pump(from);
      }
      from.broken.add(i);
      return failed(from);
    }
    if (signal.aborted || off) return frame.close?.();
    // Left behind while it was on its way: not needed now
    if (!want(from).includes(i)) frame.close?.();
    else {
      const before = from.images.get(i);
      from.images.set(i, frame);
      // Its level 1 frame: faded out where it is on show (no pop), else let go
      if (before) {
        if (from === shown && onShow.has(i)) fadeOut(i, before);
        else before.close?.();
      }
      // Drawn only if it is one of the two on show, or the first: the rest wait for the scroll.
      if (from === reel && (from.images.size === 1 || Math.abs(i - frameOf(from)) <= from.stride)) {
        draw();
      }
    }
    if (from === reel) markReady(from);
    pump(from);
  }

  /**
   * Level 0 (WEBSITE 30): the drawing takes over the canvas (a slow line, a set that does not load,
   * frames too slow to draw), and the walk lets go of everything.
   */
  function toDrawing() {
    if (off || !fallback) return false;
    off = true;
    decoder.stop();
    fading?.old.close?.();
    fading = undefined;
    for (const one of reels.values()) {
      for (const frame of one.images.values()) frame.close?.();
      one.images.clear();
    }
    for (const frame of thumbs.values()) frame.close?.();
    thumbs.clear();
    root.dataset.walkLevel = '0';
    canvas.dataset.level = '0';
    fallback();
    return true;
  }

  /** No frame of a set came in: the portrait set gives way to the landscape one, which to stills. */
  function failed(from: Reel) {
    if (from.images.size || from.pending.size || toLoad(from).length) return pump(from);
    // The drawing takes over (a phone never falls back to the landscape set)
    if (toDrawing()) return;
    if (from.sequence !== journey.portrait) {
      root.dataset.journey = 'off';
      return;
    }
    hasPortrait = false;
    pick();
  }

  /**
   * Keeps `loading.decoders` frames decoding, the nearest first. Until the first window is in (and
   * the walk has not moved), `loading.firstDecoders` at a time, each batch in a quiet moment, so the
   * page's own first work never waits behind them (WEBSITE 23: Lighthouse).
   */
  function pump(from: Reel) {
    if (!started || signal.aborted || off || from !== reel) return;
    if (!warmed && canvas.dataset.ready === 'true' && from.images.size) warmed = true;
    if (warmed && sharpWaits) {
      sharpWaits = false;
      sharpen();
    }
    if (!warmed) {
      if (quiet) return;
      quiet = true;
      idle(() => {
        quiet = false;
        if (signal.aborted || from !== reel) return;
        const room = Math.max(0, loading.firstDecoders - from.pending.size);
        for (const i of toLoad(from).slice(0, room)) void load(from, i);
      });
      return;
    }
    // Fewer at once while the page moves: each new frame's first draw is a 2 MB upload to the
    // graphics card, and a burst of them holds up a screen frame (WEBSITE 27)
    // (one on a phone: its uploads cost a slower processor more)
    const lanes = moving ? (from.sequence === journey.portrait ? 1 : 2) : loading.decoders;
    for (const i of toLoad(from).slice(0, Math.max(0, lanes - from.pending.size))) {
      void load(from, i);
    }
  }

  /**
   * The files of the set to fetch in the background, from where the walk is outward; once they are
   * all held, level 2's the same way (WEBSITE 30). Not when saving data: only what the walk shows.
   */
  function fetchAll(from: Reel, nearOnly = false) {
    if (!started || saveData || off) return;
    const at = frameOf(from);
    fetchedFrom = at;
    const whole = from.held1.size === from.tier1.length;
    // A first visit: the intro's frames alone, those round the walk first, so nothing else takes
    // the connection from them; the rest once they are in (see `stored`)
    const intro = filling && !whole && !introIn ? outward(introSet(from), at) : [];
    // Then (WEBSITE 29) the frames of the set near where the walk is, more ahead of the way it goes
    // than behind; then the rest of the set; then level 2's, nearest first. While the page moves
    // only the near ones are fetched (frames.worker.ts), so a visitor who keeps scrolling is never
    // starved; level 2's only when it is still (idle time: they are an upgrade). A phone keeps its
    // own order (WEBSITE 28: nothing while moving)
    const phoneSet = from.sequence === journey.portrait;
    const two = from.askedTwo ? from.tier2 : [];
    const way = direction || 1;
    const close = (i: number) => {
      const d = (i - at) * way;
      return d >= -loading.nearBehind && d <= loading.nearAhead;
    };
    const near = intro.length
      ? intro
      : phoneSet
        ? []
        : // Ahead of the way it goes first, nearest first; then those behind
          from.tier1.filter(close).sort((i, j) => {
            const ahead = (k: number) => ((k - at) * way >= 0 ? 0 : 1000) + Math.abs(k - at);
            return ahead(i) - ahead(j);
          });
    if (nearOnly && !intro.length) {
      // Moving: the near frames not held yet, a short list (the page's work stays small)
      const missing = near.filter((i) => !from.held1.has(i));
      decoder.near(missing.map((i) => frameUrl(from.sequence, i)));
      nearSent = true;
      return;
    }
    orderedFrom = at;
    nearSent = false;
    const urls = (intro.length ? intro : [...near, ...outward(from.tier1, at)]).map((i) =>
      frameUrl(from.sequence, i),
    );
    if (!intro.length) urls.push(...outward(two, at).map((i) => frameUrl(sharpWalk, i)));
    // The intro waits on these: as many at once as the browser allows one server (HTTP/1.1)
    const parallel = intro.length
      ? loading.introFetchers
      : innerWidth < loading.phoneWidth
        ? loading.phoneFetchers
        : loading.fetchers;
    decoder.fetch(
      urls,
      parallel,
      near.map((i) => frameUrl(from.sequence, i)),
    );
  }

  /**
   * Level 1's set as one file (WEBSITE 30), from the top: the intro's part first. Not when the page
   * opens further down (the frames round it come one by one, nearest first), nor to save data. As
   * it comes it says how fast the line is: too slow, the drawing; fast enough on a computer, level 2
   * once level 1 is in.
   */
  function startPack() {
    if (packed || off || saveData || !decoder.fetches) return;
    packed = true;
    const one = reel;
    const phone = one.sequence === journey.portrait;
    if (frameOf(one) > loading.introWindow) {
      if (sharpAllowed(phone, undefined)) sharpen();
      return;
    }
    const pack = packOf(one);
    fromPack = true;
    // Until it is in, the walk moves on the frames held (it never waits on the file)
    filling = true;
    for (const each of reels.values()) each.all = listOf(each);
    const avif = frameFormat.avif && Boolean(one.sequence.avif);
    void decoder
      .pack(
        `${avif ? pack.avif : pack.webp}?v=${one.sequence.rev}`,
        pack.frames.map((i, n) => ({
          url: frameUrl(one.sequence, i),
          size: (avif ? pack.avifSizes : pack.webpSizes)[n],
        })),
        {
          priority: phone ? 'low' : 'high',
          onSlow: () => forcedLevel() === undefined && toDrawing(),
        },
      )
      .then((mbps) => {
        if (mbps !== undefined) {
          canvas.dataset.mbps = mbps.toFixed(1);
          try {
            localStorage.setItem(RATE_KEY, mbps.toFixed(1));
          } catch {}
        }
        if (!off && sharpAllowed(phone, mbps)) sharpen();
      });
  }

  /** Level 2 waits for the first window round the walk to be decoded: the intro's frames first. */
  let sharpWaits = false;

  /** Level 2 on (WEBSITE 30): its frames join the landscape reel, fetched once level 1 is held. */
  function sharpen() {
    if (sharp) return;
    if (!warmed) {
      sharpWaits = true;
      return;
    }
    sharp = true;
    const one = reels.get('landscape');
    if (!one) return;
    one.tier2 = frameList(sharpWalk);
    for (const at of one.tier2) one.byUrl.set(frameUrl(sharpWalk, at), { tier: 2, at });
    drawn = '';
    if (one.held1.size === one.tier1.length && !one.askedTwo) {
      one.askedTwo = true;
      fetchAll(one);
    }
  }

  /**
   * Keeps the window round the position: lets go of the frames it has left (their bitmaps
   * closed) and decodes those it has come to. Run as the walk moves, every few frames.
   */
  function follow() {
    if (!started) return;
    const from = reel;
    const at = frameOf(from);
    if (Math.abs(at - centre) < 4) return;
    // Which way it goes: the next frames are decoded in front of it
    direction = centre === -Infinity ? 0 : Math.sign(at - centre);
    // Under way: decoding at full pace from now
    if (centre !== -Infinity) warmed = true;
    centre = at;
    const keep = new Set(want(from));
    for (const [i, frame] of from.images) {
      // Never the frame on show: after a jump it stands until the new ones are in (WEBSITE 26)
      if (!keep.has(i) && !onShow.has(i)) {
        frame.close?.();
        from.images.delete(i);
      }
    }
    markReady(from);
    pump(from);
    // Far from where the background list was ordered: from here outward now (while the page moves,
    // only the frames near it: the whole list again once it is still)
    if (Math.abs(at - fetchedFrom) > loading.refetchEvery) fetchAll(from, moving);
  }

  /** Takes the sequence for this screen. */
  function pick() {
    const shape = shapeFor(innerWidth, innerHeight, hasPortrait);
    let next = reels.get(shape);
    if (!next) {
      const sequence = journey[shape];
      const phone = innerWidth < loading.phoneWidth;
      const stride = strideFor(sequence, { phone, saveData, slow });
      const tier1 = frameList(sequence, stride);
      // Level 2 on a computer whose line is fast enough (WEBSITE 30, `sharpen`)
      const tier2 = sharp && shape === 'landscape' ? frameList(sharpWalk) : [];
      const byUrl = new Map<string, { tier: 1 | 2; at: number }>();
      for (const at of tier1) byUrl.set(frameUrl(sequence, at), { tier: 1, at });
      for (const at of tier2) byUrl.set(frameUrl(sharpWalk, at), { tier: 2, at });
      next = {
        sequence,
        stride,
        all: tier1,
        tier1,
        tier2,
        held1: new Set(),
        held2: new Set(),
        askedTwo: false,
        dull: new Set(),
        byUrl,
        images: new Map(),
        pending: new Set(),
        broken: new Set(),
      };
      reels.set(shape, next);
    }
    if (next === reel) return;
    reel = next;
    shown ??= next;
    // Which set, as soon as it is chosen (the tests, and a phone's walk shows nothing until used)
    mark(canvas, 'shape', next.sequence === journey.portrait ? 'portrait' : 'landscape');
    draw();
    centre = -Infinity;
    if (started) {
      mark(canvas, 'stride', String(next.stride));
      pump(next);
      fetchAll(next);
    }
  }

  /** The rest of the set: at the first sign of use, a while after load, or now (the gate). */
  let begun = false;
  let eager = false;
  function begin() {
    if (begun || !started || signal.aborted) return;
    begun = true;
    idle(() => {
      // Level 1's file first (it says it is coming, so the list below leaves its frames to it)
      startPack();
      fetchAll(reel);
    });
  }
  function fetchNow() {
    eager = true;
    // Saving data, or with no worker, nothing is fetched ahead: the set stays the list
    if (!saveData && decoder.fetches) {
      filling = true;
      for (const one of reels.values()) one.all = listOf(one);
      // Level 1's file at once: the intro is up, nothing else is waiting (WEBSITE 30)
      startPack();
    }
    begin();
  }

  /** Decodes the thumbnail track, one at a time, while the page is still and its bytes are held. */
  function loadThumbs() {
    if (!started || moving || signal.aborted || thumbing.size) return;
    const { sequence } = reel;
    if (sequence !== journey.landscape || off) return;
    const next = thumbList(reel).find(
      (i) => !thumbs.has(i) && reel.held1.has(i) && !reel.broken.has(i),
    );
    if (next === undefined) return;
    thumbing.add(next);
    decoder.decode(frameUrl(sequence, next), loading.thumbWidth).then(
      (frame) => {
        thumbing.delete(next);
        if (signal.aborted) return frame.close?.();
        thumbs.set(next, frame);
        canvas.dataset.thumbs = String(thumbs.size);
        idle(loadThumbs);
      },
      () => {
        thumbing.delete(next);
        reel.broken.add(next);
      },
    );
  }

  /** The page moved: the background waits until it has been still a moment. */
  function moved() {
    if (!moving) {
      moving = true;
      decoder.pause(true);
    }
    clearTimeout(stillTimer);
    stillTimer = window.setTimeout(() => {
      moving = false;
      // Still: the whole background list again, from here
      if (started && nearSent && Math.abs(frameOf(reel) - orderedFrom) > loading.refetchEvery) {
        fetchAll(reel);
      }
      // Still: no speed (WEBSITE 29). Only a move eased it, so after a jump the window stayed
      // stretched far ahead of a walk at rest, and the frames behind it never came
      speed = 0;
      decoder.pause(false);
      if (started) {
        markReady(reel);
        pump(reel);
        idle(loadThumbs);
      }
    }, 250);
  }

  /** Records the move to `progress` (how fast, which way) and puts the walk there. */
  function goTo(progress: number) {
    const frames = progress * (reel.sequence.count - 1);
    if (!Number.isNaN(last)) speed = speed * 0.6 + Math.abs(frames - last) * 0.4;
    if (frames !== last) moved();
    last = frames;
    position = progress;
  }

  pick();
  // A phone's own set (WEBSITE 28): no intro waits for it, so the walk shows the frames it holds as
  // they come (every sixth first, src/config/journey.config.ts introEvery) and never waits on one
  if (reel!.sequence === journey.portrait && !saveData && decoder.fetches) {
    filling = true;
    reel!.all = listOf(reel!);
  }
  // On a phone the first frame, preloaded with the page, is drawn on the canvas at once, until the
  // walk's own frames come: a canvas is never the page's largest paint, the hero's text is
  if (narrow.matches) {
    void decodeHere(frameUrl(reel!.sequence, 0)).then(
      (frame) => {
        if (signal.aborted || reel.images.size || drawn) return;
        canvas.width = frame.width;
        canvas.height = frame.height;
        paint(frame, 1);
      },
      () => {
        // A phone's own set that does not load: the drawing takes over (WEBSITE 28)
        if (signal.aborted || reel.sequence !== journey.portrait) return;
        toDrawing();
      },
    );
  }

  // The first frame is the canvas' CSS background: the rest waits until the page has loaded,
  // painted and gone quiet, so fetching and decoding never compete with the first paint.
  const afterPaint = () => {
    if (signal.aborted) return;
    requestAnimationFrame(() =>
      idle(() => {
        if (signal.aborted) return;
        started = true;
        centre = frameOf(reel);
        mark(canvas, 'stride', String(reel.stride));
        // Level 1's file before the first frames are decoded (WEBSITE 30): they wait on it, so no
        // frame of it is fetched twice. A phone's waits for the visitor (or a while on), as its
        // frames always did: its processor has the page's own work to do first (Lighthouse)
        if (reel.sequence !== journey.portrait) startPack();
        markReady(reel);
        pump(reel);
        // The rest of the set once the visitor is under way (or a while on), when it is quiet, so
        // it never competes with the page settling
        if (eager) begin();
        for (const type of ['scroll', 'pointerdown', 'keydown', 'wheel', 'touchstart']) {
          addEventListener(type, begin, { once: true, passive: true, signal });
        }
        setTimeout(begin, loading.backgroundAfter);
      }),
    );
  };
  if (document.readyState === 'complete') afterPaint();
  else addEventListener('load', afterPaint, { once: true, signal });

  let width = innerWidth;
  function onResize() {
    measureEnd();
    // A keyboard that opens makes the screen wide, but not wider: that is no turn.
    if (innerWidth !== width) pick();
    width = innerWidth;
  }
  addEventListener('resize', onResize, { signal });

  const gaps = new IntersectionObserver(
    (entries) => {
      for (const { target: gap, isIntersecting } of entries) {
        gap.toggleAttribute('data-in', isIntersecting);
      }
    },
    { rootMargin: '-20% 0px' },
  );
  for (const gap of gapEls) gaps.observe(gap);
  root.dataset.journey = 'on';

  signal.addEventListener('abort', () => {
    decoder.stop();
    for (const key of [
      'loaded',
      'decoded',
      'ready',
      'stride',
      'stored',
      'dense',
      'wanted',
      'frame',
      'blend',
      'at',
    ]) {
      delete canvas.dataset[key];
    }
    delete canvas.dataset.shape;
    gaps.disconnect();
    sized.disconnect();
    delete root.dataset.journey;
    delete root.dataset.scene;
    for (const { images } of reels.values()) for (const frame of images.values()) frame.close?.();
    for (const frame of thumbs.values()) frame.close?.();
    clearTimeout(stillTimer);
  });

  return {
    seek(progress, rest = false) {
      if (off) return;
      goTo(progress);
      resting = rest;
      draw();
      follow();
    },
    has(progress) {
      if (off || !shown.images.size) return true;
      const ok = (i: number | undefined) =>
        i === undefined || shown.images.has(i) || shown.broken.has(i);
      const [lo, hi] = bracket(shown.all, progress * Math.max(1, shown.sequence.count - 1));
      return ok(lo) && ok(hi);
    },
    glance(progress) {
      if (off) return;
      goTo(progress);
      resting = false;
      follow();
      const { sequence, images } = shown;
      const at = progress * (sequence.count - 1);
      const full = nearest(images.keys(), at);
      const thumb = sequence === journey.landscape ? nearest(thumbs.keys(), at) : undefined;
      const useThumb =
        thumb !== undefined && (full === undefined || Math.abs(thumb - at) < Math.abs(full - at));
      const i = useThumb ? thumb : full;
      // Where the page is, whatever stands in for it
      canvas.dataset.at = at.toFixed(3);
      if (i === undefined) return;
      const frame = useThumb ? thumbs.get(i)! : images.get(i)!;
      const key = `${sequence.path} ${useThumb ? 'thumb' : 'full'} ${i}`;
      if (key !== drawn) {
        drawn = key;
        onShow.clear();
        if (!useThumb) onShow.add(i);
        if (!useThumb) size(frame);
        paint(frame, 1);
        canvas.dataset.blend = `${i} ${i} 0.000`;
        if (useThumb) canvas.dataset.thumb = '';
        else delete canvas.dataset.thumb;
      }
      mark(canvas, 'frame', String(i));
      mark(root, 'scene', sceneAt(progress));
    },
    quality(next) {
      // Past half resolution, still too slow: the drawing (WEBSITE 30)
      if (next !== undefined && next >= 4) {
        if (toDrawing()) level = 4;
        return level;
      }
      if (next !== undefined && next !== level) {
        level = next;
        canvas.dataset.quality = String(level);
        for (const one of reels.values()) one.all = listOf(one);
        drawn = '';
        draw();
      }
      return level;
    },
    progress: () => position,
    frame: () => 1 / Math.max(1, shown.sequence.count - 1),
    step: () => spacingOf(shown.all) / Math.max(1, shown.sequence.count - 1),
    reach(from, to) {
      // Nothing decoded yet: the first frame (the canvas' CSS background) stands
      if (off || !shown.images.size) return to;
      const count = Math.max(1, shown.sequence.count - 1);
      const ok = (i: number | undefined) =>
        i === undefined || shown.images.has(i) || shown.broken.has(i);
      const [lo, hi] = bracket(shown.all, to * count);
      if (ok(lo) && ok(hi)) return to;
      // A frame of level 2 not decoded yet, the two of level 1 round it decoded: there, blended over
      // it (WEBSITE 29, 30), not held back to jump when it comes
      let below = -Infinity;
      let above = Infinity;
      for (const i of shown.images.keys()) {
        if (i <= to * count && i > below) below = i;
        if (i >= to * count && i < above) above = i;
      }
      if (above - below <= 2.01) {
        // Asked for now only when still: while the page moves, the lanes take it in turn (pump), so
        // it never holds up a frame of the set the walk needs next
        for (const i of moving ? [] : [lo, hi]) {
          if (i !== undefined && !ok(i) && !shown.pending.has(i) && shown === reel)
            void load(shown, i);
        }
        return to;
      }
      // The frames it waits on: asked for now, ahead of anything else
      for (const i of [lo, hi]) {
        if (i !== undefined && !ok(i) && !shown.pending.has(i) && shown === reel) {
          void load(shown, i);
        }
      }
      // The furthest frame of the list between the two that is decoded
      const a = from * count;
      const b = to * count;
      const way = shown.all.filter((i) => (b > a ? i > a && i < b : i < a && i > b));
      if (b > a) way.reverse();
      const stop = way.find((i) => shown.images.has(i));
      return stop === undefined ? from : stop / count;
    },
    known: () => {
      try {
        return localStorage.getItem(heldKey(reel.sequence, reel.stride)) === '1';
      } catch {
        return false;
      }
    },
    held: () => {
      // The drawing took over: nothing to wait for
      if (off) return { held: 1, total: 1, ready: true };
      const set = introSet(reel);
      return {
        held: set.filter((i) => reel.held1.has(i)).length,
        total: set.length,
        // The frames nearest the start decoded (WEBSITE 29: not the whole window, which now has
        // tier 2 in it and decodes gently behind the intro)
        ready:
          reel.images.size > 0 &&
          (canvas.dataset.ready === 'true' ||
            want(reel)
              .sort((a, b) => Math.abs(a - frameOf(reel)) - Math.abs(b - frameOf(reel)))
              .slice(0, loading.introDecoded)
              .every((i) => reel.images.has(i) || reel.broken.has(i))),
      };
    },
    fetchNow,
    end,
  };
}
