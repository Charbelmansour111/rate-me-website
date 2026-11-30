/**
 * The drawn walk's world (WEBSITE 31): the locker room, the tunnel and the pitch as lines in metres,
 * the camera's path through them with the scroll, and the projection that turns both into lines on
 * a screen. Pure, with no import, so the page's canvas (src/motion/drawn-walk.ts) and the script
 * that writes the CSS stills (scripts/walk-stills.mjs) draw exactly the same thing.
 *
 * Axes: x to the right, y up (the floor is 0), z forward, the way the walk goes. The locker room
 * runs from z -3 to 9, its door into the tunnel at 9; the tunnel to its bright mouth at 41; the
 * pitch's near goal line at 48, its halfway line at 100.5, its far goal line at 153.
 */

/** How a line is drawn (its colour, width and glow come from the renderer). */
export const STYLE = {
  /** The drawing's main line: ink on a light ground, cream on a dark one. */
  line: 0,
  /** Secondary detail, thinner and fainter: the first thing the quality governor drops. */
  faint: 1,
  /** Orange, thick, with a glow: what leads the eye. */
  accent: 2,
  /** A light (strips, lamps, the tunnel's mouth): cream, glowing. */
  light: 3,
} as const;
export type Style = (typeof STYLE)[keyof typeof STYLE];
/** How a shape is filled. */
export const FILL = {
  /** A lamp or a light strip. */
  light: 0,
  /** The pitch's mowing bands, a floodlight's beam: a breath of colour. */
  wash: 1,
} as const;
export type Fill = (typeof FILL)[keyof typeof FILL];

/** Colours, as [r, g, b, a], on a paper ground and on a night one; mixed by how dark the ground is. */
export const INK = {
  line: [
    [11, 11, 12, 0.5],
    [245, 236, 217, 0.62],
  ],
  faint: [
    [11, 11, 12, 0.2],
    [245, 236, 217, 0.22],
  ],
  accent: [
    [255, 90, 0, 0.92],
    [255, 106, 26, 0.95],
  ],
  light: [
    [255, 120, 40, 0.8],
    [255, 244, 222, 0.92],
  ],
  fillLight: [
    [255, 138, 61, 0.1],
    [255, 241, 214, 0.32],
  ],
  wash: [
    [11, 11, 12, 0.035],
    [245, 236, 217, 0.035],
  ],
} as const;
export type Ink = keyof typeof INK;
/** The ground: paper or night, the locker room warmer, the pitch a touch green. */
export const GROUND = {
  paper: { room: [246, 240, 230], pitch: [238, 241, 230] },
  night: { room: [20, 18, 16], pitch: [11, 17, 13] },
} as const;
/** Each style's width (CSS px): line, faint, accent, light. */
export const WIDTHS = [2.2, 1.3, 3.4, 2.6];
/** How strongly a line is drawn by how near it is (m): near, middle, far. */
export const DEPTHS = [1, 0.72, 0.42];
export const depthOf = (z: number) => (z < 14 ? 0 : z < 40 ? 1 : 2);

export const SCENE = { locker: 0, tunnel: 1, pitch: 2 } as const;
export type SceneIndex = (typeof SCENE)[keyof typeof SCENE];

/** Where things are, in metres along z. */
export const PLACE = {
  roomFrom: -3,
  door: 9,
  mouth: 41,
  goalLine: 48,
  halfway: 100.5,
  farLine: 153,
} as const;

type V3 = readonly [number, number, number];

/**
 * The world as flat arrays, built once: every point (x, y, z), and every shape as a run of points
 * with its scene, its style and whether it is detail (dropped first) and closed.
 */
export type World = {
  points: Float32Array;
  /** Per line: first point, point count, scene, style, flags (1 closed, 2 detail). */
  lines: Int32Array;
  /** Per fill: first point, point count, scene, fill, flags (2 detail). */
  fills: Int32Array;
  /** The door into the tunnel and the tunnel's mouth, four points each: what the next scene is seen through. */
  door: Float32Array;
  mouth: Float32Array;
};

/** Five numbers a shape. */
export const SHAPE = 5;
/**
 * A line's flags: 1 closed, 2 detail, and from this bit up the object it belongs to (a locker
 * door's vents, handle and plate; a boot), whose lines are drawn as one small path.
 */
export const GROUP = 2;

class Builder {
  points: number[] = [];
  lines: number[] = [];
  fills: number[] = [];
  scene: SceneIndex = 0;
  /** The object the next lines belong to (0: none): drawn as one small path (`GROUP`). */
  private current = 0;
  private groups = 0;
  group() {
    this.current = ++this.groups;
  }
  ungroup() {
    this.current = 0;
  }
  private add(list: number[], pts: readonly V3[], kind: number, flags: number) {
    list.push(this.points.length / 3, pts.length, this.scene, kind, flags);
    for (const [x, y, z] of pts) this.points.push(x, y, z);
  }
  line(style: Style, pts: readonly V3[], { closed = false, detail = false } = {}) {
    this.add(this.lines, pts, style, (closed ? 1 : 0) | (detail ? 2 : 0) | (this.current << GROUP));
  }
  fill(fill: Fill, pts: readonly V3[], { detail = false } = {}) {
    this.add(this.fills, pts, fill, detail ? 2 : 0);
  }
}

/** A circle on the ground (y = 0), or an arc of one, from angle `a` to `b` (0 is +x). */
function groundArc(cx: number, cz: number, r: number, a = 0, b = Math.PI * 2, steps = 40): V3[] {
  const out: V3[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = a + ((b - a) * i) / steps;
    out.push([cx + Math.cos(t) * r, 0, cz + Math.sin(t) * r]);
  }
  return out;
}

