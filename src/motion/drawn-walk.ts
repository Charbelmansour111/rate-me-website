import { sceneAt } from '@/config/journey.config';

import { buildPlay, type Built, type Frame } from './play-engine';
import { PLAYER_IDS, PLAYS } from './plays';
import {
  buildWorld,
  DEPTHS,
  depthOf,
  FLOODS,
  GROUND,
  GROUP,
  INK,
  type Ink,
  WIDTHS,
  cameraAt,
  crowdLights,
  groundAt,
  NEAR,
  PLACE,
  SCENE,
  sceneWeights,
  SHAPE,
  STYLE,
  toCamera,
  traceFill,
  traceLine,
  type Camera,
} from './scene/world';
import { followStages } from './stages';

/**
 * The walk, drawn (WEBSITE 31): the locker room, the tunnel and the pitch as one line drawing in the
 * tactics board's hand (thick orange and cream lines, src/motion/pitch-walk.ts before it), one camera
 * moving through them with the scroll (src/motion/scene/world.ts). Not one image is fetched.
 *
 * A frame: the world's points into the camera's space (one pass over a typed array), then the lines
 * in a few batches by scene, style and depth (a stroke each, a wide faint one under the glowing ones),
 * the next scene seen through the door or the tunnel's mouth (a clip), a lamp's bloom drawn from a
 * bitmap made once. Nothing is allocated, no shadow, no filter. It draws only when the walk moved,
 * the theme or the size changed, or, in the tunnel, for its lights' flicker.
 *
 * The quality governor watches the median of the last 90 frames: over 22 ms it drops the glow and
 * the flicker (1), then the detail (2: tiles, vents, nets, the stands' ribs, the grass bands; the
 * panels' colours then change once a stage), then half the resolution (3); after 2 s under 18 ms it
 * steps back. `walk-quality` in localStorage holds it at full (the tests).
 */

const FRAMES = 90;
const SLOW = 22;
const GOOD = 18;
const HOLD = 2000;
/** How quickly the picture catches up with the page (ms): a small lerp, never a step. */
const EASE = 90;

const STEPS = 32;

const css = ([r, g, b]: readonly number[], a = 1) =>
  `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${Math.round(a * 1000) / 1000})`;
const mixed = (a: readonly number[], b: readonly number[], k: number) =>
  a.map((v, i) => v + (b[i] - v) * k);

/** Each colour at STEPS + 1 darknesses, made once: a frame looks them up, it builds no string. */
const TABLE = Object.fromEntries(
  Object.entries(INK).map(([name, [paper, night]]) => [
    name,
    Array.from({ length: STEPS + 1 }, (_, i) => {
      const [r, g, b, a] = mixed(paper, night, i / STEPS);
      return css([r, g, b], a);
    }),
  ]),
) as Record<Ink, string[]>;
const GROUNDS = Array.from({ length: STEPS + 1 }, (_, d) =>
  Array.from({ length: STEPS + 1 }, (_, g) =>
    css(
      mixed(
        mixed(GROUND.paper.room, GROUND.night.room, d / STEPS),
        mixed(GROUND.paper.pitch, GROUND.night.pitch, d / STEPS),
        g / STEPS,
      ),
    ),
  ),
);
/** The pitch's plays, from the hero's board (src/motion/plays.ts), drawn on the grass in turn. */
const PARTS = [
  { from: 0.6, to: 0.8, play: 'through' },
  { from: 0.8, to: 1.001, play: 'switch' },
];
/** The board (480 x 420, goal on top) laid on the pitch: 32 m across, 28 m long, on the middle. */
const boardX = (x: number) => ((x - 240) / 480) * 32;
const boardZ = (y: number) => PLACE.halfway + ((210 - y) / 420) * 28;

type Part = {
  from: number;
  to: number;
  built: Built;
  /** Each pass as points on the grass (x, z), 17 of them, and when it flies (0 to 1 of the play). */
  passes: { points: Float32Array; begin: number; end: number }[];
};

const DASH = [6, 8];
const SOLID: number[] = [];

export type DrawnWalk = { quality(): number };

