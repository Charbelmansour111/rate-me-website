import { halfMotion, pairMotion } from './walk-pairs';

/**
 * The walk behind the home page: numbered images, drawn by the scroll. `portrait` is used where the
 * screen is taller than wide, once all its files are there; until then `landscape` is used
 * everywhere. For a new render, replace the masters (public/journey/seq, public/journey/portrait),
 * change `count`, raise `rev` (the frames are cached for good under their address, which carries
 * it), then run scripts/walk-levels.mjs and scripts/walk-pairs.mjs.
 *
 * Three levels (WEBSITE 30, src/motion/walk.ts, chooseLevel): 0, the drawing (src/motion/pitch-walk.ts),
 * no photo at all; 1, these two light sets, every second frame, the canvas crossfading between them;
 * 2, on a computer on a fast line, `sharpWalk` too, every frame at 960 x 540, in behind level 1.
 */
export type Sequence = {
  path: string;
  count: number;
  ext: string;
  pad: number;
  rev: number;
  /** Only every `every`-th frame has a file (and the last): the light sets (WEBSITE 30). */
  every?: number;
  /** In-between frames (WEBSITE 23); no set has them now (WEBSITE 30: dropped for the bytes). */
  between?: { path: string; factor: number; skip?: readonly number[] };
  /** Every frame it has even on a phone (no stride): a set made for the phone (WEBSITE 28). */
  full?: boolean;
  /** Its frames in AVIF as well, next to the WebP ones (WEBSITE 29). */
  avif?: boolean;
  /** Its size in px. */
  width: number;
  height: number;
};
export type Shape = 'landscape' | 'portrait';
export const journey: Record<Shape, Sequence> = {
  // Level 1 on a computer or tablet: 768 x 432, every second frame (about 2.6 MB in AVIF)
  landscape: {
    path: '/journey/light/f',
    count: 381,
    ext: 'webp',
    pad: 3,
    rev: 2,
    every: 2,
    full: true,
    avif: true,
    width: 768,
    height: 432,
  },
  // A phone held upright (WEBSITE 28): fitted and extended from the landscape frames
  // (scripts/walk-portrait.py), 360 x 640, every second frame, WebP (about 1.4 MB: as light as AVIF
  // here, and quicker to decode on a phone)
  portrait: {
    path: '/journey/light-portrait/f',
    count: 381,
    ext: 'webp',
    pad: 3,
    rev: 2,
    every: 2,
    full: true,
    width: 360,
    height: 640,
  },
};
/** Level 2: every frame at 960 x 540, AVIF only (a browser without it stays on level 1). */
export const sharpWalk: Sequence = {
  path: '/journey/full/f',
  count: 381,
  ext: 'avif',
  pad: 3,
  rev: 2,
  width: 960,
  height: 540,
};

/**
 * How two neighbouring frames blend (WEBSITE 22). A crossfade of two frames taken from camera
 * positions far apart shows every edge twice, so each pair fades by how far its picture moves
 * (src/config/walk-pairs.ts): all the way between the two (a window of 0.5) when it moves `soft`
 * px of the 960 px frame or less, over a narrower part of the way the more it moves, and not at all
 * (a cut) from `cutFrom` px. Between a frame and an in-between one (half a pair, WEBSITE 23) the
 * cut comes sooner, from `halfCutFrom` px: at twice the frames a short cut steps less than a fade
 * shows two edges. At rest the walk shows the nearest frame alone (src/motion/walk.ts). Only true
 * neighbours blend: never across a frame of the set between them, decoded or not. Sets of
 * `denseFrom` frames or more are thinned on phones.
 */
export const crossfade = {
  denseFrom: 150,
  window: 0.5,
  soft: 6,
  cutFrom: 32,
  halfCutFrom: 24,
};

/**
 * The fade window between two frames `from` and `to` of a set (fractions for in-between frames): by
 * how far the picture moves over that stretch. Sets without a motion map fade all the way.
 */
export function pairWindow({ count }: Sequence, from: number, to: number) {
  if (pairMotion.length !== count - 1 || to <= from) return crossfade.window;
  let moved = 0;
  const halves = halfMotion.length === 2 * (count - 1);
  if (halves && (from % 1 !== 0 || to % 1 !== 0)) {
    // Through in-between frames: the halves of pairs, each measured
    for (let j = Math.floor(from * 2); j < Math.ceil(to * 2) && j < halfMotion.length; j++) {
      moved += halfMotion[j] * 2 * (Math.min(to, (j + 1) / 2) - Math.max(from, j / 2));
    }
  } else {
    for (let i = Math.floor(from); i < Math.ceil(to) && i < pairMotion.length; i++) {
      // The share of pair i that lies between the two
      moved += pairMotion[i] * (Math.min(to, i + 1) - Math.max(from, i));
    }
  }
  if (moved >= (to - from <= 0.5 ? crossfade.halfCutFrom : crossfade.cutFrom)) return 0;
  return Math.min(crossfade.window, (crossfade.window * crossfade.soft) / Math.max(moved, 1e-6));
}