/** A shape drawn in a plane: `at(u, v)` places its 2D points. */
const placed = (shape: readonly (readonly [number, number])[], at: (u: number, v: number) => V3) =>
  shape.map(([u, v]) => at(u, v));

/** A shirt, 1 wide and 1.1 tall, its collar at (0, 0), hanging down (v down). */
const SHIRT: [number, number][] = [
  [-0.14, 0],
  [-0.5, 0.12],
  [-0.62, 0.42],
  [-0.4, 0.5],
  [-0.36, 0.36],
  [-0.36, 1.1],
  [0.36, 1.1],
  [0.36, 0.36],
  [0.4, 0.5],
  [0.62, 0.42],
  [0.5, 0.12],
  [0.14, 0],
  [0, 0.12],
  [-0.14, 0],
];

/** Shorts, 1 wide and 1 tall, the waistband at the top (v down). */
const SHORTS: [number, number][] = [
  [-0.5, 0],
  [0.5, 0],
  [0.56, 1],
  [0.08, 1],
  [0, 0.42],
  [-0.08, 1],
  [-0.56, 1],
];
/** A football boot side on, 0.55 long (u along it, v up). */
const BOOT: [number, number][] = [
  [0, 0],
  [0.5, 0],
  [0.55, 0.05],
  [0.4, 0.09],
  [0.24, 0.12],
  [0.16, 0.22],
  [0.02, 0.22],
];
/** A water bottle, 0.07 wide and 0.21 tall, standing (v up), and its cap. */
const BOTTLE: [number, number][] = [
  [-0.035, 0],
  [0.035, 0],
  [0.035, 0.18],
  [0.02, 0.21],
  [-0.02, 0.21],
  [-0.035, 0.18],
];
const BOTTLE_CAP: [number, number][] = [
  [-0.017, 0.21],
  [0.017, 0.21],
  [0.017, 0.245],
  [-0.017, 0.245],
];
/** The digits as strokes in a box 0.6 wide and 1 tall (v down): a locker's number. */
const DIGITS: [number, number][][][] = [
  [
    [
      [0, 0],
      [0.6, 0],
      [0.6, 1],
      [0, 1],
      [0, 0],
    ],
  ],
  [
    [
      [0.12, 0.18],
      [0.3, 0],
      [0.3, 1],
    ],
  ],
  [
    [
      [0, 0],
      [0.6, 0],
      [0.6, 0.5],
      [0, 0.5],
      [0, 1],
      [0.6, 1],
    ],
  ],
  [
    [
      [0, 0],
      [0.6, 0],
      [0.6, 1],
      [0, 1],
    ],
    [
      [0.1, 0.5],
      [0.6, 0.5],
    ],
  ],
  [
    [
      [0, 0],
      [0, 0.55],
      [0.6, 0.55],
    ],
    [
      [0.45, 0.25],
      [0.45, 1],
    ],
  ],
  [
    [
      [0.6, 0],
      [0, 0],
      [0, 0.5],
      [0.6, 0.5],
      [0.6, 1],
      [0, 1],
    ],
  ],
  [
    [
      [0.6, 0],
      [0, 0],
      [0, 1],
      [0.6, 1],
      [0.6, 0.5],
      [0, 0.5],
    ],
  ],
  [
    [
      [0, 0],
      [0.6, 0],
      [0.25, 1],
    ],
  ],
  [
    [
      [0, 0],
      [0.6, 0],
      [0.6, 1],
      [0, 1],
      [0, 0],
    ],
    [
      [0, 0.5],
      [0.6, 0.5],
    ],
  ],
  [
    [
      [0.6, 0.5],
      [0, 0.5],
      [0, 0],
      [0.6, 0],
      [0.6, 1],
      [0, 1],
    ],
  ],
];

