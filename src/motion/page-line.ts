/**
 * What follows the page as a whole, without GSAP (WEBSITE 27): the header's progress line and the
 * dim over the end of the walk (the running line down the edge went in WEBSITE 32). ScrollTrigger
 * drives it on a computer (src/motion/chrome.ts).
 */

/** The last part of the page over which the walk dims and the footer arrives. */
export const END = 0.12;
/** How dark the walk gets at the very end: brightness 1 to 0.45, as a black layer over it. */
const DIM = 0.55;

/**
 * Returns what to call with the page's progress (0 to 1) and scroll (px) each frame it moves, and
 * `again` when the layout changed. Every style is written only when it changes: a style written
 * every frame, even the same value, restyles its element and makes its layer commit again.
 */
export function followPage() {
  // The progress line itself, not a custom property on the header: a property set on the bar
  // restyles all of the header on every scrolled frame (WEBSITE 19); a transform on the line is
  // drawn by the compositor alone
  const bar = document.querySelector<HTMLElement>('.site-bar-progress');
  const dim = document.querySelector<HTMLElement>('[data-walk-dim]');
  let barShown = '';
  let dimShown = '';
  const follow = (progress: number) => {
    const scale = `scaleX(${progress.toFixed(3)})`;
    if (bar && scale !== barShown) bar.style.transform = barShown = scale;
    const shade = (DIM * Math.max(0, (progress - (1 - END)) / END)).toFixed(3);
    if (dim && shade !== dimShown) dim.style.opacity = dimShown = shade;
  };
  follow.stop = () => {
    bar?.style.removeProperty('transform');
    dim?.style.removeProperty('opacity');
  };
  return follow;
}
