/**
 * The pitch's match (WEBSITE 32): two teams, orange and cream, passing the ball along a short
 * scripted sequence (no physics), the formations leaning toward the ball, and a crowd in the stands
 * doing a wave. Pure numbers here, no drawing: src/motion/drawn-walk.ts draws it with one sprite per
 * team and one sprite row for the crowd; scripts/walk-stills.mjs takes the still formation from it.
 * No import, so the stills script can run it as it is.
 */

/** Pitch landmarks (m), as in ./world.ts: goal lines at z 48 and 153, touchlines at x ±34. */
const FAR = 153;
/**
 * The game is played round the middle, where the camera looks at the end of the walk: each team's
 * shape squeezed toward the halfway line (its keeper 30 m from it), never under the camera.
 */
const HALF = 100.5;
const SQUEEZE = 0.62;
const own = (team: 0 | 1, depth: number) =>
  team === 0 ? HALF - 30 + depth * SQUEEZE : HALF + 30 - depth * SQUEEZE;

/**
 * Eleven a side: orange defends the near goal, cream the far one. Each [x, depth from its own goal
 * line]: the keeper, four at the back, three in midfield, three up front.
 */
const ELEVEN: readonly (readonly [number, number])[] = [
  [0, 4],
  [-20, 18],
  [-7, 15],
  [7, 15],
  [20, 18],
  [-14, 31],
  [0, 28],
  [14, 31],
  [-18, 45],
  [0, 47],
  [18, 45],
];
/** Who plays in the smaller games (indices into ELEVEN). */
const SQUADS: Record<number, readonly number[]> = {
  11: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  7: [0, 1, 4, 6, 8, 9, 10],
  5: [0, 2, 6, 8, 10],
};

/** A team's players at rest, on the grass (x, z). */
export function formation(team: 0 | 1, size: 5 | 7 | 11): Float32Array {
  const squad = SQUADS[size];
  const out = new Float32Array(squad.length * 2);
  squad.forEach((index, i) => {
    const [x, depth] = ELEVEN[index];
    out[i * 2] = (team === 0 ? x : -x) * 0.8;
    out[i * 2 + 1] = own(team, depth);
  });
  return out;
}

/**
 * The pass sequence, by squad position: who has the ball after whom, [team, player]. Orange builds
 * up from the back, cream wins it and plays it back; the sequence loops. Positions refer to the
 * squad (so they exist in every size): 0 the keeper, then back to front.
 */
const SEQUENCE: readonly (readonly [0 | 1, number])[] = [
  [0, 0],
  [0, 1],
  [0, 2],
  [0, 3],
  [0, 4],
  [1, 2],
  [1, 1],
  [1, 3],
  [1, 4],
  [1, 2],
  [0, 1],
  [0, 3],
];
/** A pass, then a touch, in seconds. */
const PASS = 1.1;
const TOUCH = 0.45;
const BEAT = PASS + TOUCH;

export type Match = {
  size: 5 | 7 | 11;
  /** Each team's players now (x, z), worked out in place, and at rest. */
  teams: [Float32Array, Float32Array];
  rest: [Float32Array, Float32Array];
  /** The ball now (x, z), and where it was a moment ago (four points back, x, z each). */
  ball: Float32Array;
  trail: Float32Array;
  /** The pass under way: from (x, z) to (x, z), its team, how far along (0 to 1, 1 between passes). */
  pass: Float32Array;
  passTeam: number;
  passAlong: number;
};

export function createMatch(size: 5 | 7 | 11): Match {
  return {
    size,
    teams: [formation(0, size), formation(1, size)],
    rest: [formation(0, size), formation(1, size)],
    ball: new Float32Array(2),
    trail: new Float32Array(8),
    pass: new Float32Array(4),
    passTeam: 0,
    passAlong: 1,
  };
}

const ease = (k: number) => k * k * (3 - 2 * k);

/** Where a sequence step's player stands at rest. */
function base(match: Match, step: number, out: Float32Array, at: number) {
  const [team, position] = SEQUENCE[((step % SEQUENCE.length) + SEQUENCE.length) % SEQUENCE.length];
  const squad = SQUADS[match.size];
  const i = Math.min(position, squad.length - 1);
  const [x, depth] = ELEVEN[squad[i]];
  out[at] = (team === 0 ? x : -x) * 0.8;
  out[at + 1] = own(team, depth);
  return team;
}

const from = new Float32Array(2);
const to = new Float32Array(2);

/** The match at `time` (s): the ball, the pass, the players leaning toward the ball. No allocation. */
export function playMatch(match: Match, time: number) {
  const beats = time / BEAT;
  const step = Math.floor(beats);
  const into = (beats - step) * BEAT;
  match.passTeam = base(match, step, from, 0);
  base(match, step + 1, to, 0);
  const along = Math.min(1, into / PASS);
  match.passAlong = along;
  match.pass[0] = from[0];
  match.pass[1] = from[1];
  match.pass[2] = to[0];
  match.pass[3] = to[1];
  const ballAt = (k: number, out: Float32Array, o: number) => {
    const e = ease(Math.max(0, Math.min(1, k)));
    out[o] = from[0] + (to[0] - from[0]) * e;
    out[o + 1] = from[1] + (to[1] - from[1]) * e;
  };
  ballAt(along, match.ball, 0);
  for (let k = 0; k < 4; k++) ballAt(along - (k + 1) * 0.05, match.trail, k * 2);
  // The formations lean toward the ball and breathe a little
  for (let team = 0; team < 2; team++) {
    const rest = match.rest[team];
    const now = match.teams[team];
    for (let i = 0; i < now.length; i += 2) {
      const phase = time * 0.7 + i * 1.3 + team * 2;
      now[i] = rest[i] + (match.ball[0] - rest[i]) * 0.14 + Math.sin(phase) * 0.7;
      now[i + 1] = rest[i + 1] + (match.ball[1] - rest[i + 1]) * 0.08 + Math.cos(phase * 0.8) * 0.6;
    }
  }
  return match;
}

/**
 * The side stands (WEBSITE 33): rows of the crowd beyond each touchline, rising away from the pitch
 * along the stands of ./world.ts (from 1.2 m up at 40 m out to 14 m up at 56 m out), from near the
 * near goal to past the far one. Each [x out from the middle, y]: the lowest row first.
 */
export const SIDE_ROWS: readonly (readonly [number, number])[] = Array.from(
  { length: 6 },
  (_, k) => [40 + k * 3.2, 1.2 + k * 2.6],
);
/** Where the side stands run along the pitch (z), and the length a crowd segment covers (m). */
export const SIDE_FROM = 52;
export const SIDE_TO = 162;
export const SEGMENT = 8;

/** The crowd's stand behind the far goal: its tiers (y, z), and its width (x from -W to W). */
export const STAND = {
  width: 38,
  tiers: [
    [2.2, FAR + 10],
    [6.4, FAR + 15],
    [10.6, FAR + 20],
  ] as const,
};
