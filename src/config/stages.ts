import { contrast, mix, over, readable } from '@/lib/color';

import { stageBlend, stageRanges, type StageId } from './journey.config';

/**
 * The panels' colours for each part of the walk. Locker room: warm light surfaces, black lines,
 * orange accents. Tunnel: charcoal, warm white text, orange lines. Field: deep pitch green, white
 * pitch lines, orange for actions. The orange buttons are the same everywhere (src/app/palette.css).
 *
 * Each token becomes a CSS custom property `--st-<name>`; `.panel` and the header read them. Text
 * tokens are checked for AA on every stage and on every in-between mix (tests/unit/palette.test.ts).
 */
export type StageTokens = {
  surface: string;
  soft: string;
  softer: string;
  text: string;
  muted: string;
  /** Large orange text (24px and up), strokes and focus rings: 3:1. */
  accent: string;
  /** Small orange text: the kicker, links. */
  accentText: string;
  line: string;
  /** Outlines of fields and controls: 3:1. */
  edge: string;
  chalk: string;
  /** The pitch-line drawings (src/components/pitch-lines.tsx). */
  pitchLine: string;
  /** The thin line round a panel. */
  panelEdge: string;
  glow: string;
  danger: string;
};

export type Theme = 'light' | 'dark';

/**
 * Each part's palette, from the scene drawn behind it (WEBSITE 31), in each theme. Locker room:
 * warm wood and steel with orange; tunnel: deep dark with an orange glow; field: pitch green, cream
 * and orange. The light theme's locker room is a pale wood; the dark theme's a dark oak.
 */
export const stagePalettes: Record<Theme, Record<StageId, StageTokens>> = {
  light: {
    locker: {
      surface: '#f2e8d9',
      soft: '#e8dbc6',
      softer: '#ddccb2',
      text: '#0b0b0c',
      muted: '#4f463b',
      accent: '#c44300',
      accentText: '#9a3300',
      line: '#cfc0a7',
      edge: '#75695a',
      chalk: '#c3b193',
      pitchLine: '#0b0b0c',
      panelEdge: '#5b6168',
      glow: '#ff5a0066',
      danger: '#a3221b',
    },
    tunnel: {
      surface: '#0f0e0d',
      soft: '#1a1815',
      softer: '#23201c',
      text: '#f6f1e8',
      muted: '#bdb5a8',
      accent: '#ff5a00',
      accentText: '#ff8a3d',
      line: '#34302a',
      edge: '#857d70',
      chalk: '#3a362f',
      pitchLine: '#ff5a00',
      panelEdge: '#ff5a004d',
      glow: '#ff5a0080',
      danger: '#ffb4ab',
    },
    field: {
      surface: '#0b2a1c',
      soft: '#103424',
      softer: '#163f2d',
      text: '#ffffff',
      muted: '#bdd4c6',
      accent: '#ff5a00',
      accentText: '#ffb07a',
      line: '#24503c',
      edge: '#7ea892',
      chalk: '#2c5c46',
      pitchLine: '#fbf6ea',
      panelEdge: '#fbf6ea59',
      glow: '#ff5a0066',
      danger: '#ffb4ab',
    },
  },
  dark: {
    locker: {
      surface: '#1b1814',
      soft: '#241f1a',
      softer: '#2d2721',
      text: '#ffffff',
      muted: '#c4b8a6',
      accent: '#ff5a00',
      accentText: '#ff8a3d',
      line: '#3b342c',
      edge: '#8d8273',
      chalk: '#433b31',
      pitchLine: '#ff8a3d',
      panelEdge: '#a3998a59',
      glow: '#ff5a0066',
      danger: '#ffb4ab',
    },
    tunnel: {
      surface: '#0b0a09',
      soft: '#15130f',
      softer: '#1e1b17',
      text: '#f6f1e8',
      muted: '#b9b1a4',
      accent: '#ff5a00',
      accentText: '#ff8a3d',
      line: '#2e2a25',
      edge: '#847c6f',
      chalk: '#36322c',
      pitchLine: '#ff5a00',
      panelEdge: '#ff5a0066',
      glow: '#ff5a0099',
      danger: '#ffb4ab',
    },
    field: {
      surface: '#0a2318',
      soft: '#0f2c20',
      softer: '#153627',
      text: '#ffffff',
      muted: '#b6cbbd',
      accent: '#ff5a00',
      accentText: '#ffad73',
      line: '#1f4433',
      edge: '#77a08a',
      chalk: '#275240',
      pitchLine: '#f6f1e3',
      panelEdge: '#f6f1e34d',
      glow: '#ff5a0066',
      danger: '#ffb4ab',
    },
  },
};
/** The light theme's palettes (the default). */
export const stageColors = stagePalettes.light;