/**
 * How the frames are loaded (src/motion/walk.ts, src/motion/frames.worker.ts).
 *
 * The level (WEBSITE 30, walk.ts chooseLevel): the drawing (0) to save data, on 2G, below
 * `drawingMbps`, on a software renderer and under reduced motion; else level 1, and on a computer
 * whose line carried level 1's file at `sharpMbps` or more (AVIF only), level 2 behind it. Budgets:
 * the intro's part of level 1 with the page under 1 MB, level 1 under 3 MB (4 on a phone), the whole
 * background under 8 MB.
 *
 * The files: once the page has loaded and painted (at once on a first visit's intro, else at the
 * visitor's first scroll, tap or key, or `backgroundAfter` ms later if there is none), level 1's set
 * as one file (src/config/walk-pack.ts: the intro's part first, then the rest from the top), handed
 * frame by frame to a worker as it comes. The worker keeps their bytes in memory and in the Cache API
 * (`cache`, one cache per name, the frames' addresses carrying the render), so a return visit needs
 * no network. Level 2's frames follow one by one, `fetchers` at a time at low priority, from where
 * the walk is outward, only while the page is still (idle time); each replaces its level 1 frame as
 * it comes, with a short fade (`sharpFade` ms) where it is on show. A first visit's frames near the
 * walk come first (WEBSITE 29): `nearAhead` ahead of the way it goes, `nearBehind` behind, the list
 * ordered again every `refetchEvery` frames it moves.
 *
 * The pictures: only the frames within `window` of where the walk is are kept decoded (from the
 * bytes in memory, in milliseconds), or while it moves `ahead` in front and `behind` behind, and
 * every `anchorEvery`-th one, so a jump always has a frame close by; never more than
 * `decodedBytes` of them (under 100 MB with the thumbnail track), nor `phoneMaxDecoded` on a phone
 * (iOS Safari). Where level 2 makes the frames denser the window narrows to match.
 */
export const loading = {
  window: 24,
  anchorEvery: 20,
  phoneStride: 2,
  phoneWidth: 768,
  ahead: 40,
  behind: 8,
  fetchers: 6,
  phoneFetchers: 4,
  decoders: 4,
  firstDecoders: 2,
  // Decoded frames, at most, in bytes (4 a pixel: 63 of level 1, 40 of level 2), WEBSITE 30; the
  // thumbnail track (every sixth frame at `thumbWidth` px, 15 MB) on top
  decodedBytes: 84e6,
  thumbWidth: 320,
  // Two neighbouring frames: at least this much crossfade (either side of the middle), between
  // level 2's (`softGap`, WEBSITE 29) and between level 1's, every second frame (`lightFade`: all the
  // way, WEBSITE 30, so the light walk is soft, never stepped)
  softGap: 0.16,
  lightFade: 0.5,
  nearAhead: 60,
  nearBehind: 20,
  refetchEvery: 12,
  phoneScale: 0.5,
  phoneMaxDecoded: 46,
  backgroundAfter: 6000,
  cache: 'walk-frames',
  // The levels (WEBSITE 30): measured on level 1's file, in Mbit/s
  drawingMbps: 1.5,
  sharpMbps: 10,
  sharpFade: 250,
  // The first visit's intro (WEBSITE 25, src/motion/walk-gate.ts): it waits for the intro's part of
  // level 1's file (every twelfth frame, then the first scene), or, the file not used, every
  // `introEvery`-th frame of the set and those within `introWindow` of the walk; and the
  // `introDecoded` frames nearest the walk decoded; never longer than `introCap` ms from the page's
  // start, whatever the connection
  introEvery: 6,
  introWindow: 12,
  introDecoded: 24,
  introCap: 6500,
  introFetchers: 6,
};

/** The keys that scroll the page: held while the intro is up. */
const INTRO_KEYS = [' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End'];

/** Where a visit notes that it held a set whole (its render and stride): the next has no intro. */
export const heldKey = ({ path, rev }: Pick<Sequence, 'path' | 'rev'>, stride: number) =>
  `walk-held ${path} ${rev} ${stride}`;

/**
 * Run as the page is parsed, before its first paint (src/components/walk-intro.tsx). First the
 * drawing's case (WEBSITE 30, level 0): to save data, on 2G or a line the browser puts under
 * `loading.drawingMbps` (or localStorage `walk-level` 0, as the tests do), it sets
 * <html data-walk-level="0">, so no photo is asked for, not even the first frame (src/app/journey.css).
 * Then whether this visit gets the intro, so a return visit never sees it flash: none on a phone (its
 * walk shows the frames it holds as they come), at level 0, under reduced motion, or when level 1's
 * set was held whole before. With one it sets <html data-walk-gate="open"> and holds the page still
 * from that moment (the wheel, one finger, the scroll keys; Skip keeps its keys; Tab goes to Skip,
 * so the page behind is out of reach) until the motion code lets go (window.__introRelease) or,
 * should that code never come, 9.5 s on, as CSS lets the intro go by itself.
 */
