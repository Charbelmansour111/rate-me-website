import { contrast, mix, over, readable } from '@/lib/color';

import { stageBlend, stageRanges, type StageId } from './journey.config';

/**
 * The panels' colours, the same in every part of the walk (WEBSITE 32: the scenes tint only the
 * drawing behind the page). The orange buttons are the same everywhere (src/app/palette.css).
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
  /** A band's second colour (WEBSITE 33): cream on a dark panel, a light orange on a cream one. */
  band: string;
};

export type Theme = 'light' | 'dark';

/**
 * The UI's two palettes (WEBSITE 32, 33): cream with dark text and orange, and the tactics
 * panel's near-black with cream text and orange. The dark theme is near-black all the way; the
 * light theme is cream, but in the tunnel, which is dark in both themes, near-black too. No green
 * anywhere in the UI: the scenes tint only the drawing behind the page.
 */
const UI_LIGHT: StageTokens = {
  surface: '#f6efe3',
  soft: '#ede3d3',
  softer: '#e3d6c2',
  text: '#0b0b0c',
  muted: '#4f463b',
  accent: '#c44300',
  accentText: '#9a3300',
  line: '#d6c9b3',
  edge: '#75695a',
  chalk: '#c9b99f',
  pitchLine: '#0b0b0c',
  panelEdge: '#0b0b0c',
  glow: '#ff5a0000',
  danger: '#a3221b',
  band: '#ff8a3d',
};
const UI_DARK: StageTokens = {
  // A step above the scene behind it (WEBSITE 34: 1.3:1 at least), never boxed in: a thin light
  // edge and a soft orange glow
  surface: '#46403a',
  soft: '#4e4842',
  softer: '#524c46',
  text: '#f6f1e8',
  muted: '#d6cdc0',
  accent: '#ff7a33',
  accentText: '#ffb47a',
  line: '#4f4943',
  edge: '#b5ab9e',
  chalk: '#56504a',
  pitchLine: '#ff5a00',
  panelEdge: '#f6f1e833',
  glow: '#ff5a0059',
  danger: '#ffb4ab',
  band: '#f6f1e8',
};
/** Each part of the page in each theme: the same UI palette in every part. */
export const stagePalettes: Record<Theme, Record<StageId, StageTokens>> = {
  // The tunnel is dark in both themes, so its panels are too (WEBSITE 33), blended in and out
  light: { locker: UI_LIGHT, tunnel: UI_DARK, field: UI_LIGHT },
  dark: { locker: UI_DARK, tunnel: UI_DARK, field: UI_DARK },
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
    const span = stageBlend[a] ?? 0;
    // One palette on both sides of the boundary: nothing to blend
    if (colours[a] === colours[b] || p < edge - span / 2) return colours[a];
    if (span > 0 && p <= edge + span / 2) {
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
 * The header starts see-through over the walk. Fully clear would put its text straight on
 * the drawing; at this much of the surface (WEBSITE 34: more, with the lighter charcoal) its text
 * passes AA over a black or a white pixel alike.
 */
export const BAR_CLEAR = 0.78;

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