export const STAGES = Object.keys(stageRanges) as StageId[];
/** Text that must reach 4.5:1 on every ground of its stage, and controls' outlines 3:1. */
const TEXT: (keyof StageTokens)[] = ['text', 'muted', 'accentText', 'danger'];
const GROUNDS: (keyof StageTokens)[] = ['surface', 'soft', 'softer'];

export const cssName = (token: string) =>
  `--st-${token.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;

/**
 * Steps of the walk the live colours are worked out at (src/motion/stages.ts). Each new colour
 * restyles the parts of the page on the screen (WEBSITE 26: no longer the whole page), so they
 * change in steps of a 60th of the walk: about 5 between the locker room and the tunnel, 9 into
 * the field (there were 600, then 120).
 */
export const STAGE_STEPS = 60;

/** The colours at walk progress `p`: one stage's own, or a blend near a boundary. */
export function stageAt(p: number, theme: Theme = 'light'): StageTokens {
  const colours = stagePalettes[theme];
  for (let i = 0; i < STAGES.length - 1; i++) {
    const [a, b] = [STAGES[i], STAGES[i + 1]];
    const edge = stageRanges[a].to;
    const span =
      stageBlend *
      Math.min(stageRanges[a].to - stageRanges[a].from, stageRanges[b].to - stageRanges[b].from);
    if (p < edge - span / 2) return colours[a];
    if (p <= edge + span / 2) {
      const x = (p - (edge - span / 2)) / span;
      return blend(colours[a], colours[b], x * x * (3 - 2 * x));
    }
  }
  return colours[STAGES[STAGES.length - 1]];
}

/** Two stages mixed at `t`; text pushed lighter or darker wherever the mix would fail AA. */
export function blend(a: StageTokens, b: StageTokens, t: number): StageTokens {
  const out = {} as StageTokens;
  for (const key of Object.keys(a) as (keyof StageTokens)[]) out[key] = mix(a[key], b[key], t);
  const grounds = GROUNDS.map((k) => out[k]);
  for (const key of TEXT) out[key] = readable(out[key], grounds, 4.6);
  out.edge = readable(out.edge, grounds, 3.05);
  out.accent = readable(out.accent, grounds, 3.05);
  return out;
}

/** The custom properties for a set of colours, as a style object. */
export const stageVars = (tokens: StageTokens) =>
  Object.fromEntries(Object.entries(tokens).map(([k, v]) => [cssName(k), v]));

/**
 * The header starts see-through over the locker room. Fully clear would put its text straight on
 * the photo; at this much of the surface its text passes AA over a black or a white pixel alike.
 */
export const BAR_CLEAR = 0.62;

/**
 * The same colours as CSS, pasted into src/app/palette.css (the unit test checks they match).
 * The tunnel is the default everywhere; each part of the home page carries `data-stage`, with its
 * stage's colours, always. Once the walk is scrubbed, the blended values go on the parts on the
 * screen and the header's own style, over these (src/motion/stages.ts).
 */
export function stageCss() {
  const block = (selector: string, tokens: StageTokens) =>
    `${selector} {\n${Object.entries(stageVars(tokens))
      .map(([k, v]) => `  ${k}: ${v};`)
      .join('\n')}\n}`;
  const dark = ":root[data-theme='dark']";
  return [
    block(':root', stagePalettes.light.tunnel),
    ...STAGES.map((id) => block(`[data-stage='${id}']`, stagePalettes.light[id])),
    block(dark, stagePalettes.dark.tunnel),
    ...STAGES.map((id) => block(`${dark} [data-stage='${id}']`, stagePalettes.dark[id])),
  ].join('\n');
}

/** Lowest contrast of `fg` on any of a stage's grounds (for the tests). */
export const worstOn = (tokens: StageTokens, fg: string) =>
  Math.min(...GROUNDS.map((k) => contrast(fg, tokens[k])));
export const barGround = (tokens: StageTokens, under: string) =>
  over(tokens.surface.slice(0, 7) + Math.round(BAR_CLEAR * 255).toString(16), under);