export const INTRO_SCRIPT = (() => {
  const { landscape } = journey;
  const key = JSON.stringify(heldKey(landscape, landscape.every ?? 1));
  // The first frame, asked for here (not in the page's head), so level 0 never asks for it
  const first = (sequence: Sequence) =>
    JSON.stringify(`${sequence.path}${'0'.repeat(sequence.pad)}.${sequence.ext}?v=${sequence.rev}`);
  const keys = JSON.stringify(Object.fromEntries(INTRO_KEYS.map((k) => [k, 1])));
  return `(function(){try{var d=document.documentElement,c=navigator.connection||{},f=null;try{f=localStorage.getItem('walk-level')}catch(e){}if(f==='0'||(f===null&&(c.saveData||/^(slow-2g|2g)$/.test(c.effectiveType||'')||(c.downlink>0&&c.downlink<${loading.drawingMbps})))){d.dataset.walkLevel='0';return}var m=matchMedia('(prefers-reduced-motion: reduce)').matches,p=innerWidth<${loading.phoneWidth};if(!m&&(!p||innerHeight>innerWidth)){var l=document.createElement('link');l.rel='preload';l.as='image';l.href=p?${first(journey.portrait)}:${first(landscape)};if(!p)l.fetchPriority='high';document.head.appendChild(l)}if(innerWidth<${loading.phoneWidth}||matchMedia('(prefers-reduced-motion: reduce)').matches)return;if(localStorage.getItem(${key})==='1')return;d.dataset.walkGate='open';var K=${keys},o={capture:true,passive:false},t=['wheel','touchmove','keydown'],h=function(e){if(e.key==='Tab'){e.preventDefault();var b=document.querySelector('[data-walk-gate-skip]');if(b)b.focus();return}if(e.touches&&e.touches.length>1)return;if(e.type==='keydown'&&(!K[e.key]||(e.target.closest&&e.target.closest('[data-walk-gate-skip]'))))return;e.preventDefault();e.stopImmediatePropagation()};t.forEach(function(n){addEventListener(n,h,o)});var r=window.__introRelease=function(){t.forEach(function(n){removeEventListener(n,h,o)})};setTimeout(r,9500)}catch(e){}})()`;
})();

/**
 * Where the panels change colour with the walk (0 to 1 of the walk, so they follow the frame
 * count): the locker room, the tunnel, the field. The colours are in src/config/stages.ts. Between
 * two stages the colours blend over `blend` of the shorter stage, centred on the boundary.
 */
export type StageId = 'locker' | 'tunnel' | 'field';
export const stageRanges: Record<StageId, { from: number; to: number }> = {
  locker: { from: 0, to: 0.22 },
  tunnel: { from: 0.22, to: 0.59 },
  field: { from: 0.59, to: 1 },
};
export const stageBlend = 0.4;

/** The frame each stage starts on, for a set of `count` frames. */
export const stageFrames = (count: number) =>
  Object.fromEntries(
    Object.entries(stageRanges).map(([id, { from }]) => [id, Math.round(from * (count - 1))]),
  ) as Record<StageId, number>;

export type SceneId = 'locker' | 'tunnel' | 'pitch';

/** The part of the walk (0 to 1) each label belongs to. Names live in src/i18n (journey). */
export const scenes: Record<SceneId, { from: number; to: number }> = {
  locker: { from: 0, to: 0.15 },
  tunnel: { from: 0.15, to: 0.5 },
  pitch: { from: 0.5, to: 1 },
};

/** Where a frame's file is in public/. */
export const framePath = ({ path, pad, ext }: Sequence, i: number) =>
  `${path}${String(i).padStart(pad, '0')}.${ext}`;

/**
 * A frame's address: its file and the render it is from, so it can be cached for good (the
 * /journey/ files are served immutable, next.config.ts). A fraction is an in-between frame.
 */
/**
 * Which file the walk fetches (WEBSITE 29): AVIF where the browser decodes it (about 45% fewer
 * bytes, scripts/walk-levels.mjs), else WebP. Set once by the motion code before the walk starts
 * (src/motion/walk.ts, chooseFormat); the page itself (the preload, the stills) keeps WebP.
 */
export const frameFormat = { avif: false };

export function frameUrl(sequence: Sequence, at: number) {
  const { between, rev, pad } = sequence;
  // The first frame of a light set stays WebP: the page shows it before a script knows the format
  const ext = sequence.avif && frameFormat.avif && at !== 0 ? 'avif' : sequence.ext;
  const whole = Math.floor(at);
  if (between && at !== whole) {
    const k = Math.round((at - whole) * between.factor);
    return `${between.path}${String(whole).padStart(pad, '0')}-${k}.${ext}?v=${rev}`;
  }
  return `${sequence.path}${String(at).padStart(pad, '0')}.${ext}?v=${rev}`;
}

export const frameAt = ({ count }: Sequence, progress: number) =>
  Math.round(progress * (count - 1));

export const sceneAt = (progress: number): SceneId =>
  (Object.keys(scenes) as SceneId[]).find((id) => progress < scenes[id].to) ?? 'pitch';

/** Where the picture that stands for a scene is taken, when nothing is scrubbed. */
export const stillAt: Record<SceneId, number> = {
  locker: 0,
  tunnel: (scenes.tunnel.from + scenes.tunnel.to) / 2,
  pitch: 1,
};