export function startDrawnWalk(canvas: HTMLCanvasElement, signal: AbortSignal): DrawnWalk {
  const context = canvas.getContext('2d', { alpha: false });
  const root = document.documentElement;
  if (!context) {
    // No canvas to draw on: the still of the pitch stays (src/app/journey.css)
    root.dataset.journey = 'off';
    return { quality: () => 0 };
  }
  const ctx = context;
  const page = canvas.parentElement!;
  const mirror = root.dir === 'rtl';
  const phone = matchMedia('(max-width: 47.99rem), (pointer: coarse)').matches;

  // Built once
  const world = buildWorld();
  const { points, lines, fills } = world;
  const lineCount = lines.length / SHAPE;
  const fillCount = fills.length / SHAPE;
  const cam = new Float32Array(points.length);
  const doorCam = new Float32Array(world.door.length);
  const mouthCam = new Float32Array(world.mouth.length);
  const depth = new Uint8Array(lineCount);
  /** Each line's box on the screen (left, top, right, bottom), unbounded where it goes behind. */
  const boxes = new Float32Array(lineCount * 4);
  /** What can be seen now: the screen, or the opening the next scene is seen through. */
  const view = new Float32Array(4);
  const fullView = () => {
    view[0] = 0;
    view[1] = 0;
    view[2] = width;
    view[3] = height;
  };
  /** Whether a line shows: on the screen (or in the opening) and over a pixel long. */
  const shows = (i: number) => {
    const o = i * 4;
    return (
      boxes[o + 2] >= view[0] &&
      boxes[o] <= view[2] &&
      boxes[o + 3] >= view[1] &&
      boxes[o + 1] <= view[3] &&
      boxes[o + 2] - boxes[o] + boxes[o + 3] - boxes[o + 1] > 1.2
    );
  };
  const scratch = new Float32Array(64);
  const weights = new Float32Array(3);
  const camera: Camera = { x: 0, y: 0, z: 0, tilt: 0, yaw: 0, f: 1, cx: 0, cy: 0, mirror };
  const crowd = crowdLights();
  const point = new Float32Array(3);
  const parts: Part[] = PARTS.map(({ from, to, play: id }) => {
    const built = buildPlay(PLAYS.find((p) => p.id === id) ?? PLAYS[0]);
    return {
      from,
      to,
      built,
      passes: built.passes.map((pass) => {
        const out = new Float32Array(17 * 2);
        for (let k = 0; k <= 16; k++) {
          const t = k / 16;
          const x =
            (1 - t) ** 2 * pass.from[0] + 2 * (1 - t) * t * pass.bend[0] + t * t * pass.to[0];
          const y =
            (1 - t) ** 2 * pass.from[1] + 2 * (1 - t) * t * pass.bend[1] + t * t * pass.to[1];
          out[k * 2] = boardX(x);
          out[k * 2 + 1] = boardZ(y);
        }
        // Each pass flies 0.2 to 1.1 s into its phase (src/motion/play-engine.ts)
        const begin = (0.9 + pass.phase * 1.7 + 0.2) / built.duration;
        return { points: out, begin, end: begin + 0.9 / built.duration };
      }),
    };
  });

  /** A lamp's bloom: a soft round light, made once, drawn scaled. */
  const bloom = document.createElement('canvas');
  bloom.width = bloom.height = 128;
  {
    const b = bloom.getContext('2d')!;
    const glow = b.createRadialGradient(64, 64, 0, 64, 64, 64);
    glow.addColorStop(0, 'rgba(255, 244, 222, 0.9)');
    glow.addColorStop(0.35, 'rgba(255, 214, 170, 0.35)');
    glow.addColorStop(1, 'rgba(255, 180, 120, 0)');
    b.fillStyle = glow;
    b.fillRect(0, 0, 128, 128);
  }

  /** A floodlight's beam: a soft cone, bright at the lamps, fading to the grass; made once a theme. */
  const beam = document.createElement('canvas');
  beam.width = 64;
  beam.height = 256;
  const paintBeam = (dark: boolean) => {
    const b = beam.getContext('2d')!;
    b.clearRect(0, 0, 64, 256);
    const [r, g, bl] = dark ? [255, 236, 205] : [255, 150, 80];
    const along = b.createLinearGradient(0, 0, 0, 256);
    along.addColorStop(0, `rgba(${r}, ${g}, ${bl}, ${dark ? 0.5 : 0.35})`);
    along.addColorStop(1, `rgba(${r}, ${g}, ${bl}, 0)`);
    b.fillStyle = along;
    b.beginPath();
    b.moveTo(29, 0);
    b.lineTo(35, 0);
    b.lineTo(64, 256);
    b.lineTo(0, 256);
    b.closePath();
    b.fill();
    // Soft edges
    b.globalCompositeOperation = 'destination-in';
    const across = b.createLinearGradient(0, 0, 64, 0);
    across.addColorStop(0, 'rgba(0, 0, 0, 0)');
    across.addColorStop(0.5, 'rgba(0, 0, 0, 1)');
    across.addColorStop(1, 'rgba(0, 0, 0, 0)');
    b.fillStyle = across;
    b.fillRect(0, 0, 64, 256);
    b.globalCompositeOperation = 'source-over';
  };
  let beamTheme = '';
  const head = new Float32Array(3);

  /** The floodlights' beams onto the grass (level 0 and 1: they are light, not detail). */
  function drawBeams(weight: number, dark: boolean) {
    const want = dark ? 'dark' : 'light';
    if (beamTheme !== want) {
      paintBeam(dark);
      beamTheme = want;
    }
    for (const [x, y, z, tx, tz, wide] of FLOODS) {
      if (!project(x, y, z)) continue;
      head[0] = point[0];
      head[1] = point[1];
      if (!project(tx, 0, tz)) continue;
      const dx = point[0] - head[0];
      const dy = point[1] - head[1];
      const length = Math.hypot(dx, dy);
      const across = (camera.f * wide) / point[2];
      ctx.setTransform(scale, 0, 0, scale, scale * head[0], scale * head[1]);
      ctx.rotate(Math.atan2(dy, dx) - Math.PI / 2);
      ctx.globalAlpha = weight * (dark ? 0.55 : 0.4);
      ctx.drawImage(beam, -across / 2, 0, across, length * 1.15);
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.globalAlpha = 1;
  }

  // Size
  let width = 0;
  let height = 0;
  let scale = 1;
  let end = 1;
  let level = 0;
  const measure = () => {
    width = innerWidth;
    height = innerHeight;
    const dpr = Math.min(phone ? 1.5 : 2, devicePixelRatio || 1) * (level >= 3 ? 0.5 : 1);
    scale = dpr;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    end = Math.max(1, page.offsetTop + page.offsetHeight - innerHeight);
    dirty = true;
  };

  const stages = followStages(signal, () => phone || level >= 2);

  /** One point of the world on the screen, into `point` (x, y, and its depth), or false behind. */
  function project(x: number, y: number, z: number) {
    const cy = Math.cos(camera.yaw);
    const sy = Math.sin(camera.yaw);
    const ct = Math.cos(camera.tilt);
    const st = Math.sin(camera.tilt);
    const dx = (mirror ? -x : x) - camera.x;
    const dy = y - camera.y;
    const dz = z - camera.z;
    const px = dx * cy - dz * sy;
    const z0 = dx * sy + dz * cy;
    const py = dy * ct + z0 * st;
    const pz = -dy * st + z0 * ct;
    if (pz < NEAR) return false;
    point[0] = camera.cx + (camera.f * px) / pz;
    point[1] = camera.cy - (camera.f * py) / pz;
    point[2] = pz;
    return true;
  }

  const styleInk: Ink[] = ['line', 'faint', 'accent', 'light'];
  /** How wide a glow is, times its line: narrower on a phone, where a halo crowds the shapes. */
  const glowWidth = phone ? 2.8 : 4.5;

  /**
   * The lines of one scene, each its own path, by style (orange over the rest). One path for many
   * lines would spread over the whole screen, and the GPU canvas draws such a path through a mask
   * of its whole extent, every frame: 30 fps at 5 megapixels where one path a line holds 60.
   */
  function strokeScene(scene: number, weight: number, dark: number, flicker: number) {
    for (let style = 0; style < 4; style++) {
      if (style === STYLE.faint && level >= 2) continue;
      ctx.strokeStyle = TABLE[styleInk[style]][dark];
      const glows = level === 0 && (style === STYLE.accent || style === STYLE.light);
      const lit = scene === SCENE.tunnel && style === STYLE.accent ? flicker : 1;
      const glow = 0.1 + 0.12 * (dark / STEPS);
      // An object's lines (a locker door's vents, handle and plate) go in one small path
      let open = -1;
      let alpha = 0;
      const finish = () => {
        if (open < 0) return;
        if (glows) {
          ctx.globalAlpha = alpha * glow;
          ctx.lineWidth = WIDTHS[style] * glowWidth;
          ctx.stroke();
        }
        ctx.globalAlpha = alpha;
        ctx.lineWidth = WIDTHS[style];
        ctx.stroke();
        open = -1;
      };
      for (let i = 0; i < lineCount; i++) {
        const o = i * SHAPE;
        if (lines[o + 2] !== scene || lines[o + 3] !== style) continue;
        if ((level >= 2 && lines[o + 4] & 2) || !shows(i)) continue;
        const group = lines[o + 4] >> GROUP;
        if (!group || group !== open) {
          finish();
          ctx.beginPath();
          alpha = weight * DEPTHS[depth[i]] * lit;
          open = group || 0;
        }
        traceLine(cam, camera, lines[o], lines[o + 1], (lines[o + 4] & 1) === 1, ctx);
        // A line of its own is drawn at once
        if (!group) finish();
      }
      finish();
    }
    ctx.globalAlpha = 1;
  }

  /** The scene's fills, each its own path (as its lines). */
  function fillScene(scene: number, weight: number, dark: number) {
    ctx.globalAlpha = weight;
    for (let i = 0; i < fillCount; i++) {
      const o = i * SHAPE;
      if (fills[o + 2] !== scene) continue;
      const kind = fills[o + 3];
      if (kind === 1 && level >= 2) continue;
      ctx.beginPath();
      if (!traceFill(cam, camera, fills[o], fills[o + 1], ctx, scratch)) continue;
      ctx.closePath();
      ctx.fillStyle = TABLE[kind === 0 ? 'fillLight' : 'wash'][dark];
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /**
   * Clips to an opening (the door, the tunnel's mouth) seen from here; false if it is behind. To its
   * box, on whole pixels: the camera looks straight down the walk there, so the box is the opening
   * (the mouth's cut corners aside), and a box clips on the GPU for free where a shape would build
   * a mask of the whole screen every frame.
   */
  function clipTo(quad: Float32Array, inCam: Float32Array) {
    toCamera(quad, camera, inCam);
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    for (let i = 0; i < inCam.length; i += 3) {
      if (inCam[i + 2] < NEAR) return false;
      const x = camera.cx + (camera.f * inCam[i]) / inCam[i + 2];
      const y = camera.cy - (camera.f * inCam[i + 1]) / inCam[i + 2];
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
    const l = Math.floor(left * scale) / scale;
    const t = Math.floor(top * scale) / scale;
    const r = Math.ceil(right * scale) / scale;
    const b = Math.ceil(bottom * scale) / scale;
    ctx.beginPath();
    ctx.rect(l, t, r - l, b - t);
    ctx.clip();
    view[0] = Math.max(view[0], l);
    view[1] = Math.max(view[1], t);
    view[2] = Math.min(view[2], r);
    view[3] = Math.min(view[3], b);
    return true;
  }

  /** Where a play's player or ball is at `t`, on the grass, into `point` via project. */
  function sample(frames: Frame[], t: number) {
    let i = 1;
    while (i < frames.length - 1 && frames[i].offset < t) i++;
    const a = frames[i - 1];
    const b = frames[i];
    const span = b.offset - a.offset;
    const k = span > 0 ? Math.min(1, Math.max(0, (t - a.offset) / span)) : 1;
    const e = k * k * (3 - 2 * k);
    const x = a.point[0] + (b.point[0] - a.point[0]) * e;
    const y = a.point[1] + (b.point[1] - a.point[1]) * e;
    return project(boardX(x), 0, boardZ(y));
  }

  /** The play on the grass: its runs, its passes drawing in, the players and the ball. */
  function drawPlay(progress: number, dark: number) {
    let part: Part | undefined;
    for (const one of parts) if (progress >= one.from && progress < one.to) part = one;
    if (!part) return;
    const span = part.to - part.from;
    const t = Math.min(1, Math.max(0, (progress - part.from) / span));
    // In and out softly at its ends
    const fade = Math.min(1, t / 0.08, (1 - t) / 0.06 + (part.to > 1 ? 1 : 0));
    if (fade <= 0) return;
    const line = TABLE.line[dark];
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Runs: where each attacker has run so far, dashed
    ctx.setLineDash(DASH);
    ctx.globalAlpha = fade;
    ctx.strokeStyle = line;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const id of PLAYER_IDS) {
      if (!id.startsWith('a')) continue;
      const frames = part.built.players[id];
      let down = false;
      for (let k = 0; k <= 24; k++) {
        const at = (t * k) / 24;
        if (!sample(frames, at)) {
          down = false;
          continue;
        }
        if (down) ctx.lineTo(point[0], point[1]);
        else ctx.moveTo(point[0], point[1]);
        down = true;
      }
    }
    ctx.stroke();
    ctx.setLineDash(SOLID);
    // Passes, drawn in as they fly
    ctx.strokeStyle = TABLE.accent[dark];
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    for (const pass of part.passes) {
      if (t <= pass.begin) continue;
      const k = Math.min(1, (t - pass.begin) / (pass.end - pass.begin));
      const upTo = Math.max(1, Math.round(k * 16));
      let down = false;
      for (let j = 0; j <= upTo; j++) {
        if (!project(pass.points[j * 2], 0, pass.points[j * 2 + 1])) {
          down = false;
          continue;
        }
        if (down) ctx.lineTo(point[0], point[1]);
        else ctx.moveTo(point[0], point[1]);
        down = true;
      }
    }
    ctx.stroke();
    // Players: attackers filled, defenders a ring with a cross
    const ground = GROUNDS[dark][STEPS];
    for (const id of PLAYER_IDS) {
      if (!sample(part.built.players[id], t)) continue;
      const r = Math.max(3, (camera.f * 0.55) / point[2]);
      const [x, y] = [point[0], point[1]];
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      if (id.startsWith('a')) {
        ctx.fillStyle = line;
        ctx.globalAlpha = fade;
        ctx.fill();
      } else {
        ctx.fillStyle = ground;
        ctx.fill();
        ctx.strokeStyle = line;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        const c = r * 0.38;
        ctx.moveTo(x - c, y - c);
        ctx.lineTo(x + c, y + c);
        ctx.moveTo(x + c, y - c);
        ctx.lineTo(x - c, y + c);
        ctx.stroke();
      }
    }
    if (sample(part.built.ball, t)) {
      ctx.beginPath();
      ctx.arc(point[0], point[1], Math.max(2.5, (camera.f * 0.3) / point[2]), 0, Math.PI * 2);
      ctx.fillStyle = TABLE.accent[dark];
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /** The crowd's lights, coming and going: only where the stands show. */
  function drawCrowd(now: number, dark: number, weight: number) {
    ctx.fillStyle = TABLE.light[dark];
    ctx.globalAlpha = weight;
    ctx.beginPath();
    for (let i = 0; i < crowd.length; i += 4) {
      const on = Math.sin(now / 260 + crowd[i + 3]) > 0.82;
      if (!on || !project(crowd[i], crowd[i + 1], crowd[i + 2])) continue;
      const r = Math.max(0.8, Math.min(3, (camera.f * 0.25) / point[2]));
      ctx.rect(point[0] - r, point[1] - r, r * 2, r * 2);
    }
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function draw(progress: number, now: number) {
    const dark = root.dataset.theme === 'dark';
    const shade = Math.round(groundAt(progress, dark) * STEPS);
    cameraAt(progress, width, height, mirror, camera);
    sceneWeights(progress, weights);
    const inTunnel = camera.z > PLACE.door - 1 && camera.z < PLACE.mouth + 1;
    // The tunnel hums: a breath of rumble, its lights flickering (level 0)
    let flicker = 1;
    if (level === 0 && inTunnel) {
      camera.y += Math.sin(now / 47) * 0.004 + Math.sin(now / 131) * 0.003;
      flicker = 0.86 + 0.14 * Math.sin(now / 90) * Math.sin(now / 37);
    }
    toCamera(points, camera, cam);
    const { f, cx, cy } = camera;
    for (let i = 0; i < lineCount; i++) {
      const first = lines[i * SHAPE];
      const count = lines[i * SHAPE + 1];
      let near = Infinity;
      let l = Infinity;
      let t = Infinity;
      let r = -Infinity;
      let b = -Infinity;
      for (let k = first * 3; k < (first + count) * 3; k += 3) {
        const z = cam[k + 2];
        if (z < near) near = z;
        if (z < NEAR) continue;
        const x = cx + (f * cam[k]) / z;
        const y = cy - (f * cam[k + 1]) / z;
        if (x < l) l = x;
        if (x > r) r = x;
        if (y < t) t = y;
        if (y > b) b = y;
      }
      depth[i] = depthOf(near);
      const o = i * 4;
      // Behind the screen in part: its cut end can land anywhere
      if (near < NEAR) {
        boxes[o] = boxes[o + 1] = -Infinity;
        boxes[o + 2] = boxes[o + 3] = Infinity;
      } else {
        boxes[o] = l;
        boxes[o + 1] = t;
        boxes[o + 2] = r;
        boxes[o + 3] = b;
      }
    }
    fullView();

    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.globalAlpha = 1;
    const pitchTint = Math.round(Math.min(1, Math.max(0, (progress - 0.5) / 0.12)) * STEPS);
    ctx.fillStyle = GROUNDS[shade][pitchTint];
    ctx.fillRect(0, 0, width, height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Furthest first: the pitch, seen through the tunnel's mouth (and the door) until out on it
    const throughDoor = camera.z < PLACE.door;
    const throughMouth = camera.z < PLACE.mouth;
    ctx.save();
    let seen = true;
    if (throughDoor) seen = clipTo(world.door, doorCam);
    if (seen && throughMouth) seen = clipTo(world.mouth, mouthCam);
    if (seen) {
      fillScene(SCENE.pitch, weights[SCENE.pitch], shade);
      if (level < 2) drawBeams(weights[SCENE.pitch], dark);
      strokeScene(SCENE.pitch, weights[SCENE.pitch], shade, 1);
      if (level === 0) drawCrowd(now, shade, weights[SCENE.pitch]);
      drawPlay(progress, shade);
    }
    ctx.restore();
    fullView();
    // The tunnel, through the door until in it
    if (weights[SCENE.tunnel] > 0.01) {
      ctx.save();
      if (!throughDoor || clipTo(world.door, doorCam)) {
        // The light at its end
        if (level === 0 && throughMouth) {
          toCamera(world.mouth, camera, mouthCam);
          let x = 0;
          let y = 0;
          let n = 0;
          let left = Infinity;
          let right = -Infinity;
          for (let i = 0; i < mouthCam.length; i += 3) {
            if (mouthCam[i + 2] < NEAR) continue;
            const sx = camera.cx + (camera.f * mouthCam[i]) / mouthCam[i + 2];
            x += sx;
            y += camera.cy - (camera.f * mouthCam[i + 1]) / mouthCam[i + 2];
            left = Math.min(left, sx);
            right = Math.max(right, sx);
            n++;
          }
          if (n) {
            const size = (right - left) * 3.2;
            ctx.globalAlpha = weights[SCENE.tunnel] * (0.5 + 0.5 * (shade / STEPS));
            ctx.drawImage(bloom, x / n - size / 2, y / n - size / 2, size, size);
            ctx.globalAlpha = 1;
          }
        }
        fillScene(SCENE.tunnel, weights[SCENE.tunnel], shade);
        strokeScene(SCENE.tunnel, weights[SCENE.tunnel], shade, flicker);
      }
      ctx.restore();
      fullView();
    }
    if (weights[SCENE.locker] > 0.01) {
      fillScene(SCENE.locker, weights[SCENE.locker], shade);
      strokeScene(SCENE.locker, weights[SCENE.locker], shade, 1);
    }
    // Stepping out of the tunnel: the light of the pitch floods in, and fades
    const out = (camera.z - (PLACE.mouth - 3)) / 7;
    if (level === 0 && out > 0 && out < 1) {
      const glow = Math.sin(out * Math.PI);
      const size = Math.max(width, height) * 1.6;
      ctx.globalAlpha = glow * (0.3 + 0.15 * (shade / STEPS));
      ctx.drawImage(bloom, (width - size) / 2, height * 0.42 - size / 2, size, size);
      ctx.globalAlpha = 1;
    }
  }

  // The loop: the walk eases toward the page, and draws only when something changed
  let target = 0;
  let at = -1;
  let theme = '';
  let dirty = true;
  let frame = 0;
  let last = 0;
  /** `walk-debug` in localStorage: each draw's time, for the measures (review/). */
  let debug: number[] | undefined;
  try {
    if (localStorage.getItem('walk-debug'))
      debug = (window as { __walkDraws?: number[] }).__walkDraws = [];
  } catch {}
  let forced = false;
  try {
    forced = localStorage.getItem('walk-quality') !== null;
  } catch {
    // Storage off: the governor decides
  }
  const times = new Float32Array(FRAMES);
  const sorted = new Float32Array(FRAMES);
  let filled = 0;
  let good = 0;
  const govern = (dt: number) => {
    if (forced) return;
    times[filled % FRAMES] = dt;
    filled++;
    if (filled < FRAMES) return;
    sorted.set(times);
    sorted.sort();
    const median = sorted[FRAMES >> 1];
    if (median > SLOW && level < 3) {
      setLevel(level + 1);
    } else if (median < GOOD && level > 0) {
      good += dt;
      if (good >= HOLD) setLevel(level - 1);
    } else good = 0;
  };
  function setLevel(next: number) {
    const resize = next >= 3 !== level >= 3;
    level = next;
    filled = 0;
    good = 0;
    canvas.dataset.quality = String(level);
    if (resize) measure();
    dirty = true;
  }

  const read = () => Math.min(1, Math.max(0, scrollY / end));
  const tick = (now: number) => {
    frame = 0;
    const dt = last ? now - last : 16.7;
    last = now;
    target = read();
    if (at < 0) at = target;
    const gap = target - at;
    // Within half a pixel of the page: there
    if (Math.abs(gap) * end > 0.5) at += gap * (1 - Math.exp(-dt / EASE));
    else at = target;
    const moving = at !== target;
    const themeNow = root.dataset.theme ?? '';
    // The tunnel's lights flicker while it is on screen, at full quality
    const alive = (level === 0 && at > 0.15 && at < 0.6) || debug !== undefined;
    if (moving || alive || dirty || themeNow !== theme) {
      const started = performance.now();
      draw(at, now);
      if (debug) debug.push(at, performance.now() - started);
      dirty = false;
      theme = themeNow;
      stages(at);
      const scene = sceneAt(at);
      if (root.dataset.scene !== scene) root.dataset.scene = scene;
      canvas.dataset.at = at.toFixed(3);
      if (dt < 250) govern(Math.max(dt, performance.now() - started));
    }
    if (moving || alive) frame = requestAnimationFrame(tick);
    else last = 0;
  };
  const wake = () => {
    if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
  };

  measure();
  canvas.dataset.quality = String(level);
  if (forced) {
    try {
      const want = localStorage.getItem('walk-quality');
      if (want && /^[0-3]$/.test(want)) setLevel(Number(want));
    } catch {}
  }
  tick(performance.now());
  canvas.dataset.drawn = '';
  root.dataset.journey = 'on';

  addEventListener('scroll', wake, { passive: true, signal });
  addEventListener(
    'resize',
    () => {
      measure();
      wake();
    },
    { signal },
  );
  document.addEventListener('visibilitychange', wake, { signal });
  const themed = new MutationObserver(() => {
    dirty = true;
    wake();
  });
  themed.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  // The page grows (an answer opens): the walk's length with it
  const sized = new ResizeObserver(() => {
    end = Math.max(1, page.offsetTop + page.offsetHeight - innerHeight);
    wake();
  });
  sized.observe(page);
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(frame);
    themed.disconnect();
    sized.disconnect();
    delete canvas.dataset.drawn;
    delete canvas.dataset.at;
    delete root.dataset.journey;
    delete root.dataset.scene;
  });
  return { quality: () => level };
}