/** A small random number generator, so the crowd's lights are the same on every visit. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}

/** Builds the whole world once. */
export function buildWorld(): World {
  const b = new Builder();
  const { roomFrom, door, mouth, goalLine, halfway, farLine } = PLACE;

  // --- The locker room: 8 m wide, 3 m high, lockers down both walls, a bench down the middle ---
  b.scene = SCENE.locker;
  const W = 4;
  const H = 3;
  for (const s of [-1, 1]) {
    b.line(STYLE.line, [
      [s * W, 0, roomFrom - 4],
      [s * W, 0, door],
    ]);
    b.line(STYLE.line, [
      [s * W, H, roomFrom - 4],
      [s * W, H, door],
    ]);
  }
  // The end wall, with the door into the tunnel (its frame orange: the way on)
  const dw = 0.95;
  const dh = 2.3;
  b.line(STYLE.line, [
    [-W, 0, door],
    [-W, H, door],
    [W, H, door],
    [W, 0, door],
  ]);
  b.line(STYLE.line, [
    [-W, 0, door],
    [-dw, 0, door],
  ]);
  b.line(STYLE.line, [
    [dw, 0, door],
    [W, 0, door],
  ]);
  b.line(STYLE.accent, [
    [-dw, 0, door],
    [-dw, dh, door],
    [dw, dh, door],
    [dw, 0, door],
  ]);
  // The floor's tiles
  for (let z = roomFrom - 3; z < door; z += 1.5) {
    b.line(
      STYLE.faint,
      [
        [-W, 0, z],
        [W, 0, z],
      ],
      { detail: true },
    );
  }
  for (const x of [-2, 2]) {
    b.line(
      STYLE.faint,
      [
        [x, 0, roomFrom - 4],
        [x, 0, door],
      ],
      { detail: true },
    );
  }
  // The ceiling's tiles: the room has a lid, not a void
  for (let z = roomFrom - 3; z < door; z += 1.5) {
    b.line(
      STYLE.faint,
      [
        [-W, H, z],
        [W, H, z],
      ],
      { detail: true },
    );
  }
  for (const x of [-2.6, 0, 2.6]) {
    b.line(
      STYLE.faint,
      [
        [x, H, roomFrom - 4],
        [x, H, door],
      ],
      { detail: true },
    );
  }
  // The lockers: a row down each wall, 0.75 m each, tall doors with vent slots, a handle and a
  // number plate (numbers only); a few open with a kit inside; boots on top of some
  const front = 3.45;
  const lw = 0.75;
  const bottom = 0.25;
  const top = 2.25;
  const cap = 2.45;
  const open: Record<number, number[]> = { [-1]: [12, 16], [1]: [10, 15] };
  const booted: Record<number, number[]> = { [-1]: [9, 13, 17], [1]: [8, 12, 17] };
  for (const s of [-1, 1]) {
    const x = s * front;
    const from = roomFrom - 3.5;
    const to = door - 0.6;
    // On this wall's plane: u along the wall as one reads it from the room, v down
    const onWall =
      (z: number, y: number) =>
      (u: number, v: number): V3 => [x - s * 0.005, y - v, z - s * u];
    b.line(STYLE.line, [
      [x, bottom, from],
      [x, bottom, to],
    ]);
    b.line(STYLE.line, [
      [x, top, from],
      [x, top, to],
    ]);
    // The lockers' top: a shelf meeting the wall
    b.line(STYLE.line, [
      [x, cap, from],
      [x, cap, to],
    ]);
    b.line(
      STYLE.faint,
      [
        [s * W, cap + 0.02, from],
        [s * W, cap + 0.02, to],
      ],
      { detail: true },
    );
    b.line(STYLE.line, [
      [x, bottom, to],
      [x, cap, to],
      [s * W, cap, to],
    ]);
    for (let i = 0; from + i * lw < to - 0.01; i++) {
      const z0 = from + i * lw;
      const z1 = Math.min(to, z0 + lw);
      const mid = (z0 + z1) / 2;
      b.line(STYLE.line, [
        [x, bottom, z0],
        [x, cap, z0],
      ]);
      b.group();
      if (open[s].includes(i)) {
        // The door swung into the room, on its hinge at its near edge
        const a = 1.15;
        const ox = x - s * Math.sin(a) * lw;
        const oz = z0 + Math.cos(a) * lw;
        b.line(
          STYLE.line,
          [
            [x, bottom + 0.02, z0],
            [ox, bottom + 0.02, oz],
            [ox, top - 0.02, oz],
            [x, top - 0.02, z0],
          ],
          { closed: true },
        );
        // A kit on its hook at the back of the locker: the shirt, the shorts under it
        const back = s * (W - 0.05);
        b.line(
          i % 2 ? STYLE.line : STYLE.accent,
          placed(SHIRT, (u, v) => [back, 2.05 - v * 0.62, mid + u * 0.5]),
        );
        b.line(
          STYLE.line,
          placed(SHORTS, (u, v) => [back, 1.32 - v * 0.38, mid + u * 0.4]),
          { closed: true },
        );
        b.line(
          STYLE.faint,
          [
            [back, 2.05, mid],
            [back, 2.2, mid],
          ],
          { detail: true },
        );
      } else {
        // Four vent slots, a handle, a number plate with its number
        for (const v of [2.0, 2.06, 2.12, 2.18]) {
          b.line(
            STYLE.faint,
            [
              [x, v, z0 + 0.2],
              [x, v, z1 - 0.2],
            ],
            { detail: true },
          );
        }
        const free = s < 0 ? z0 + 0.1 : z1 - 0.1;
        b.line(
          STYLE.line,
          [
            [x, 1.1, free],
            [x, 1.32, free],
          ],
          { detail: true },
        );
        const plate = onWall(mid, 1.86);
        // Beside an open locker its door would stand in front of the plate: none there
        const nextOpen = open[s].includes(i + 1) || open[s].includes(i - 1);
        if (!nextOpen) {
          b.line(
            STYLE.faint,
            [plate(-0.09, -0.05), plate(0.09, -0.05), plate(0.09, 0.05), plate(-0.09, 0.05)],
            { closed: true, detail: true },
          );
        }
        const number = nextOpen ? '' : String(i * 2 + (s < 0 ? 1 : 2));
        number.split('').forEach((digit, k) => {
          const at = (k - (number.length - 1) / 2) * 0.05;
          for (const stroke of DIGITS[Number(digit)]) {
            b.line(
              STYLE.line,
              stroke.map(([u, v]) => plate(at + (u - 0.3) * 0.055, (v - 0.5) * 0.065)),
              { detail: true },
            );
          }
        });
      }
      // A pair of boots on the shelf above
      if (booted[s].includes(i)) {
        for (const shift of [-0.13, 0.11]) {
          b.line(
            STYLE.line,
            placed(BOOT, (u, v) => [x + s * 0.12, cap + v * 0.6, mid + s * (shift + u * 0.5)]),
            { closed: true, detail: true },
          );
        }
      }
      b.ungroup();
    }
  }
  // Under the ceiling's light strips, their reflections in the floor: a long faint streak each
  for (const x of [-1.6, 1.6]) {
    for (let z = roomFrom - 3; z < door - 1; z += 3) {
      b.line(
        STYLE.faint,
        [
          [x, 0, z + 0.3],
          [x, 0, z + 1.9],
        ],
        { detail: true },
      );
    }
  }
  // The wooden bench down the middle, into the depth: its planks, its legs
  const bw = 0.32;
  const seat = 0.45;
  const b0 = roomFrom - 1;
  const b1 = door - 2.4;
  b.line(
    STYLE.line,
    [
      [-bw, seat, b0],
      [bw, seat, b0],
      [bw, seat, b1],
      [-bw, seat, b1],
    ],
    { closed: true },
  );
  for (const x of [-0.11, 0.11]) {
    b.line(
      STYLE.faint,
      [
        [x, seat, b0],
        [x, seat, b1],
      ],
      { detail: true },
    );
  }
  b.line(STYLE.line, [
    [-bw, seat - 0.07, b1],
    [bw, seat - 0.07, b1],
  ]);
  for (let z = b0 + 0.3; z < b1; z += 2.2) {
    for (const x of [-bw + 0.06, bw - 0.06]) {
      b.line(STYLE.line, [
        [x, seat - 0.06, z],
        [x, 0, z],
      ]);
    }
  }
  // Under it, and round it: boots, water bottles, a bag of balls, cones (all facing the room)
  const facing =
    (cx: number, cy: number, cz: number, scale: number) =>
    (u: number, v: number): V3 => [cx + u * scale, cy + v * scale, cz];
  for (const [cx, cz] of [
    [-0.12, 1.2],
    [0.1, 3.6],
  ]) {
    b.group();
    for (const shift of [-0.14, 0.12]) {
      b.line(STYLE.line, placed(BOOT, facing(cx + shift, 0, cz, 0.5)), { closed: true });
    }
    b.ungroup();
  }
  for (const [cx, cz] of [
    [0.55, 0.4],
    [0.68, 0.6],
    [-0.6, 4.4],
  ]) {
    b.group();
    b.line(STYLE.line, placed(BOTTLE, facing(cx, 0, cz, 1)), { closed: true });
    b.line(STYLE.accent, placed(BOTTLE_CAP, facing(cx, 0, cz, 1)), { closed: true });
    b.ungroup();
  }
  {
    // The ball bag at the bench's far end: a net round three balls, its drawstring
    const at = facing(1.05, 0, b1 + 0.3, 1);
    b.group();
    b.line(
      STYLE.line,
      Array.from({ length: 25 }, (_, k) => {
        const t = (k / 24) * Math.PI * 2;
        return at(Math.cos(t) * 0.34, 0.36 + Math.sin(t) * 0.36);
      }),
    );
    for (const [u, v] of [
      [-0.13, 0.2],
      [0.13, 0.22],
      [0, 0.45],
    ]) {
      b.line(
        STYLE.faint,
        Array.from({ length: 13 }, (_, k) => {
          const t = (k / 12) * Math.PI * 2;
          return at(u + Math.cos(t) * 0.12, v + Math.sin(t) * 0.12);
        }),
        { detail: true },
      );
    }
    // The net: rows across, each as wide as the bag at its height
    for (const v of [0.14, 0.36, 0.58]) {
      const half = Math.sqrt(Math.max(0, 0.36 ** 2 - (v - 0.36) ** 2)) * 0.94;
      b.line(STYLE.faint, [at(-half, v), at(half, v)], { detail: true });
    }
    b.line(STYLE.accent, [at(-0.08, 0.72), at(0, 0.86), at(0.08, 0.72)]);
    b.ungroup();
  }
  for (const [cx, cz] of [
    [-1.7, 2.2],
    [-1.4, 4.6],
    [2.1, 3.2],
  ]) {
    const at = facing(cx, 0, cz, 1);
    b.group();
    b.line(STYLE.accent, [at(-0.13, 0.03), at(-0.03, 0.32), at(0.03, 0.32), at(0.13, 0.03)]);
    b.line(STYLE.accent, [at(-0.17, 0), at(0.17, 0)]);
    b.ungroup();
  }
  // The ceiling's light strips
  for (const x of [-1.6, 1.6]) {
    for (let z = roomFrom - 3; z < door - 1; z += 3) {
      b.fill(FILL.light, [
        [x - 0.18, H - 0.01, z],
        [x + 0.18, H - 0.01, z],
        [x + 0.18, H - 0.01, z + 2.2],
        [x - 0.18, H - 0.01, z + 2.2],
      ]);
      b.line(STYLE.light, [
        [x, H - 0.02, z + 0.1],
        [x, H - 0.02, z + 2.1],
      ]);
    }
  }
  // The tactics board on the end wall, left of the door: a pitch, a formation (4-3-3), two runs
  const bz = door - 0.02;
  const bx0 = -3.55;
  const bx1 = -1.45;
  const by0 = 1.05;
  const by1 = 2.35;
  const onBoard = (u: number, v: number): V3 => [bx0 + u * (bx1 - bx0), by1 - v * (by1 - by0), bz];
  const box = (u0: number, v0: number, u1: number, v1: number) =>
    [onBoard(u0, v0), onBoard(u1, v0), onBoard(u1, v1), onBoard(u0, v1)] as V3[];
  const ring = (u: number, v: number, r: number, steps = 14) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const t = (i / steps) * Math.PI * 2;
      return onBoard(u + Math.cos(t) * r * 0.62, v + Math.sin(t) * r);
    });
  b.group();
  b.line(STYLE.line, box(0, 0, 1, 1), { closed: true });
  b.line(STYLE.faint, box(0.06, 0.08, 0.94, 0.92), { closed: true });
  b.line(STYLE.faint, [onBoard(0.06, 0.5), onBoard(0.94, 0.5)]);
  b.line(STYLE.faint, box(0.32, 0.08, 0.68, 0.22));
  b.line(STYLE.faint, box(0.32, 0.92, 0.68, 0.78));
  b.line(STYLE.faint, ring(0.5, 0.5, 0.09, 20));
  b.ungroup();
  b.group();
  for (const [u, v] of [
    [0.5, 0.86],
    [0.2, 0.72],
    [0.4, 0.74],
    [0.6, 0.74],
    [0.8, 0.72],
    [0.3, 0.6],
    [0.5, 0.56],
    [0.7, 0.6],
    [0.22, 0.38],
    [0.5, 0.32],
    [0.78, 0.38],
  ]) {
    b.line(STYLE.line, ring(u, v, 0.032, 10));
  }
  b.ungroup();
  b.group();
  b.line(STYLE.accent, [onBoard(0.22, 0.34), onBoard(0.3, 0.2), onBoard(0.42, 0.14)]);
  b.line(STYLE.accent, [onBoard(0.37, 0.12), onBoard(0.42, 0.14), onBoard(0.39, 0.19)]);
  b.line(STYLE.accent, [onBoard(0.78, 0.34), onBoard(0.66, 0.22)]);
  b.line(STYLE.accent, [onBoard(0.66, 0.27), onBoard(0.66, 0.22), onBoard(0.71, 0.22)]);
  b.ungroup();
  {
    // Over the door, a clock
    const c = (u: number, v: number): V3 => [u, 2.66 + v, bz];
    b.group();
    b.line(
      STYLE.line,
      Array.from({ length: 29 }, (_, k) => {
        const t = (k / 28) * Math.PI * 2;
        return c(Math.cos(t) * 0.17, Math.sin(t) * 0.17);
      }),
    );
    for (let k = 0; k < 12; k++) {
      const t = (k / 12) * Math.PI * 2;
      b.line(
        STYLE.faint,
        [c(Math.cos(t) * 0.13, Math.sin(t) * 0.13), c(Math.cos(t) * 0.155, Math.sin(t) * 0.155)],
        { detail: true },
      );
    }
    b.line(STYLE.line, [c(0, 0.1), c(0, 0), c(0.07, -0.04)]);
    b.ungroup();
  }
  // Right of the door: three plain shirts on a rail of hooks
  b.group();
  for (const [cx, style] of [
    [1.6, STYLE.line],
    [2.45, STYLE.accent],
    [3.3, STYLE.line],
  ] as const) {
    b.line(
      style,
      placed(SHIRT, (u, v) => [cx + u * 0.72, 2.3 - v * 0.82, bz]),
    );
    b.line(
      STYLE.faint,
      [
        [cx, 2.3, bz],
        [cx, 2.45, bz],
      ],
      { detail: true },
    );
  }
  b.line(STYLE.line, [
    [1.15, 2.45, bz],
    [3.75, 2.45, bz],
  ]);
  b.ungroup();

  // --- The tunnel: 3.6 m wide, its top corners cut, rings every 2.5 m, lights streaking past ---
  b.scene = SCENE.tunnel;
  const tw = 1.8;
  const th = 2.8;
  const cut = 0.45;
  const section = (z: number): V3[] => [
    [-tw, 0, z],
    [-tw, th - cut, z],
    [-tw + cut, th, z],
    [tw - cut, th, z],
    [tw, th - cut, z],
    [tw, 0, z],
  ];
  for (const [x, y] of section(0).map(([x, y]) => [x, y])) {
    b.line(STYLE.line, [
      [x, y, door],
      [x, y, mouth],
    ]);
  }
  for (let z = door + 2.5; z < mouth - 0.5; z += 2.5) b.line(STYLE.faint, section(z));
  b.line(STYLE.accent, section(mouth));
  b.line(STYLE.accent, [
    [-tw, 0, mouth],
    [tw, 0, mouth],
  ]);
  // The handrail lights on both walls, and lamps in the ceiling
  for (const s of [-1, 1]) {
    for (let z = door + 1.5; z < mouth - 2; z += 3.2) {
      b.line(STYLE.accent, [
        [s * (tw - 0.02), 1.05, z],
        [s * (tw - 0.02), 1.05, z + 1.4],
      ]);
    }
  }
  for (let z = door + 3; z < mouth - 2; z += 4.5) {
    b.fill(FILL.light, [
      [-0.35, th - 0.01, z],
      [0.35, th - 0.01, z],
      [0.35, th - 0.01, z + 0.6],
      [-0.35, th - 0.01, z + 0.6],
    ]);
  }
  // Cable trays along the ceiling and the floor's edges: what a tall screen sees above and below
  for (const x of [-0.95, 0.95]) {
    b.line(STYLE.faint, [
      [x, th - 0.02, door],
      [x, th - 0.02, mouth],
    ]);
    b.line(STYLE.faint, [
      [x * 1.45, 0, door],
      [x * 1.45, 0, mouth],
    ]);
  }
  // The floor's middle line, in dashes
  for (let z = door + 1; z < mouth; z += 1.6) {
    b.line(
      STYLE.faint,
      [
        [0, 0, z],
        [0, 0, z + 0.8],
      ],
      { detail: true },
    );
  }

  // --- The pitch: 68 by 105 m, its markings, both goals, the stands and four floodlights ---
  b.scene = SCENE.pitch;
  const half = 34;
  // Mowing bands
  const bands = 12;
  const band = (farLine - goalLine) / bands;
  for (let i = 0; i < bands; i += 2) {
    b.fill(FILL.wash, [
      [-half, 0, goalLine + i * band],
      [half, 0, goalLine + i * band],
      [half, 0, goalLine + (i + 1) * band],
      [-half, 0, goalLine + (i + 1) * band],
    ]);
  }
  b.line(
    STYLE.line,
    [
      [-half, 0, goalLine],
      [half, 0, goalLine],
      [half, 0, farLine],
      [-half, 0, farLine],
    ],
    { closed: true },
  );
  b.line(STYLE.line, [
    [-half, 0, halfway],
    [half, 0, halfway],
  ]);
  b.line(STYLE.line, groundArc(0, halfway, 9.15, 0, Math.PI * 2, 56));
  b.line(STYLE.line, groundArc(0, halfway, 0.3, 0, Math.PI * 2, 8));
  for (const [line, dir] of [
    [goalLine, 1],
    [farLine, -1],
  ] as const) {
    const box = (w: number, d: number): V3[] => [
      [-w, 0, line],
      [-w, 0, line + dir * d],
      [w, 0, line + dir * d],
      [w, 0, line],
    ];
    b.line(STYLE.line, box(20.16, 16.5));
    b.line(STYLE.line, box(9.16, 5.5));
    const spot = line + dir * 11;
    b.line(STYLE.line, groundArc(0, spot, 0.25, 0, Math.PI * 2, 8));
    // The arc outside the box
    const edge = Math.acos(5.5 / 9.15);
    const mid = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    b.line(
      STYLE.line,
      groundArc(0, spot, 9.15, mid - (Math.PI / 2 - edge), mid + (Math.PI / 2 - edge), 20),
    );
    // Corners
    for (const s of [-1, 1]) {
      const a0 = dir > 0 ? (s > 0 ? Math.PI / 2 : 0) : s > 0 ? Math.PI : -Math.PI / 2;
      b.line(STYLE.faint, groundArc(s * half, line, 1, a0, a0 + Math.PI / 2, 6), { detail: true });
    }
    // The goal: posts, bar, and its net behind
    const g = 3.66;
    const gh = 2.44;
    const back = line - dir * 2;
    b.line(STYLE.line, [
      [-g, 0, line],
      [-g, gh, line],
      [g, gh, line],
      [g, 0, line],
    ]);
    b.line(
      STYLE.faint,
      [
        [-g, gh, line],
        [-g, gh * 0.8, back],
        [-g, 0, back],
        [g, 0, back],
        [g, gh * 0.8, back],
        [g, gh, line],
      ],
      { detail: true },
    );
    b.line(
      STYLE.faint,
      [
        [-g, gh * 0.8, back],
        [g, gh * 0.8, back],
      ],
      { detail: true },
    );
    for (let x = -g + 1.22; x < g; x += 1.22) {
      b.line(
        STYLE.faint,
        [
          [x, gh, line],
          [x, gh * 0.8, back],
          [x, 0, back],
        ],
        { detail: true },
      );
    }
  }
  // The stands: tiers rising behind both touchlines, and behind the far goal
  for (const s of [-1, 1]) {
    for (const [d, y] of [
      [40, 1.2],
      [46, 6],
      [52, 11],
      [58, 16],
    ]) {
      b.line(y > 10 ? STYLE.faint : STYLE.line, [
        [s * d, y, goalLine - 12],
        [s * d, y, farLine + 12],
      ]);
    }
    for (let z = goalLine - 12; z <= farLine + 12; z += 9.5) {
      b.line(
        STYLE.faint,
        [
          [s * 40, 1.2, z],
          [s * 58, 16, z],
        ],
        { detail: true },
      );
    }
  }
  for (const [d, y] of [
    [8, 1.2],
    [14, 6],
    [20, 11],
    [26, 16],
  ]) {
    b.line(d > 18 ? STYLE.faint : STYLE.line, [
      [-40, y, farLine + d],
      [40, y, farLine + d],
    ]);
  }
  // Floodlights: a mast, a bank of lamps, a beam onto the grass
  for (const [x, z] of [
    [-48, goalLine - 6],
    [48, goalLine - 6],
    [-48, farLine + 10],
    [48, farLine + 10],
  ]) {
    const top = 34;
    b.line(STYLE.faint, [
      [x, 0, z],
      [x, top, z],
    ]);
    b.fill(FILL.light, [
      [x - 3.5, top + 2.4, z],
      [x + 3.5, top + 2.4, z],
      [x + 3.5, top, z],
      [x - 3.5, top, z],
    ]);
    b.line(
      STYLE.light,
      [
        [x - 3.5, top + 2.4, z],
        [x + 3.5, top + 2.4, z],
        [x + 3.5, top, z],
        [x - 3.5, top, z],
      ],
      { closed: true },
    );
  }

  const quad = (pts: V3[]) => new Float32Array(pts.flat());
  return {
    points: new Float32Array(b.points),
    lines: new Int32Array(b.lines),
    fills: new Int32Array(b.fills),
    door: quad([
      [-dw, 0, door],
      [-dw, dh, door],
      [dw, dh, door],
      [dw, 0, door],
    ]),
    mouth: quad([
      [-tw, 0, mouth],
      [-tw, th - cut, mouth],
      [-tw + cut, th, mouth],
      [tw - cut, th, mouth],
      [tw, th - cut, mouth],
      [tw, 0, mouth],
    ]),
  };
}

