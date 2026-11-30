import { sceneAt } from '@/config/journey.config';

import {
  createMatch,
  playMatch,
  SEGMENT,
  SIDE_FROM,
  SIDE_ROWS,
  SIDE_TO,
  STAND,
  type Match,
} from './scene/match';
import {
  buildWorld,
  DEPTHS,
  FILL_INK,
  STYLE_INK,
  depthOf,
  FLOODS,
  GROUND,
  GROUP,
  INK,
  type Ink,
  WIDTHS,
  cameraAt,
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
 * The quality governor (WEBSITE 36) watches the frames in windows of 5 s: when a window's median is
 * over 22 ms it takes one step, and never steps back in the session (sessionStorage keeps it). Its
 * steps, in order: (1) a thinner crowd, (2) no glow, flicker, blooms or trails, (3) none of the
 * pitch's secondary detail (faint lines, joints, nets, grass bands, beams; the panels' colours then
 * change once a stage), (4) half the resolution. Each fades in over FADE ms, never a pop. It never
 * touches the match: eleven a side, always, playing. `walk-quality` in localStorage holds a step
 * (the tests).
 */

/** A window of frames the governor judges (ms), the median over which a step is taken (ms). */
const WINDOW = 5000;
const SLOW = 22;
/** How long a step takes to fade in (ms). */
const FADE = 900;
/** The governor's last step: half the resolution. */
const LAST = 4;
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
/**
 * The crowd's sprite rows (WEBSITE 33): figures 20 px apart (1.6 m in the stands: drawn larger than life, so they read), in three phases
 * of the wave: arms down, arms half up, arms up; 64 px tall for 3.2 m.
 */
