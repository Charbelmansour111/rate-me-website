// The walk's stills (WEBSITE 31), as CSS: the drawing of src/motion/scene/world.ts, drawn from the
// camera at the start (the locker room: what the page shows before its motion code draws) and at
// the end (the pitch: under reduced motion, to save data, without JavaScript), for a wide and a
// tall screen, in the light and the dark theme. No image file: SVGs in custom properties.
// Run after changing the world:   node scripts/walk-stills.mjs
import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

import {
  buildWorld,
  cameraAt,
  DEPTHS,
  FILL,
  FILL_INK,
  STYLE_INK,
  depthOf,
  groundAt,
  GROUND,
  GROUP,
  INK,
  nearest,
  PLACE,
  SCENE,
  sceneWeights,
  SHAPE,
  toCamera,
  traceFill,
  traceLine,
  WIDTHS,
} from '../src/motion/scene/world.ts';
import { formation, SIDE_FROM, SIDE_ROWS, SIDE_TO, STAND } from '../src/motion/scene/match.ts';

const world = buildWorld();
const { points, lines, fills } = world;
const cam = new Float32Array(points.length);
const scratch = new Float32Array(64);

/** An SVG path's `d`, written by the world's own tracing. */
function pen() {
  const parts = [];
  return {
    moveTo: (x, y) => parts.push(`M${Math.round(x)} ${Math.round(y)}`),
    lineTo: (x, y) => parts.push(`L${Math.round(x)} ${Math.round(y)}`),
    close: () => parts.push('Z'),
    get d() {
      // A point where the last one was adds nothing
      return parts.filter((part, i) => part[0] === 'M' || part !== parts[i - 1]).join('');
    },
  };
}

