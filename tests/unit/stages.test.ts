import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { stageRanges, stageFrames } from '@/config/journey.config';
import {
  barGround,
  blend,
  STAGE_STEPS,
  STAGES,
  stageAt,
  stageCss,
  stagePalettes,
  worstOn,
  type Theme,
} from '@/config/stages';
import { contrast } from '@/lib/color';

const css = readFileSync('src/app/palette.css', 'utf8');

describe('stages follow the walk', () => {
  it('locker room, tunnel, field at 0.22 and 0.515 (where the mouth brightens)', () => {
    expect(stageRanges.locker).toEqual({ from: 0, to: 0.22 });
    expect(stageRanges.tunnel).toEqual({ from: 0.22, to: 0.515 });
    expect(stageRanges.field).toEqual({ from: 0.515, to: 1 });
  });
  it('the stage frames follow the frame count', () => {
    expect(stageFrames(381)).toEqual({ locker: 0, tunnel: 84, field: 196 });
    expect(stageFrames(191)).toEqual({ locker: 0, tunnel: 42, field: 98 });
  });
  it('the dark theme is near-black all the way; the light one cream, but dark in the tunnel (WEBSITE 33)', () => {
    const dark = stageAt(0, 'dark');
    for (let k = 0; k <= 100; k++) expect(stageAt(k / 100, 'dark')).toBe(dark);
    const light = (p: number) => stageAt(p, 'light').surface;
    expect(light(0)).toBe(light(1));
    expect(light(0.4)).toBe(dark.surface);
    expect(light(0)).not.toBe(dark.surface);
    // Into and out of the tunnel the panels blend, never pop: in between, neither colour
    for (const edge of [0.22, 0.515]) {
      expect([light(0), dark.surface]).not.toContain(light(edge));
    }
  });
  it('no green anywhere in the UI palettes', () => {
    const hue = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      if (max - min < 0.04) return -1;
      const h =
        max === r
          ? ((g - b) / (max - min)) % 6
          : max === g
            ? (b - r) / (max - min) + 2
            : (r - g) / (max - min) + 4;
      return (h * 60 + 360) % 360;
    };
    for (const theme of ['light', 'dark'] as const) {
      for (const [name, value] of Object.entries(stageAt(0.8, theme))) {
        const h = hue(value.slice(0, 7));
        expect(h > 75 && h < 165, `${theme} ${name} ${value}`).toBe(false);
      }
    }
  });
  it('the CSS in palette.css is the same as the colours here', () => {
    expect(css.replace(/\r/g, '')).toContain(stageCss());
  });
});

const THEMES: Theme[] = ['light', 'dark'];
const SCENES = THEMES.flatMap((theme) => STAGES.map((id) => [theme, id] as const));

describe.each(SCENES)('scene palette (WEBSITE 31): %s %s', (theme, id) => {
  const s = stagePalettes[theme][id];
  it('text, muted, small orange and error text are AA (4.5:1) on every ground', () => {
    for (const fg of [s.text, s.muted, s.accentText, s.danger]) {
      expect(worstOn(s, fg), fg).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('outlines of fields and large orange text reach 3:1', () => {
    expect(worstOn(s, s.edge)).toBeGreaterThanOrEqual(3);
    expect(worstOn(s, s.accent)).toBeGreaterThanOrEqual(3);
  });
  it('the orange button stays orange with black text', () => {
    expect(contrast('#0b0b0c', '#ff5a00')).toBeGreaterThanOrEqual(4.5);
  });
  it('the header over the drawing: AA over a black and a white pixel', () => {
    for (const under of ['#000000', '#ffffff']) {
      expect(contrast(s.text, barGround(s, under)), under).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe.each(THEMES)('every in-between mix stays AA: %s', (theme) => {
  const colours = stagePalettes[theme];
  const pairs = STAGES.slice(1).map((b, i) => [STAGES[i], b] as const);
  it.each(pairs)('%s to %s, in 100 steps', (a, b) => {
    for (let k = 0; k <= 100; k++) {
      const s = blend(colours[a], colours[b], k / 100);
      for (const fg of [s.text, s.muted, s.accentText, s.danger]) {
        expect(worstOn(s, fg), `${k}% ${fg}`).toBeGreaterThanOrEqual(4.5);
      }
      expect(worstOn(s, s.edge), `${k}% edge`).toBeGreaterThanOrEqual(3);
      expect(worstOn(s, s.accent), `${k}% accent`).toBeGreaterThanOrEqual(3);
    }
  });
  it('along the whole walk, at every step the page shows (STAGE_STEPS)', () => {
    for (let k = 0; k <= STAGE_STEPS; k++) {
      const s = stageAt(k / STAGE_STEPS, theme);
      for (const fg of [s.text, s.muted, s.accentText]) {
        expect(worstOn(s, fg), `${k / STAGE_STEPS} ${fg}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
  it('each scene of the walk has its own palette', () => {
    expect(stageAt(0, theme)).toEqual(colours.locker);
    expect(stageAt(0.4, theme)).toEqual(colours.tunnel);
    expect(stageAt(1, theme)).toEqual(colours.field);
  });
});
