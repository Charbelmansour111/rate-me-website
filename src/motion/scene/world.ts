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
  /** Walnut (WEBSITE 34): the locker room's shelves and alcove frames. */
  wood: 4,
  /** A light strip: a warm cream-white core in an orange glow. */
  lamp: 5,
  /** A light's reflection in the floor: the same warm tone, faint. */
  glint: 6,
  /** Cream: a number on an orange shirt. */
  cream: 7,
  /** Dark walnut, low (WEBSITE 35): the benches, so the shirts above them lead. */
  bench: 8,
} as const;
export type Style = (typeof STYLE)[keyof typeof STYLE];
/** How a shape is filled. */
export const FILL = {
  /** A lamp or a light strip. */
  light: 0,
  /** The pitch's mowing bands, a floodlight's beam: a breath of colour. */
  wash: 1,
  /** A dark recess (the locker room's alcoves): a darker walnut. */
  shade: 2,
  /** A shirt: solid orange, or cream. */
  kitOrange: 3,
  kitCream: 4,
} as const;
export type Fill = (typeof FILL)[keyof typeof FILL];

/**
 * Colours, as [r, g, b, a], on a paper ground and on a night one; mixed by how dark the ground is.
 * The background is dimmed in its palette (WEBSITE 34): the neutral line work and fills are quiet,
 * so the panels stand out from it; the accents (orange, the lights, the shirts, the players, the
 * crowd) are not dimmed.
 */
export const INK = {
  line: [
    [44, 30, 20, 0.36],
    [245, 236, 217, 0.4],
  ],
  faint: [
    [44, 30, 20, 0.15],
    [245, 236, 217, 0.14],
  ],
  accent: [
    [255, 90, 0, 0.92],
    [255, 106, 26, 0.95],
  ],
  light: [
    [255, 120, 40, 0.8],
    [255, 244, 222, 0.92],
  ],
  wood: [
    [104, 68, 42, 0.85],
    [136, 94, 62, 0.7],
  ],
  lamp: [
    [255, 247, 230, 1],
    [255, 240, 214, 0.55],
  ],
  glint: [
    [255, 240, 214, 0.55],
    [255, 214, 170, 0.22],
  ],
  cream: [
    [246, 238, 222, 1],
    [246, 238, 222, 1],
  ],
  bench: [
    [58, 38, 24, 0.75],
    [62, 43, 29, 0.85],
  ],
  fillLight: [
    [255, 138, 61, 0.1],
    [255, 241, 214, 0.32],
  ],
  wash: [
    [44, 30, 20, 0.03],
    [245, 236, 217, 0.025],
  ],
  shade: [
    [74, 46, 28, 0.42],
    [0, 0, 0, 0.55],
  ],
  kitOrange: [
    [255, 90, 0, 1],
    [214, 74, 0, 0.6],
  ],
  kitCream: [
    [244, 234, 216, 1],
    [200, 190, 172, 0.5],
  ],
} as const;
export type Ink = keyof typeof INK;
/** Each style's ink, by its index in STYLE. */
export const STYLE_INK: Ink[] = [
  'line',
  'faint',
  'accent',
  'light',
  'wood',
  'lamp',
  'glint',
  'cream',
  'bench',
];
/** Each fill's ink, by its index in FILL. */
export const FILL_INK: Ink[] = ['fillLight', 'wash', 'shade', 'kitOrange', 'kitCream'];
/**
 * The ground (WEBSITE 34): deeper and calmer than the panels in front of it. The locker room warm
 * clay by day and a deep charcoal-brown by night; the pitch a muted grass; the tunnel near-black.
 */