const rgba = ([r, g, b, a]) =>
  a === undefined ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${a})`;
const mix = (a, b, k) => a.map((v, i) => Math.round((v + (b[i] - v) * k) * 1000) / 1000);

/** One still: the walk at `progress`, `width` x `height`, light or dark. */
function still(progress, width, height, dark) {
  const camera = cameraAt(progress, width, height, false, {});
  const weights = sceneWeights(progress, new Float32Array(3));
  const shade = groundAt(progress, dark);
  const tint = Math.min(1, Math.max(0, (progress - 0.5) / 0.12));
  const ground = mix(
    mix(GROUND.paper.room, GROUND.night.room, shade),
    mix(GROUND.paper.pitch, GROUND.night.pitch, shade),
    tint,
  );
  toCamera(points, camera, cam);
  const out = [];
  // What is seen through an opening ahead is clipped to it
  const clips = [];
  const clipOf = (quad) => {
    const inCam = toCamera(quad, camera, new Float32Array(quad.length));
    const p = pen();
    if (!traceFill(inCam, camera, 0, quad.length / 3, p, scratch)) return null;
    p.close();
    return p.d;
  };
  if (camera.z < PLACE.door) clips.push(clipOf(world.door));
  if (camera.z < PLACE.mouth) clips.push(clipOf(world.mouth));
  const defs = clips.map((d, i) => `<clipPath id='c${i}'><path d='${d}'/></clipPath>`).join('');
  const group = (scene) => {
    // The pitch through the mouth (and the door); the tunnel through the door
    const over =
      scene === SCENE.pitch
        ? clips.map((_, i) => i)
        : scene === SCENE.tunnel && camera.z < PLACE.door
          ? [0]
          : [];
    return over;
  };
  for (const scene of [SCENE.pitch, SCENE.tunnel, SCENE.locker]) {
    const weight = weights[scene];
    if (weight < 0.01) continue;
    const body = [];
    for (let kind = 0; kind < FILL_INK.length; kind++) {
      const p = pen();
      for (let i = 0; i < fills.length / SHAPE; i++) {
        const o = i * SHAPE;
        if (fills[o + 2] !== scene || fills[o + 3] !== kind || fills[o + 4] & 2) continue;
        // A shirt down the room (as its outline, above) is a few pixels in a still: left out
        if (kind >= FILL.kitOrange && depthOf(nearest(cam, fills[o], fills[o + 1])) >= 1) continue;
        if (traceFill(cam, camera, fills[o], fills[o + 1], p, scratch)) p.close();
      }
      if (!p.d) continue;
      const [paper, night] = INK[FILL_INK[kind]];
      body.push(`<path d='${p.d}' fill='${rgba(mix(paper, night, shade))}'/>`);
    }
    for (let style = 0; style < STYLE_INK.length; style++) {
      const [paper, night] = INK[STYLE_INK[style]];
      const colour = rgba(mix(paper, night, shade));
      for (let d = 0; d < 3; d++) {
        const p = pen();
        for (let i = 0; i < lines.length / SHAPE; i++) {
          const o = i * SHAPE;
          if (lines[o + 2] !== scene || lines[o + 3] !== style) continue;
          // The still is the drawing without its detail (lighter CSS, calmer behind still text)
          if (lines[o + 4] & 2) continue;
          if (depthOf(nearest(cam, lines[o], lines[o + 1])) !== d) continue;
          // Small objects far off (a shirt at the corridor's end) are a few pixels in a still: left out
          if (d >= 1 && lines[o + 4] >> GROUP) continue;
          traceLine(cam, camera, lines[o], lines[o + 1], (lines[o + 4] & 1) === 1, p);
        }
        if (!p.d) continue;
        const alpha = Math.round(weight * DEPTHS[d] * 1000) / 1000;
        // No glow in a still: it is drawn before the page can be used
        body.push(
          `<path d='${p.d}' stroke='${colour}' stroke-opacity='${alpha}' stroke-width='${WIDTHS[style]}'/>`,
        );
      }
    }
    let inner = body.join('');
    for (const i of group(scene).reverse()) inner = `<g clip-path='url(%23c${i})'>${inner}</g>`;
    out.push(inner);
  }
  // On the pitch: the match as a still (WEBSITE 32): both teams in formation, the crowd behind
  // the far goal, a row of heads per tier
  if (progress > 0.6) {
    const at = (x, y, z) => {
      const c = toCamera(new Float32Array([x, y, z]), camera, new Float32Array(3));
      return c[2] < 0.5
        ? null
        : [camera.cx + (camera.f * c[0]) / c[2], camera.cy - (camera.f * c[1]) / c[2], c[2]];
    };
    // The crowd, arms up and still: the side stands' rows and the stand behind the far goal
    const ink = dark ? 'rgb(111,102,86)' : 'rgba(52,38,27,0.82)';
    const marks = [];
    const figure = (x, y, z) => {
      const p = at(x, y, z);
      if (!p || p[0] < -20 || p[0] > width + 20 || p[1] < -20 || p[1] > height + 20) return;
      const h = Math.max(3, Math.round((camera.f * 1.3) / p[2]));
      const [fx, fy] = [Math.round(p[0]), Math.round(p[1])];
      const arm = Math.round(h * 0.2);
      marks.push(
        `M${fx} ${fy}v-${Math.round(h * 0.45)}M${fx} ${fy - Math.round(h * 0.7)}h0` +
          `M${fx - arm} ${fy - Math.round(h * 0.4)}v-${Math.round(h * 0.45)}` +
          `M${fx + arm} ${fy - Math.round(h * 0.4)}v-${Math.round(h * 0.45)}`,
      );
    };
    for (let r = 0; r < SIDE_ROWS.length; r += 2) {
      const [out, y] = SIDE_ROWS[r];
      for (const side of [-1, 1])
        for (let z = SIDE_FROM; z < SIDE_TO; z += 6) figure(side * out, y, z);
    }
    for (const [y, z] of STAND.tiers) {
      for (let x = -STAND.width; x < STAND.width; x += 4) figure(x, y, z);
    }
    out.push(`<path d='${marks.join('')}' stroke='${ink}' stroke-width='3'/>`);
    const fills = ['rgb(255,90,0)', dark ? 'rgb(246,241,232)' : 'rgb(255,252,247)'];
    for (const team of [0, 1]) {
      const players = formation(team);
      const dots = [];
      for (let i = 0; i < players.length; i += 2) {
        const p = at(players[i], 0.9, players[i + 1]);
        if (p)
          dots.push(
            `<circle cx='${Math.round(p[0])}' cy='${Math.round(p[1])}' r='${Math.max(3, Math.round((camera.f * 0.7) / p[2]))}'/>`,
          );
      }
      out.push(
        `<g fill='${fills[team]}' stroke='rgb(11,11,12)' stroke-width='2'>${dots.join('')}</g>`,
      );
    }
  }
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${width} ${height}' preserveAspectRatio='xMidYMid slice'>` +
    `<defs>${defs}</defs><g fill='none' stroke-linecap='round' stroke-linejoin='round'>${out.join('')}</g></svg>`;
  const url = `url("data:image/svg+xml,${svg
    .replace(/</g, '%3C')
    .replace(/>/g, '%3E')
    .replace(/"/g, "'")}")`;
  return { url, ground: rgba(ground) };
}

const sizes = { wide: [1440, 810], tall: [420, 860] };
const block = (dark, shape) => {
  const [w, h] = sizes[shape];
  const start = still(0, w, h, dark);
  const end = still(1, w, h, dark);
  return [
    `  --walk-start: ${start.url};`,
    `  --walk-start-ground: ${start.ground};`,
    `  --walk-end: ${end.url};`,
    `  --walk-end-ground: ${end.ground};`,
  ].join('\n');
};
const css = [
  '/* Written by scripts/walk-stills.mjs from src/motion/scene/world.ts: do not edit by hand.',
  "   The walk's stills (WEBSITE 31): the locker room (start) and the pitch (end), drawn. */",
  `:root {\n${block(false, 'wide')}\n}`,
  `:root[data-theme='dark'] {\n${block(true, 'wide')}\n}`,
  '@media (orientation: portrait) {',
  `  :root {\n${block(false, 'tall').replace(/^/gm, '  ')}\n  }`,
  `  :root[data-theme='dark'] {\n${block(true, 'tall').replace(/^/gm, '  ')}\n  }`,
  '}',
  '',
].join('\n');
writeFileSync('src/app/walk-stills.css', css);
console.log(`src/app/walk-stills.css: ${(css.length / 1024).toFixed(1)} KB`);
execSync('npx prettier --write src/app/walk-stills.css', { stdio: 'ignore' });
