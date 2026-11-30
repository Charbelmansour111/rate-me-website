import type { CSSProperties } from 'react';
import { frozen } from '@/lib/frozen';

/**
 * The site's thick drawn lines (WEBSITE 31, 32): the tactics panel's roller strokes
 * (src/components/brush-strokes.tsx) as one system. Each is a ready-made SVG path, drawn in from its
 * start by a scaleX the compositor runs (src/app/drawn.css), once; never layout, never a loop.
 *
 * - `underline`: under a section's heading, in a space of its own (never over a word).
 * - `corner`: two strokes on a card's corners, in its padding's edge: drawn on hover on a computer,
 *   there at rest on a phone.
 * - `button`: a stroke in a button's lower padding, drawn on hover and focus.
 * - `band`: a thick roller band on a panel, as on the tactics panel: solid orange or cream, its
 *   thickness; where it sits (`place`), its colour (`tone`), and its angle, length and thickness
 *   (tokens, each panel its own); half over the panel's edge, the half that shows in its padding,
 *   never over its words.
 * - `rule`: a thin line across, the footer's one decoration.
 *
 * Under reduced motion and without JavaScript every line is simply there, drawn. They mirror in
 * Arabic. A phone shows fewer and smaller ones. Decorative: hidden from screen readers.
 */
export type DrawnVariant = 'underline' | 'corner' | 'button' | 'band' | 'rule';
/** Where a band sits on its panel (start and end follow the reading direction). */
export type BandPlace = 'top-end' | 'bottom-start' | 'start' | 'end' | 'bottom';

const PATHS: Record<DrawnVariant, { viewBox: string; d: string }> = {
  underline: { viewBox: '0 0 200 16', d: 'M4 11C52 5 120 13 196 6' },
  corner: { viewBox: '0 0 100 100', d: 'M2 22V2H22M98 78V98H78' },
  button: { viewBox: '0 0 100 8', d: 'M3 5Q50 2 97 4' },
  band: { viewBox: '0 0 1000 100', d: 'M10 56C260 40 560 64 990 44' },
  rule: { viewBox: '0 0 1000 12', d: 'M0 8C240 3 520 10 1000 4' },
};
/** A band's roller ridges: lighter and darker paint along it (offsets in src/app/drawn.css). */
const RIDGES = ['a', 'b', 'c'];

export function DrawnLine({
  variant,
  className = '',
  place,
  tone = 'orange',
  angle,
  length,
  thick,
}: {
  variant: DrawnVariant;
  className?: string;
  /** A band: where on its panel. */
  place?: BandPlace;
  /** A band: orange or cream (ink on the light theme). */
  tone?: 'orange' | 'cream';
  /** A band's tokens: its angle (deg), length (share of the panel's width), thickness (px). */
  angle?: number;
  length?: number;
  thick?: number;
}) {
  const { viewBox, d } = PATHS[variant];
  const style = {
    ...(angle !== undefined && { '--band-angle': `${angle}deg` }),
    ...(length !== undefined && { '--band-length': `${length * 100}%` }),
    ...(thick !== undefined && { '--band-thick': `${thick}px` }),
  } as CSSProperties;
  return frozen(
    <svg
      className={`drawn drawn-${variant}${place ? ` band-${place}` : ''}${variant === 'band' ? ` band-${tone}` : ''} ${className}`}
      viewBox={viewBox}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      data-drawn={variant}
      style={style}
    >
      <path d={d} vectorEffect="non-scaling-stroke" />
      {variant === 'band' &&
        RIDGES.map((ridge) => (
          <path
            key={ridge}
            className={`band-ridge band-ridge-${ridge}`}
            d={d}
            vectorEffect="non-scaling-stroke"
          />
        ))}
    </svg>,
  );
}
