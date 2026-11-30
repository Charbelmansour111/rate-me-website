import { existsSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

import { sceneAt, scenes, WALK_SCRIPT } from '@/config/journey.config';
import {
  buildWorld,
  cameraAt,
  PLACE,
  SCENE,
  sceneWeights,
  SHAPE,
  toCamera,
  traceLine,
  type Camera,
} from '@/motion/scene/world';
import { createMatch, formation, playMatch, PLAYERS, STAND } from '@/motion/scene/match';

const camera = (): Camera => ({
  x: 0,
  y: 0,
  z: 0,
  tilt: 0,
  yaw: 0,
  f: 1,
  cx: 0,
  cy: 0,
  mirror: false,
});

describe('the walk, drawn (WEBSITE 31)', () => {
  it('fetches nothing: no frame, no file of the old photo walk is served', () => {
    expect(existsSync('public/journey')).toBe(false);
    expect(existsSync('src/motion/frames.worker.ts')).toBe(false);
  });

  it('has scenes that follow on from 0 to 1', () => {
    const list = Object.values(scenes);
    expect(list[0].from).toBe(0);
    expect(list.at(-1)!.to).toBe(1);
    for (let i = 1; i < list.length; i++) expect(list[i].from).toBe(list[i - 1].to);
    expect(sceneAt(0)).toBe('locker');
    expect(sceneAt(0.3)).toBe('tunnel');
    expect(sceneAt(1)).toBe('pitch');
  });

  it('builds a world of every scene, every shape with at least two real points', () => {
    const { points, lines, fills } = buildWorld();
    expect(points.every(Number.isFinite)).toBe(true);
    const scenesSeen = new Set<number>();
    for (let i = 0; i < lines.length; i += SHAPE) {
      expect(lines[i + 1]).toBeGreaterThanOrEqual(2);
      expect((lines[i] + lines[i + 1]) * 3).toBeLessThanOrEqual(points.length);
      scenesSeen.add(lines[i + 2]);
    }
    for (let i = 0; i < fills.length; i += SHAPE) expect(fills[i + 1]).toBeGreaterThanOrEqual(3);
    expect([...scenesSeen].sort()).toEqual([SCENE.locker, SCENE.tunnel, SCENE.pitch]);
    // Small enough to project every frame on a phone
    expect(points.length / 3).toBeLessThan(6000);
  });

  it('moves the camera smoothly forward: through the door, out of the tunnel, up over the pitch', () => {
    const at = (p: number) => cameraAt(p, 1440, 900, false, camera());
    let before = at(0);
    for (let p = 0.001; p <= 1; p += 0.001) {
      const now = at(p);
      // Never back, never a jump (a thousandth of the page moves it under half a metre)
      expect(now.z).toBeGreaterThanOrEqual(before.z - 1e-9);
      expect(Math.hypot(now.z - before.z, now.y - before.y)).toBeLessThan(0.5);
      expect(Math.abs(now.tilt - before.tilt)).toBeLessThan(0.01);
      before = now;
    }
    const through = (z: number) => {
      let p = 0;
      while (at(p).z < z) p += 0.001;
      return p;
    };
    // The door as the locker room's part of the page ends, the mouth as the tunnel's does
    expect(through(PLACE.door)).toBeGreaterThan(0.15);
    expect(through(PLACE.door)).toBeLessThan(0.22);
    expect(through(PLACE.mouth)).toBeGreaterThan(0.5);
    expect(through(PLACE.mouth)).toBeLessThan(0.59);
    // Over the goal, never through it
    const overGoal = at(through(PLACE.goalLine));
    expect(overGoal.y).toBeGreaterThan(2.44 + 0.5);
    // At the end, high over the pitch, looking down at the middle of it
    const end = at(1);
    const lookAt = end.z + end.y / Math.tan(end.tilt);
    expect(Math.abs(lookAt - PLACE.halfway)).toBeLessThan(12);
  });

  it('composes a tall screen for itself: the room fits its width, not a crop of the wide view', () => {
    const wide = cameraAt(0, 1440, 900, false, camera());
    const tall = cameraAt(0, 390, 844, false, camera());
    // The room, 8 m wide, from where the walk starts to its end wall: within the tall screen's width
    const roomOnTall = (8 * tall.f) / (PLACE.door - tall.z);
    expect(roomOnTall).toBeLessThan(390);
    expect(roomOnTall).toBeGreaterThan(390 * 0.4);
    expect(wide.f / 1440).toBeLessThan(tall.f / 390);
    // And over the pitch it rises higher, so the pitch fills the height
    expect(cameraAt(1, 390, 844, false, camera()).y).toBeGreaterThan(
      cameraAt(1, 1440, 900, false, camera()).y,
    );
  });

  it('crossfades the scenes: each fades as the camera leaves it, and only then', () => {
    const w = new Float32Array(3);
    expect([...sceneWeights(0, w)]).toEqual([1, 1, 1]);
    expect(sceneWeights(0.25, w)[SCENE.locker]).toBe(0);
    expect(sceneWeights(0.25, w)[SCENE.tunnel]).toBe(1);
    expect(sceneWeights(0.7, w)[SCENE.tunnel]).toBe(0);
    for (let p = 0; p <= 1; p += 0.01) {
      sceneWeights(p, w);
      for (const v of w) expect(v >= 0 && v <= 1).toBe(true);
    }
  });

  it('cuts lines where they go behind the camera, and draws only real points', () => {
    const world = buildWorld();
    const cam = new Float32Array(world.points.length);
    let bad = 0;
    let drawn = 0;
    const pen = {
      moveTo: (x: number, y: number) => {
        if (!Number.isFinite(x) || !Number.isFinite(y)) bad++;
        drawn++;
      },
      lineTo: (x: number, y: number) => {
        if (!Number.isFinite(x) || !Number.isFinite(y)) bad++;
        drawn++;
      },
    };
    for (const p of [0, 0.19, 0.3, 0.56, 0.6, 1]) {
      const c = cameraAt(p, 1440, 900, p > 0.5, camera());
      toCamera(world.points, c, cam);
      for (let i = 0; i < world.lines.length; i += SHAPE) {
        traceLine(cam, c, world.lines[i], world.lines[i + 1], (world.lines[i + 4] & 1) === 1, pen);
      }
    }
    expect(bad).toBe(0);
    expect(drawn).toBeGreaterThan(1000);
  });

  it('is a still to save data or on 2G, decided before the first paint', () => {
    const run = (connection: object | undefined) => {
      const root = { dataset: {} as Record<string, string> };
      new Function('document', 'navigator', WALK_SCRIPT)({ documentElement: root }, { connection });
      return 'walkStill' in root.dataset;
    };
    expect(run(undefined)).toBe(false);
    expect(run({ effectiveType: '4g' })).toBe(false);
    expect(run({ saveData: true })).toBe(true);
    expect(run({ effectiveType: '2g' })).toBe(true);
    expect(run({ effectiveType: 'slow-2g' })).toBe(true);
  });

  it('has its stills in the CSS, drawn, within their budget', () => {
    const css = readFileSync('src/app/walk-stills.css', 'utf8');
    for (const name of ['--walk-start', '--walk-end', '--walk-start-ground', '--walk-end-ground']) {
      // Light and dark, wide and tall
      expect(css.split(`${name}:`).length - 1).toBe(4);
    }
    expect(css).toContain('data:image/svg+xml');
    expect(css).not.toMatch(/\.(webp|avif|png|jpe?g)/);
    // Render-blocking: kept small
    // Render-blocking: kept small (WEBSITE 33: 15 KB with the crowd, arms up)
    expect(gzipSync(css).length).toBeLessThan(15_000);
  });
});

describe('the match on the pitch (WEBSITE 32)', () => {
  it('fields 11 a side, always (WEBSITE 36), round the middle where the camera looks', () => {
    expect(PLAYERS).toBe(11);
    for (const team of [0, 1] as const) {
      const players = formation(team);
      expect(players.length).toBe(22);
      for (let i = 0; i < players.length; i += 2) {
        expect(Math.abs(players[i])).toBeLessThan(34);
        expect(players[i + 1]).toBeGreaterThan(66);
        expect(players[i + 1]).toBeLessThan(135);
      }
    }
    const match = createMatch();
    for (let t = 0; t < 60; t += 0.5) {
      playMatch(match, t);
      expect([match.teams[0].length, match.teams[1].length]).toEqual([22, 22]);
    }
  });

  it('plays a scripted pass sequence: the ball goes from one player to the next, no jump', () => {
    const match = createMatch();
    let before = [...playMatch(match, 0).ball];
    for (let t = 0.02; t < 30; t += 0.02) {
      playMatch(match, t);
      const now = [...match.ball];
      expect(now.every(Number.isFinite)).toBe(true);
      expect(Math.hypot(now[0] - before[0], now[1] - before[1])).toBeLessThan(2);
      before = now;
    }
  });

  it('reuses its arrays every frame: nothing new is made', () => {
    const match = createMatch();
    const arrays = [match.teams[0], match.teams[1], match.ball, match.trail, match.pass];
    playMatch(match, 3.3);
    expect([match.teams[0], match.teams[1], match.ball, match.trail, match.pass]).toEqual(arrays);
    expect(match.teams[0]).toBe(arrays[0]);
  });

  it('has a stand of tiers behind the far goal for the crowd', () => {
    expect(STAND.tiers.length).toBeGreaterThanOrEqual(2);
    for (const [y, z] of STAND.tiers) {
      expect(y).toBeGreaterThan(0);
      expect(z).toBeGreaterThan(PLACE.farLine);
    }
  });
});
