// The walk's delivered sets (WEBSITE 30), from the masters in public/journey/seq (960 x 540) and
// public/journey/portrait (540 x 960), WebP, every frame:
//  - Level 1, the light walk: every second frame (and the last), 768 x 432 on a computer (AVIF, and
//    WebP for browsers without it) and 360 x 640 on a phone (WebP: as light as AVIF at that size,
//    and quicker to decode on a phone), each set also as one file (public/journey/pack): the
//    intro's part first (every twelfth frame, then the first scene), then the rest from the top.
//    Their order and sizes go to src/config/walk-pack.ts.
//  - Level 2, the sharp walk (a computer on a fast line): every frame at 960 x 540, AVIF only.
// Run after a new render (raise `rev` in src/config/journey.config.ts); `--light` for level 1 alone:
//   node scripts/walk-levels.mjs
import { execSync } from 'node:child_process';
import { mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const COUNT = 381;
const LAST = COUNT - 1;
/** Every how many frames level 1 keeps; every how many of those the intro's thin set. */
const EVERY = 2;
const THIN = 12;
/** The intro's first scene: the light frames to this one (the locker room into the tunnel). */
const SCENE_TO = 40;
const pad = (i) => String(i).padStart(3, '0');
const light = Array.from({ length: COUNT }, (_, i) => i).filter(
  (i) => i % EVERY === 0 || i === LAST,
);
const MB = (n) => (n / 1e6).toFixed(2);
const sum = (list) => list.reduce((total, n) => total + n, 0);

const sets = [
  { name: 'light', from: 'seq', size: [768, 432], avif: 45, webp: 55 },
  { name: 'light-portrait', from: 'portrait', size: [360, 640], avif: 0, webp: 60 },
];
const packs = {};
mkdirSync('public/journey/pack', { recursive: true });
for (const { name, from, size, avif, webp } of sets) {
  const dir = `public/journey/${name}`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const bytes = { avif: new Map(), webp: new Map() };
  for (const i of light) {
    const source = sharp(`public/journey/${from}/f${pad(i)}.webp`).resize(size[0], size[1], {
      kernel: 'lanczos3',
    });
    const w = await source.clone().webp({ quality: webp, effort: 6 }).toBuffer();
    writeFileSync(`${dir}/f${pad(i)}.webp`, w);
    bytes.webp.set(i, w);
    if (!avif) continue;
    const a = await source
      .clone()
      .avif({ quality: avif, effort: 5, chromaSubsampling: '4:2:0' })
      .toBuffer();
    writeFileSync(`${dir}/f${pad(i)}.avif`, a);
    bytes.avif.set(i, a);
  }
  // The file's order: the intro's part (thin, then the first scene), then the rest from the top
  const thin = light.filter((i) => i % THIN === 0 || i === LAST);
  const scene = light.filter((i) => i <= SCENE_TO && !thin.includes(i));
  const rest = light.filter((i) => !thin.includes(i) && !scene.includes(i));
  const order = [...thin, ...scene, ...rest];
  const intro = thin.length + scene.length;
  packs[name] = { order, intro, avif: [], webp: [] };
  for (const format of avif ? ['avif', 'webp'] : ['webp']) {
    // The first frame is WebP in both (frameUrl): the page shows it before a script knows the format
    const parts = order.map((i) => bytes[i === 0 ? 'webp' : format].get(i));
    writeFileSync(`public/journey/pack/${name}-${format}.bin`, Buffer.concat(parts));
    packs[name][format] = parts.map((part) => part.length);
    const sizes = packs[name][format];
    console.log(
      `${name} ${format}: ${light.length} frames ${MB(sum(sizes))} MB, intro part ${intro} frames ${MB(sum(sizes.slice(0, intro)))} MB`,
    );
  }
}

// Level 2: every frame, sharp
const full = 'public/journey/full';
const lightOnly = process.argv.includes('--light');
if (!lightOnly) {
  rmSync(full, { recursive: true, force: true });
  mkdirSync(full, { recursive: true });
}
let fullBytes = 0;
for (let i = 0; i < COUNT; i++) {
  if (lightOnly) {
    fullBytes += statSync(`${full}/f${pad(i)}.avif`).size;
    continue;
  }
  const a = await sharp(`public/journey/seq/f${pad(i)}.webp`)
    .avif({ quality: 32, effort: 5, chromaSubsampling: '4:2:0' })
    .toBuffer();
  writeFileSync(`${full}/f${pad(i)}.avif`, a);
  fullBytes += a.length;
}
console.log(`full avif: ${COUNT} frames ${MB(fullBytes)} MB`);
console.log(`computer, level 1 + level 2: ${MB(sum(packs.light.avif) + fullBytes)} MB`);

const set = (name) => {
  const { avif, webp, intro, order } = packs[name];
  return [
    `  ${JSON.stringify(name)}: {`,
    avif.length ? `    avif: '/journey/pack/${name}-avif.bin',` : '    avif: undefined,',
    `    webp: '/journey/pack/${name}-webp.bin',`,
    `    intro: ${intro},`,
    `    frames: [${order.join(', ')}],`,
    `    avifSizes: [${avif.join(', ')}],`,
    `    webpSizes: [${webp.join(', ')}],`,
    '  },',
  ].join('\n');
};
writeFileSync(
  'src/config/walk-pack.ts',
  [
    '// Written by scripts/walk-levels.mjs: do not edit by hand.',
    '/**',
    ' * Each level 1 set as one file (WEBSITE 30): its frames in `frames` order, end to end, each',
    " * `avifSizes` (or `webpSizes`) bytes long. The first `intro` of them are the intro's part (every",
    ' * twelfth frame, then the first scene); the rest follow from the top.',
    ' */',
    'export const walkPacks: Record<',
    "  'light' | 'light-portrait',",
    '  {',
    '    avif: string | undefined;',
    '    webp: string;',
    '    intro: number;',
    '    frames: number[];',
    '    avifSizes: number[];',
    '    webpSizes: number[];',
    '  }',
    '> = {',
    set('light'),
    set('light-portrait'),
    '};',
    '',
  ].join('\n'),
);
execSync('npx prettier --write src/config/walk-pack.ts', { stdio: 'ignore' });
