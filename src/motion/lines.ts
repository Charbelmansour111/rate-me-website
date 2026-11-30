/**
 * The drawn lines (src/components/drawn-line.tsx) draw themselves in, once, as they come on to
 * the screen: a transform in CSS (src/app/drawn.css), this only says when. Those on the screen already
 * stay drawn (no flash as the code arrives). Never under reduced motion: this code does not load,
 * and every line is simply there.
 */
export function startDrawnLines(signal: AbortSignal) {
  const root = document.documentElement;
  const lines = [...document.querySelectorAll<SVGElement>('[data-drawn]')].filter((el) =>
    ['underline', 'band', 'rule'].includes(el.dataset.drawn ?? ''),
  );
  // A line is folded to nothing until drawn, so its holder is what is watched as it comes in
  const held = new Map<Element, SVGElement[]>();
  for (const el of lines) {
    const holder = el.parentElement!;
    held.set(holder, [...(held.get(holder) ?? []), el]);
  }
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
  // Which are on the screen already, from the observer's first report rather than reading every
  // box at once, which forced a layout of the whole page as the code started (WEBSITE 37)
  const first = new IntersectionObserver((entries) => {
    first.disconnect();
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) for (const el of held.get(target) ?? []) el.dataset.in = '';
      else seen.observe(target);
    }
    if (!signal.aborted) root.dataset.lines = 'live';
  });
  for (const holder of held.keys()) first.observe(holder);
  signal.addEventListener('abort', () => {
    first.disconnect();
    seen.disconnect();
    delete root.dataset.lines;
  });
}