const CROWD_W = 720;
const CROWD_H = 64;
const FIGURE = 20;
const FIGURE_M = 1.6;
const FIGURE_H = 3.2;
/** The crowd sprite's sizes (WEBSITE 35). */
const MIPS = [2, 1, 0.5, 0.25];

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
  // The walk is the same in Arabic as in English: mirroring the room would print the shirts'
  // numbers backwards (the room is symmetrical, nothing needs the flip)
  const mirror = false;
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
  const point = new Float32Array(3);
  // The match's sprites (WEBSITE 32): a player of each team, and the crowd's row of figures, still
  // and with arms up; made once a theme, drawn scaled
  const sprites = [document.createElement('canvas'), document.createElement('canvas')];
  // Each phase at four sizes (2, 1, 1/2, 1/4), so a row is drawn from the size nearest its own:
  // never enlarged, never shrunk past half (WEBSITE 35: crisp, not smeared)
  const crowd = [0, 1, 2].map(() => MIPS.map(() => document.createElement('canvas')));
  let spriteTheme = '';
  /** Which crowd sprites are painted for the theme now (phase * MIPS.length + size). */
  const painted = new Uint8Array(3 * MIPS.length);
  let match: Match | undefined;
  function paintSprites() {
    const dark = root.dataset.theme === 'dark';
    const want = dark ? 'dark' : 'light';
    if (spriteTheme === want) return;
    spriteTheme = want;
    const ink = dark ? '#0b0b0c' : '#0b0b0c';
    const fills = ['#ff5a00', dark ? '#f6f1e8' : '#fffcf7'];
    sprites.forEach((sprite, team) => {
      sprite.width = sprite.height = 48;
      const s = sprite.getContext('2d')!;
      s.clearRect(0, 0, 48, 48);
      s.beginPath();
      s.arc(24, 24, 19, 0, Math.PI * 2);
      s.fillStyle = fills[team];
      s.fill();
      s.lineWidth = 4;
      s.strokeStyle = team === 0 ? ink : dark ? '#0b0b0c' : '#3a3530';
      s.stroke();
    });
    // The crowd's sprites are painted as they are first needed (crowdSprite, below)
    painted.fill(0);
  }

  /**
   * One of the crowd's sprites, painted the first time it is drawn (WEBSITE 36): a phase of the wave
   * at one of its sizes. A sprite at a time, so no task paints all twelve at once.
   */
  function crowdSprite(phase: number, m: number) {
    const row = crowd[phase][m];
    if (painted[phase * MIPS.length + m]) return row;
    painted[phase * MIPS.length + m] = 1;
    const dark = root.dataset.theme === 'dark';
    // People, not shapes (WEBSITE 36): a small head clear of the shoulders, a narrow torso with
    // rounded shoulders, thin arms for the wave, room between them; a scarf on one in four. A warm
    // brown ink by day, lighter than black; by night a warm mid tone, quieter than the panels
    const figure = dark ? '#6f6656' : 'rgba(52, 38, 27, 0.82)';
    const scarves = ['#ff5a00', dark ? '#f6f1e8' : '#ffb27a'];
    const k = MIPS[m];
    row.width = CROWD_W * k;
    row.height = CROWD_H * k;
    const c = row.getContext('2d')!;
    c.setTransform(k, 0, 0, k, 0, 0);
    c.lineCap = 'round';
    for (let i = 0; i * FIGURE < CROWD_W; i++) {
      const x = i * FIGURE + FIGURE / 2;
      // A little up or down, so a row is people, not a pattern
      const y = 30 + ((i * 7) % 4);
      c.fillStyle = figure;
      c.strokeStyle = figure;
      // The head, then the shoulders and the torso below a short neck
      c.beginPath();
      c.arc(x, y, 4.4, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.moveTo(x - 6.5, CROWD_H);
      c.lineTo(x - 6.5, y + 13);
      c.quadraticCurveTo(x - 6.5, y + 7.5, x - 1.5, y + 7.5);
      c.lineTo(x + 1.5, y + 7.5);
      c.quadraticCurveTo(x + 6.5, y + 7.5, x + 6.5, y + 13);
      c.lineTo(x + 6.5, CROWD_H);
      c.closePath();
      c.fill();
      // The arms: down (along the body, not drawn), half up, up
      const reach = [0, 0.55, 1][phase];
      if (reach) {
        c.lineWidth = 2.2;
        c.beginPath();
        c.moveTo(x - 5.5, y + 10);
        c.lineTo(x - 6 - 5 * (1 - reach), y + 10 - 20 * reach);
        c.moveTo(x + 5.5, y + 10);
        c.lineTo(x + 6 + 5 * (1 - reach), y + 10 - 20 * reach);
        c.stroke();
      }
      // A scarf on one in four, orange or cream
      if (i % 4 === 1) {
        c.fillStyle = scarves[(i >> 2) % 2];
        c.fillRect(x - 5.5, y + 7.5, 11, 3.2);
      }
    }
    return row;
  }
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
      // Soft light, not an accent: the panels in front stay brighter than it (WEBSITE 34)
      ctx.globalAlpha = weight * (dark ? 0.22 : 0.3) * keep(3);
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
  // The governor's step, when it was taken, and the time now (the loop's), for its fades
  let level = 0;
  let changedAt = Number.NEGATIVE_INFINITY;
  let clock = 0;
  /** How much of step `step`'s feature is still there: 1 before it, 0 once it has faded out. */
  const keep = (step: number) =>
    level < step ? 1 : level > step ? 0 : Math.max(0, 1 - (clock - changedAt) / FADE);
  const measure = () => {
    width = innerWidth;
    height = innerHeight;
    const dpr = Math.min(phone ? 1.5 : 2, devicePixelRatio || 1) * (level >= LAST ? 0.5 : 1);
    scale = dpr;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    end = Math.max(1, page.offsetTop + page.offsetHeight - innerHeight);
    dirty = true;
  };

  const stages = followStages(signal, () => phone || level >= 3);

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

  /** How wide a glow is, times its line: narrower on a phone, where a halo crowds the shapes. */
  const glowWidth = phone ? 2.8 : 4.5;

  /**
   * The lines of one scene, each its own path, by style (orange over the rest). One path for many
   * lines would spread over the whole screen, and the GPU canvas draws such a path through a mask
   * of its whole extent, every frame: 30 fps at 5 megapixels where one path a line holds 60.
   */
  function strokeScene(scene: number, weight: number, dark: number, flicker: number) {
    const detail = keep(3);
    const shine = keep(2);
    for (let style = 0; style < STYLE_INK.length; style++) {
      const secondary = style === STYLE.faint || style === STYLE.glint;
      if (secondary && detail <= 0) continue;
      const colour = TABLE[STYLE_INK[style]][dark];
      ctx.strokeStyle = colour;
      const glows =
        shine > 0 && (style === STYLE.accent || style === STYLE.light || style === STYLE.lamp);
      // A light strip glows orange round its cream-white core (WEBSITE 34)
      const halo = style === STYLE.lamp ? TABLE.accent[dark] : colour;
      const lit = scene === SCENE.tunnel && style === STYLE.accent ? flicker : 1;
      // In the dark, a light strip's halo stays low: the room behind the hero stays darker than it
      const glow =
        style === STYLE.lamp ? 0.11 + 0.04 * (dark / STEPS) : 0.1 + 0.12 * (dark / STEPS);
      // An object's lines (a locker door's vents, handle and plate) go in one small path
      let open = -1;
      let alpha = 0;
      const finish = () => {
        if (open < 0) return;
        if (glows) {
          ctx.strokeStyle = halo;
          ctx.globalAlpha = alpha * glow * shine;
          ctx.lineWidth = WIDTHS[style] * glowWidth;
          ctx.stroke();
          ctx.strokeStyle = colour;
        }
        ctx.globalAlpha = alpha;
        ctx.lineWidth = WIDTHS[style];
        ctx.stroke();
        open = -1;
      };
      for (let i = 0; i < lineCount; i++) {
        const o = i * SHAPE;
        if (lines[o + 2] !== scene || lines[o + 3] !== style) continue;
        const fine = (lines[o + 4] & 2) !== 0;
        if ((fine && detail <= 0) || !shows(i)) continue;
        // A detail line fading out is drawn on its own, at its own alpha
        const group = fine && detail < 1 ? 0 : lines[o + 4] >> GROUP;
        if (!group || group !== open) {
          finish();
          ctx.beginPath();
          alpha = weight * DEPTHS[depth[i]] * lit * (fine || secondary ? detail : 1);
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
      // The grass bands and the beams' wash are secondary detail (step 3)
      const fade = kind === 1 ? keep(3) : 1;
      if (fade <= 0) continue;
      ctx.beginPath();
      if (!traceFill(cam, camera, fills[o], fills[o + 1], ctx, scratch)) continue;
      ctx.closePath();
      ctx.fillStyle = TABLE[FILL_INK[kind]][dark];
      ctx.globalAlpha = weight * fade;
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

  /**
   * The match (WEBSITE 32, src/motion/scene/match.ts): two teams passing, one sprite per team
   * (made once a theme), the ball with a short trail, the pass a thin line. Its size follows the
   * device and the governor; below that, the formation stands still.
   */
  function drawMatch(now: number, dark: number, weight: number) {
    // Eleven a side, always, playing (WEBSITE 36): the governor never touches the match
    if (!match) match = createMatch();
    playMatch(match, now / 1000);
    // How many are on the pitch, for the tests and the measures (written only if it changed)
    const count = `${match.teams[0].length / 2}v${match.teams[1].length / 2}`;
    if (canvas.dataset.players !== count) canvas.dataset.players = count;
    const trails = keep(2);
    paintSprites();
    ctx.globalAlpha = weight;
    // The pass under way: a thin trail from the passer to the ball, in the passer's colour
    if (trails > 0 && match.passAlong < 1 && project(match.pass[0], 0, match.pass[1])) {
      const fx = point[0];
      const fy = point[1];
      if (project(match.ball[0], 0, match.ball[1])) {
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(point[0], point[1]);
        ctx.strokeStyle = match.passTeam === 0 ? TABLE.accent[dark] : TABLE.line[dark];
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = weight * 0.7 * trails;
        ctx.stroke();
        ctx.globalAlpha = weight;
      }
    }
    // The players: each team's sprite, the nearest drawn last
    for (let team = 0; team < 2; team++) {
      const sprite = sprites[team];
      const players = match.teams[team];
      for (let i = 0; i < players.length; i += 2) {
        if (!project(players[i], 0.9, players[i + 1])) continue;
        const r = Math.max(3, (camera.f * 0.7) / point[2]);
        ctx.drawImage(sprite, point[0] - r, point[1] - r, r * 2, r * 2);
      }
    }
    // The ball, and its short trail
    ctx.strokeStyle = TABLE.light[dark];
    ctx.lineWidth = 2;
    ctx.globalAlpha = weight * 0.5 * trails;
    ctx.beginPath();
    let down = false;
    for (let k = 3; k >= 0; k--) {
      if (!project(match.trail[k * 2], 0.2, match.trail[k * 2 + 1])) continue;
      if (down) ctx.lineTo(point[0], point[1]);
      else ctx.moveTo(point[0], point[1]);
      down = true;
    }
    if (project(match.ball[0], 0.2, match.ball[1])) {
      if (down) ctx.lineTo(point[0], point[1]);
      ctx.stroke();
      ctx.globalAlpha = weight;
      ctx.beginPath();
      ctx.arc(point[0], point[1], Math.max(2, (camera.f * 0.3) / point[2]), 0, Math.PI * 2);
      ctx.fillStyle = TABLE.light[dark];
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /**
   * One row of the crowd from (x0, z0) to (x1, z1) at height y, in segments of SEGMENT m: each
   * segment the sprite row laid along it in perspective (one transform, one drawImage), its phase
   * and its bounce from the wave. Nothing is allocated.
   */
  function crowdRow(
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    y: number,
    row: number,
    t: number,
    still: boolean,
  ) {
    const length = Math.hypot(x1 - x0, z1 - z0);
    const segments = Math.max(1, Math.round(length / SEGMENT));
    // Whole figures in each segment, so no figure is cut where two segments meet
    const per = Math.max(1, Math.round(length / segments / FIGURE_M));
    const source = per * FIGURE;
    for (let k = 0; k < segments; k++) {
      const a = k / segments;
      const b = (k + 1) / segments;
      if (!project(x0 + (x1 - x0) * a, y, z0 + (z1 - z0) * a)) continue;
      const ax = point[0];
      const ay = point[1];
      if (!project(x0 + (x1 - x0) * b, y, z0 + (z1 - z0) * b)) continue;
      const bx = point[0];
      const by = point[1];
      // Off the screen: nothing to draw
      if (Math.max(ax, bx) < 0 || Math.min(ax, bx) > width || Math.max(ay, by) < 0) continue;
      const mx = x0 + (x1 - x0) * (a + b) * 0.5;
      const mz = z0 + (z1 - z0) * (a + b) * 0.5;
      if (!project(mx, y + FIGURE_H, mz)) continue;
      const tx = point[0];
      const ty = point[1];
      if (!project(mx, y, mz)) continue;
      const ux = tx - point[0];
      const uy = ty - point[1];
      // The wave: a crest along the row, the rows a little apart; up, half, down, and a bounce
      const crest = still ? 1 : Math.sin(t * 3 - k * 0.55 - row * 0.4);
      const phase = crest > 0.45 ? 2 : crest > -0.2 ? 1 : 0;
      const bounce = still ? 0 : Math.max(0, crest) * 3;
      const sx = ((k * 7 + row * 3) % (CROWD_W / FIGURE - per)) * FIGURE;
      const ma = (bx - ax) / source;
      const mb = (by - ay) / source;
      // The sprite's top at the figures' heads, its bottom on the row's floor (WEBSITE 36: it was
      // upside down, which drew shoulders as bowls with the heads under them)
      const mc = -ux / CROWD_H;
      const md = -uy / CROWD_H;
      ctx.setTransform(
        scale * ma,
        scale * mb,
        scale * mc,
        scale * md,
        scale * (ax - mc * CROWD_H),
        scale * (ay - md * CROWD_H - bounce),
      );
      // The sprite size nearest the row's height on the screen, at or above it
      const tall = Math.hypot(ux, uy) * scale;
      let m = MIPS.length - 1;
      while (m > 0 && CROWD_H * MIPS[m] < tall) m--;
      const k2 = MIPS[m];
      ctx.drawImage(
        crowdSprite(phase, m),
        sx * k2,
        0,
        source * k2,
        CROWD_H * k2,
        0,
        0,
        source,
        CROWD_H,
      );
    }
  }

  /**
   * The crowd (WEBSITE 33, 36): the side stands beyond each touchline, four rows rising (two on a
   * phone, whose screen shows a narrow stand a side), and a stand behind the far goal. The
   * governor's first step thins it: every other row fades out. It always waves.
   */
  function drawCrowd(now: number, weight: number) {
    paintSprites();
    const t = now / 1000;
    const thin = keep(1);
    const rows = phone ? 2 : SIDE_ROWS.length;
    // The far rows first, so the near ones stand in front
    for (let r = rows - 1; r >= 0; r--) {
      const fade = r % 2 ? thin : 1;
      if (fade <= 0) continue;
      ctx.globalAlpha = weight * fade;
      const [out, y] = SIDE_ROWS[r];
      for (const s of [-1, 1]) crowdRow(s * out, SIDE_TO, s * out, SIDE_FROM, y, r, t, false);
    }
    const tiers = phone ? 2 : STAND.tiers.length;
    for (let tier = tiers - 1; tier >= 0; tier--) {
      const fade = tier % 2 ? thin : 1;
      if (fade <= 0) continue;
      ctx.globalAlpha = weight * fade;
      const [y, z] = STAND.tiers[tier];
      crowdRow(-STAND.width, z, STAND.width, z, y, tier + 10, t, false);
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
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
    if (keep(2) > 0 && inTunnel) {
      camera.y += Math.sin(now / 47) * 0.004 + Math.sin(now / 131) * 0.003;
      flicker = 1 - keep(2) * 0.14 * (1 - Math.sin(now / 90) * Math.sin(now / 37));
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
      if (keep(3) > 0) drawBeams(weights[SCENE.pitch], dark);
      strokeScene(SCENE.pitch, weights[SCENE.pitch], shade, 1);
      if (camera.z > PLACE.mouth - 6) drawCrowd(now, weights[SCENE.pitch]);
      if (camera.z > PLACE.mouth - 6) drawMatch(now, shade, weights[SCENE.pitch]);
    }
    ctx.restore();
    fullView();
    // The tunnel, through the door until in it
    if (weights[SCENE.tunnel] > 0.01) {
      ctx.save();
      if (!throughDoor || clipTo(world.door, doorCam)) {
        // The light at its end
        if (keep(2) > 0 && throughMouth) {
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
            // Smaller and softer (WEBSITE 34): the panels in front stay brighter than it. It fades
            // as the mouth outgrows the screen, or its middle would haze the whole of it
            const size = (right - left) * 1.8;
            const fit = Math.max(0, 1 - (right - left) / width);
            ctx.globalAlpha =
              weights[SCENE.tunnel] * fit * keep(2) * (0.13 + 0.09 * (shade / STEPS));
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
    // Stepping out of the tunnel: the light of the pitch floods in, and fades. A hint only
    // (WEBSITE 34): over the whole screen, more would lift the ground above the panels in front
    const out = (camera.z - (PLACE.mouth - 3)) / 7;
    if (keep(2) > 0 && out > 0 && out < 1) {
      const glow = Math.sin(out * Math.PI);
      const size = Math.max(width, height) * 1.6;
      ctx.globalAlpha = glow * keep(2) * (0.08 + 0.04 * (shade / STEPS));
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
  // A window of frames (WEBSITE 36): 5 s of them, then its median, then the next window
  const times = new Float32Array(600);
  let count = 0;
  let span = 0;
  const govern = (dt: number) => {
    if (forced || level >= LAST) return;
    if (count < times.length) times[count++] = dt;
    span += dt;
    if (span < WINDOW) return;
    const median = times.subarray(0, count).sort()[count >> 1];
    count = 0;
    span = 0;
    if (median > SLOW) setLevel(level + 1);
  };
  function setLevel(next: number, at = clock) {
    if (next >= LAST && level < LAST) fadeResolution();
    const resize = next >= LAST !== level >= LAST;
    level = next;
    changedAt = at;
    canvas.dataset.quality = String(level);
    // Never back up in this session, even on the next page
    try {
      if (!forced) sessionStorage.setItem('walk-level', String(level));
    } catch {}
    if (resize) measure();
    dirty = true;
  }
  /** Half the resolution, crossfaded: the last frame at full resolution fades out over it. */
  function fadeResolution() {
    const ghost = document.createElement('canvas');
    ghost.width = canvas.width;
    ghost.height = canvas.height;
    ghost.getContext('2d')?.drawImage(canvas, 0, 0);
    ghost.className = canvas.className;
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.transition = `opacity ${FADE}ms`;
    canvas.after(ghost);
    requestAnimationFrame(() => requestAnimationFrame(() => (ghost.style.opacity = '0')));
    setTimeout(() => ghost.remove(), FADE + 200);
  }

  const read = () => Math.min(1, Math.max(0, scrollY / end));
  const tick = (now: number) => {
    frame = 0;
    const dt = last ? now - last : 16.7;
    last = now;
    clock = now;
    target = read();
    if (at < 0) at = target;
    const gap = target - at;
    // Within half a pixel of the page: there
    if (Math.abs(gap) * end > 0.5) at += gap * (1 - Math.exp(-dt / EASE));
    else at = target;
    const moving = at !== target;
    const themeNow = root.dataset.theme ?? '';
    // The tunnel's lights flicker while it is on screen, at full quality
    // The tunnel's lights flicker; on the pitch the match is played and the crowd waves
    const fading = clock - changedAt < FADE;
    const alive =
      (keep(2) > 0 && at > 0.15 && at < 0.6) || at > 0.55 || fading || debug !== undefined;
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

  // A step the governor took earlier in this session stays (WEBSITE 36); a first visit starts at
  // full quality, as a strong computer should
  try {
    const kept = Number(sessionStorage.getItem('walk-level'));
    if (!forced && kept > 0 && kept <= LAST) level = kept;
  } catch {}
  measure();
  canvas.dataset.quality = String(level);
  if (forced) {
    try {
      const want = localStorage.getItem('walk-quality');
      if (want && /^[0-4]$/.test(want)) setLevel(Number(want), Number.NEGATIVE_INFINITY);
    } catch {}
  }
  // The first frame in a task of its own, apart from building the world (WEBSITE 37): the still
  // stays until it is drawn
  frame = requestAnimationFrame((now) => {
    frame = 0;
    tick(now);
    canvas.dataset.drawn = '';
    root.dataset.journey = 'on';
  });
  // Made ahead, while the page is idle (WEBSITE 35, 36): the players' sprites, then the crowd's
  // most used sizes, one sprite per idle moment and only when it has time to spare, so none of it
  // becomes a long task while the page loads on a slow phone
  const ahead = [1, 2, 0].flatMap((phase) => (phone ? [2, 1] : [1, 2]).map((m) => [phase, m]));
  const prepare = (deadline?: IdleDeadline) => {
    if (signal.aborted) return;
    paintSprites();
    while (ahead.length && (!deadline || deadline.timeRemaining() > 12)) {
      const [phase, m] = ahead.shift()!;
      crowdSprite(phase, m);
      if (!deadline) break;
    }
    if (!ahead.length) return;
    if ('requestIdleCallback' in window) requestIdleCallback(prepare, { timeout: 6000 });
    else setTimeout(prepare, 400);
  };
  if ('requestIdleCallback' in window) requestIdleCallback(prepare, { timeout: 6000 });
  else setTimeout(prepare, 1200);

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