/**
 * The floodlights' beams, for the live drawing (soft, from a bitmap): from each bank of lamps
 * (x, y, z) to where it lights the grass (x, z), and how wide it lands (m).
 */
export const FLOODS: readonly (readonly [number, number, number, number, number, number])[] = [
  [-48, 35, PLACE.goalLine - 6, -10, PLACE.halfway - 22, 30],
  [48, 35, PLACE.goalLine - 6, 10, PLACE.halfway - 22, 30],
  [-48, 35, PLACE.farLine + 10, -10, PLACE.halfway + 22, 30],
  [48, 35, PLACE.farLine + 10, 10, PLACE.halfway + 22, 30],
];

/** Lights in the stands that come and go (the crowd), for the live drawing only. */
export function crowdLights(count = 36) {
  const random = seeded(7);
  const out = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const s = random() < 0.5 ? -1 : 1;
    const tier = random();
    out[i * 4] = s * (41 + tier * 16);
    out[i * 4 + 1] = 1.6 + tier * 14;
    out[i * 4 + 2] = PLACE.goalLine - 8 + random() * (PLACE.farLine - PLACE.goalLine + 16);
    // Its own rhythm
    out[i * 4 + 3] = random() * 1000;
  }
  return out;
}

/** The camera: where it is, which way it looks (tilt: down; yaw: right), its focal length in px. */
export type Camera = {
  x: number;
  y: number;
  z: number;
  tilt: number;
  yaw: number;
  /** Focal length, px. */
  f: number;
  /** The screen point straight ahead, px. */
  cx: number;
  cy: number;
  /** Mirrored left to right (Arabic). */
  mirror: boolean;
};