export const GROUND = {
  paper: { room: [205, 184, 156], pitch: [176, 188, 158] },
  night: { room: [16, 12, 9], pitch: [8, 14, 9] },
} as const;
/** Each style's width (CSS px): line, faint, accent, light, wood, lamp, glint, cream, bench. */
export const WIDTHS = [2.2, 1.3, 3.4, 2.6, 2.8, 3.4, 2, 2.4, 2.6];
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

  // --- The locker room (WEBSITE 32): a dressing room read at a glance, one point of perspective
  // down a symmetrical room to the tunnel's door. Down both walls, dark alcoves each with one shirt
  // and its number (no name, no badge); a low bench along the foot of each wall; an orange light
  // strip framing the ceiling down the room; a clean floor, a centre circle, the strips' reflections
  b.scene = SCENE.locker;
  // Long and narrow: a corridor, its alcoves receding to the door
  const W = 3.2;
  const H = 3.2;
  const far = roomFrom - 12;
  // The room's edges: floor and ceiling down both walls
  for (const s of [-1, 1]) {
    b.line(STYLE.line, [
      [s * W, 0, far],
      [s * W, 0, door],
    ]);
    b.line(STYLE.line, [
      [s * W, H, far],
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
  // The ceiling's light: a strip round its edge and across it every few metres, a warm
  // cream-white core in an orange glow, so it reads as frames receding down the room
  const inset = 0.45;
  for (const s of [-1, 1]) {
    b.line(STYLE.lamp, [
      [s * (W - inset), H - 0.02, far],
      [s * (W - inset), H - 0.02, door - 0.2],
    ]);
  }
  for (let z = far + 1.2; z < door - 1.2; z += 1.6) {
    b.line(STYLE.lamp, [
      [-(W - inset), H - 0.02, z],
      [W - inset, H - 0.02, z],
    ]);
  }
  b.line(STYLE.lamp, [
    [-(W - inset), H - 0.02, door - 0.2],
    [W - inset, H - 0.02, door - 0.2],
  ]);
  // The floor: clean lines into the depth and its joints across, a centre circle (no mark in
  // it), the strips mirrored
  for (let z = far + 0.8; z < door; z += 1.6) {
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
        [x, 0, far],
        [x, 0, door],
      ],
      { detail: true },
    );
  }
  b.line(STYLE.line, groundArc(0, 1, 1.3, 0, Math.PI * 2, 40));
  b.line(STYLE.faint, groundArc(0, 1, 0.12, 0, Math.PI * 2, 10));
  for (const s of [-1, 1]) {
    b.line(
      STYLE.glint,
      [
        [s * (W - inset), 0, far],
        [s * (W - inset), 0, door - 0.2],
      ],
      { detail: true },
    );
  }
  // The alcoves: a dark recess every 1.4 m, a shirt hanging in each, its number on it
  const cell = 1.4;
  const gap = 0.24;
  const low = 0.62;
  const high = 2.72;
  const deep = 0.42;
  const numbers = [7, 10, 4, 9, 6, 11, 2, 8, 5, 3, 1, 14, 17, 21, 23];
  let n = 0;
  for (const s of [-1, 1]) {
    const x = s * W;
    const back = s * (W + deep);
    for (let z0 = far + 0.3; z0 + cell - gap <= door - 0.3; z0 += cell) {
      const z1 = z0 + cell - gap;
      const mid = (z0 + z1) / 2;
      b.group();
      // Its dark back, then its mouth in the wall and the depth between them
      b.fill(FILL.shade, [
        [back, low, z0],
        [back, low, z1],
        [back, high, z1],
        [back, high, z0],
      ]);
      b.line(
        STYLE.wood,
        [
          [x, low, z0],
          [x, low, z1],
          [x, high, z1],
          [x, high, z0],
        ],
        { closed: true },
      );
      for (const [y, z] of [
        [low, z0],
        [high, z0],
        [low, z1],
        [high, z1],
      ]) {
        b.line(
          STYLE.faint,
          [
            [x, y, z],
            [back, y, z],
          ],
          { detail: true },
        );
      }
      // The shirt on its hanger: solid orange with a cream number, every fourth cream with an
      // orange one (never the wall's or the wood's colour)
      const hang = s * (W + deep - 0.06);
      const top = 2.42;
      const cream = n % 4 === 3;
      const shirt = placed(SHIRT, (u, v) => [hang, top - v * 0.95, mid - s * u * 0.85]);
      b.fill(cream ? FILL.kitCream : FILL.kitOrange, shirt);
      b.line(STYLE.line, shirt);
      b.line(
        STYLE.faint,
        [
          [hang, top, mid],
          [hang, top + 0.16, mid],
        ],
        { detail: true },
      );
      const number = String(numbers[n++ % numbers.length]);
      number.split('').forEach((digit, k) => {
        const at = (k - (number.length - 1) / 2) * 0.17;
        for (const stroke of DIGITS[Number(digit)]) {
          b.line(
            cream ? STYLE.accent : STYLE.cream,
            stroke.map(([u, v]) => [
              hang,
              top - 0.44 - (v - 0.5) * 0.3,
              mid - s * (at + (u - 0.3) * 0.22),
            ]),
          );
        }
      });
      b.ungroup();
    }
    // The low bench along the wall's foot: its seat and front, its legs
    const seatX = s * (W - 0.5);
    const seat = 0.44;
    b.line(STYLE.bench, [
      [seatX, seat, far],
      [seatX, seat, door - 0.3],
      [x, seat, door - 0.3],
    ]);
    b.line(
      STYLE.faint,
      [
        [seatX, seat - 0.08, far],
        [seatX, seat - 0.08, door - 0.3],
      ],
      { detail: true },
    );
    for (let z = far + 0.8; z < door - 0.3; z += 2.1) {
      b.line(STYLE.bench, [
        [seatX + s * 0.06, seat - 0.08, z],
        [seatX + s * 0.06, 0, z],
      ]);
    }
  }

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
  { at: 0, pose: [0, 1.6, -10, 0, 0] },
  { at: 0.12, pose: [0, 1.6, 2.5, 0.0, 0] },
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
  // Over the pitch the view widens (WEBSITE 33), so the side stands and their crowd come into the
  // page's margins beside the panels (a narrow stand on each edge of a phone)
  out.f = (tall ? width * 1.02 : Math.min(width * 0.62, height * 1.02)) * (1 - 0.34 * pitchPart);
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
