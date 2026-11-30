/**
 * The site's thick drawn lines (WEBSITE 31): the same hand as the tactics panel's roller strokes
 * (src/components/brush-strokes.tsx) and the walk's orange lines, as one system. Each is a ready-made
 * SVG path, drawn in by a wipe (a clip on the path's box, src/app/drawn.css), once; never layout.
 *
 * - `underline`: under a section's heading, in a space of its own (never over a word).
 * - `corner`: two strokes on a card's corners, outside its padding: drawn on hover on a computer,
 *   there at rest on a phone.
 * - `divider`: a diagonal band across an open gap between sections, drawn as it comes in.
 * - `button`: a stroke in a button's lower padding, drawn on hover and focus.
 * - `band`: one large, faint band behind a block's content (the hero, the community).
 * - `rule`: a thin line across, the footer's one decoration.
 *
 * Under reduced motion and without JavaScript every line is simply there, drawn. They mirror in
 * Arabic. A phone shows fewer and thinner ones. Decorative: hidden from screen readers.
 */
export type DrawnVariant = 'underline' | 'corner' | 'divider' | 'button' | 'band' | 'rule';

const PATHS: Record<DrawnVariant, { viewBox: string; d: string[] }> = {
  underline: { viewBox: '0 0 200 16', d: ['M4 11C52 5 120 13 196 6'] },
  corner: { viewBox: '0 0 100 100', d: ['M2 22V2H22', 'M98 78V98H78'] },
  divider: { viewBox: '0 0 1000 200', d: ['M-20 170C260 140 640 70 1020 24'] },
  button: { viewBox: '0 0 100 8', d: ['M3 5Q50 2 97 4'] },
  band: { viewBox: '0 0 1000 600', d: ['M-60 470C240 420 560 260 1060 150'] },
  rule: { viewBox: '0 0 1000 12', d: ['M0 8C240 3 520 10 1000 4'] },
};

export function DrawnLine({
  variant,
  className = '',
}: {
  variant: DrawnVariant;
  className?: string;
}) {
  const { viewBox, d } = PATHS[variant];
  return (
    <svg
      className={`drawn drawn-${variant} ${className}`}
      viewBox={viewBox}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      data-drawn={variant}
    >
      {d.map((path) => (
        <path key={path} d={path} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  );
}