/**
 * The camera's path along the walk (0 to 1), per channel: x, y, z, tilt, yaw. The locker room to
 * 0.2 (through the door at about 0.19), the tunnel to 0.56, then out on to the pitch, up over the
 * goal, and on over the box toward the centre circle for the rest of the page.
 */
const KEYS: { at: number; pose: [number, number, number, number, number] }[] = [
  { at: 0, pose: [0, 1.6, -2.6, 0, 0] },
  { at: 0.12, pose: [0, 1.6, 4.2, 0.0, 0] },
  { at: 0.2, pose: [0, 1.55, 10.5, 0, 0] },
  { at: 0.5, pose: [0, 1.55, 37, 0, 0] },
  { at: 0.56, pose: [0, 3.2, 43.5, 0.1, 0] },
  { at: 0.66, pose: [0, 8.5, 50, 0.26, 0] },
  { at: 0.82, pose: [0, 14.5, 58, 0.4, 0] },
  { at: 1, pose: [0, 20, 65, 0.52, 0] },
];

/** The slopes of a monotone cubic through the keys, per channel (no overshoot, no stop at a key). */
const SLOPES = (() => {
  const n = KEYS.length;
  return [0, 1, 2, 3, 4].map((c) => {
    const d = KEYS.slice(1).map((k, i) => (k.pose[c] - KEYS[i].pose[c]) / (k.at - KEYS[i].at));
    const m = KEYS.map((_, i) => {
      if (i === 0) return d[0];
      if (i === n - 1) return d[n - 2];
      if (d[i - 1] * d[i] <= 0) return 0;
      const h0 = KEYS[i].at - KEYS[i - 1].at;
      const h1 = KEYS[i + 1].at - KEYS[i].at;
      // Fritsch-Butland: a weighted harmonic mean
      return (3 * (h0 + h1)) / ((2 * h1 + h0) / d[i - 1] + (h1 + 2 * h0) / d[i]);
    });
    return m;
  });
})();

