/**
 * The drawn lines (src/components/drawn-line.tsx) draw themselves in, once, as they come on to
 * the screen: a wipe in CSS (src/app/drawn.css), this only says when. Those on the screen already
 * stay drawn (no flash as the code arrives). Never under reduced motion: this code does not load,
 * and every line is simply there.
 */
export function startDrawnLines(signal: AbortSignal) {
  const root = document.documentElement;
  const lines = [...document.querySelectorAll<SVGElement>('[data-drawn]')].filter((el) =>
    ['underline', 'divider', 'band', 'rule'].includes(el.dataset.drawn ?? ''),
  );
  // A line is wiped out of sight until drawn, so its holder is what is watched as it comes in
  const held = new Map<Element, SVGElement[]>();
  for (const el of lines) {
    const holder = el.parentElement!;
    const box = holder.getBoundingClientRect();
    if (box.top < innerHeight && box.bottom > 0) el.dataset.in = '';
    else held.set(holder, [...(held.get(holder) ?? []), el]);
  }
  root.dataset.lines = 'live';
  const seen = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        for (const el of held.get(target) ?? []) el.dataset.in = '';
        seen.unobserve(target);
      }
    },
    { rootMargin: '0px 0px -15% 0px' },
  );
  for (const holder of held.keys()) seen.observe(holder);
  signal.addEventListener('abort', () => {
    seen.disconnect();
    delete root.dataset.lines;
  });
}