/** Puts the camera where the walk is (`progress`, 0 to 1), for a screen `width` x `height`. */
export function cameraAt(
  progress: number,
  width: number,
  height: number,
  mirror: boolean,
  out: Camera,
) {
  const p = Math.min(1, Math.max(0, progress));
  let i = 0;
  while (i < KEYS.length - 2 && p > KEYS[i + 1].at) i++;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const h = b.at - a.at;
  const t = (p - a.at) / h;
  const h00 = 2 * t ** 3 - 3 * t ** 2 + 1;
  const h10 = t ** 3 - 2 * t ** 2 + t;
  const h01 = -2 * t ** 3 + 3 * t ** 2;
  const h11 = t ** 3 - t ** 2;
  const at = (c: number) =>
    h00 * a.pose[c] + h10 * h * SLOPES[c][i] + h01 * b.pose[c] + h11 * h * SLOPES[c][i + 1];
  // A tall screen (a phone held upright) is composed for itself: the same world with a wider view
  // across, the horizon a little higher, and from higher up over the pitch so it fills the height
  const tall = height > width;
  const pitchPart = Math.min(1, Math.max(0, (p - 0.56) / 0.44));
  out.x = at(0);
  out.y = at(1) + (tall ? pitchPart * 16 : 0);
  out.z = at(2) + (tall ? pitchPart * 5 : 0);
  out.tilt = at(3) + (tall ? pitchPart * 0.36 : 0);
  out.yaw = at(4);
  out.f = tall ? width * 1.02 : Math.min(width * 0.62, height * 1.02);
  out.cx = width / 2;
  out.cy = height * 0.5;
  out.mirror = mirror;
  return out;
}

/**
 * How much of each scene shows (0 to 1) along the walk: the locker room gives way as the camera
 * reaches its door, the tunnel as it steps out; each is otherwise seen through the opening ahead.
 */
export function sceneWeights(progress: number, out: Float32Array) {
  const fade = (p: number, a: number, b: number) => {
    const k = Math.min(1, Math.max(0, (p - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };
  out[SCENE.locker] = 1 - fade(progress, 0.165, 0.2);
  out[SCENE.tunnel] = 1 - fade(progress, 0.54, 0.6);
  out[SCENE.pitch] = 1;
  return out;
}

/**
 * How dark the ground is along the walk (0 paper, 1 night), per theme: in the light theme the
 * locker room and the pitch are paper and the tunnel is dark; in the dark theme it is dark all the
 * way, the tunnel darkest.
 */
export function groundAt(progress: number, dark: boolean) {
  // Into the tunnel as the door comes; out into the light as the camera steps through its mouth,
  // quickly, so the change of ground never lingers half way
  const inTunnel = smooth((progress - 0.14) / 0.08) * (1 - smooth((progress - 0.528) / 0.03));
  return dark ? 1 : inTunnel;
}
const smooth = (k: number) => {
  const c = Math.min(1, Math.max(0, k));
  return c * c * (3 - 2 * c);
};

/** Nearer than this (m) a point is behind the screen: lines are cut there. */
export const NEAR = 0.15;

/**
 * Turns every point of the world into the camera's space (x right, y up, z ahead), into `out`
 * (three numbers a point). Allocates nothing.
 */
export function toCamera(points: Float32Array, cam: Camera, out: Float32Array) {
  const cy = Math.cos(cam.yaw);
  const sy = Math.sin(cam.yaw);
  const ct = Math.cos(cam.tilt);
  const st = Math.sin(cam.tilt);
  const m = cam.mirror ? -1 : 1;
  for (let i = 0; i < points.length; i += 3) {
    const dx = m * points[i] - cam.x;
    const dy = points[i + 1] - cam.y;
    const dz = points[i + 2] - cam.z;
    const x = dx * cy - dz * sy;
    const z0 = dx * sy + dz * cy;
    out[i] = x;
    out[i + 1] = dy * ct + z0 * st;
    out[i + 2] = -dy * st + z0 * ct;
  }
  return out;
}

/** What draws: a canvas context, or the script's SVG writer. */
export type Pen = {
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
};

/**
 * Draws one line of the world (in camera space, `cam` from toCamera) with `pen`, cut where it goes
 * behind the screen. Returns how near it comes (m), for its depth.
 */
export function traceLine(
  cam: Float32Array,
  camera: Camera,
  first: number,
  count: number,
  closed: boolean,
  pen: Pen,
) {
  const { f, cx, cy } = camera;
  let down = false;
  const last = closed ? count : count - 1;
  for (let k = 0; k < last; k++) {
    const a = (first + k) * 3;
    const b = (first + ((k + 1) % count)) * 3;
    let ax = cam[a];
    let ay = cam[a + 1];
    let az = cam[a + 2];
    let bx = cam[b];
    let by = cam[b + 1];
    let bz = cam[b + 2];
    if (az < NEAR && bz < NEAR) {
      down = false;
      continue;
    }
    let cutA = false;
    let cutB = false;
    if (az < NEAR) {
      const t = (NEAR - az) / (bz - az);
      ax += (bx - ax) * t;
      ay += (by - ay) * t;
      az = NEAR;
      cutA = true;
    } else if (bz < NEAR) {
      const t = (NEAR - bz) / (az - bz);
      bx += (ax - bx) * t;
      by += (ay - by) * t;
      bz = NEAR;
      cutB = true;
    }
    if (!down || cutA) pen.moveTo(cx + (f * ax) / az, cy - (f * ay) / az);
    pen.lineTo(cx + (f * bx) / bz, cy - (f * by) / bz);
    down = !cutB;
  }
}

/** How near (m) a shape comes to the camera: its depth, for how strongly it is drawn. */
export function nearest(cam: Float32Array, first: number, count: number) {
  let near = Infinity;
  for (let k = 0; k < count; k++) {
    const z = cam[(first + k) * 3 + 2];
    if (z < near) near = z;
  }
  return near;
}

/**
 * Traces a filled shape, cut at the screen plane, into `pen` (closed by the caller). `scratch`
 * holds the cut shape: at least 6 numbers per point plus 6.
 */
export function traceFill(
  cam: Float32Array,
  camera: Camera,
  first: number,
  count: number,
  pen: Pen,
  scratch: Float32Array,
) {
  const { f, cx, cy } = camera;
  let n = 0;
  for (let k = 0; k < count; k++) {
    const a = (first + k) * 3;
    const b = (first + ((k + 1) % count)) * 3;
    const az = cam[a + 2];
    const bz = cam[b + 2];
    if (az >= NEAR) {
      scratch[n++] = cam[a];
      scratch[n++] = cam[a + 1];
      scratch[n++] = az;
    }
    if (az >= NEAR !== bz >= NEAR) {
      const t = (NEAR - az) / (bz - az);
      scratch[n++] = cam[a] + (cam[b] - cam[a]) * t;
      scratch[n++] = cam[a + 1] + (cam[b + 1] - cam[a + 1]) * t;
      scratch[n++] = NEAR;
    }
  }
  if (n < 9) return false;
  for (let i = 0; i < n; i += 3) {
    const x = cx + (f * scratch[i]) / scratch[i + 2];
    const y = cy - (f * scratch[i + 1]) / scratch[i + 2];
    if (i === 0) pen.moveTo(x, y);
    else pen.lineTo(x, y);
  }
  return true;
}
