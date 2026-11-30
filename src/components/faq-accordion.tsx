'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

type Item = { q: string; shows: string; a: string; privacyLink?: string };

/**
 * Questions that open in place. Each question is a button with aria-expanded; arrows, Home and End
 * move between them. A closed answer is hidden by CSS (.faq-panel), out of sight and out of reach
 * of the keyboard and screen readers; without JavaScript every answer is simply open.
 *
 * The board beside them (src/components/faq-play.tsx, WEBSITE 35) shows the last question opened
 * that is still open, or its "?" when none is: data-show on the board, and the caption under it
 * (aria-live, polite) says what it shows. Focus never moves.
 */
export function FaqAccordion({ items, privacyHref }: { items: Item[]; privacyHref: string }) {
  // The open questions, in the order they were opened
  const [open, setOpen] = useState<readonly number[]>([]);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const shown = open.at(-1) ?? -1;

  useEffect(() => {
    const section = buttons.current[0]?.closest('section');
    const board = section?.querySelector<SVGElement>('[data-faq-board]');
    const caption = section?.querySelector('[data-faq-caption]');
    if (board) board.dataset.show = shown < 0 ? '' : String(shown);
    if (caption) caption.textContent = shown < 0 ? '' : items[shown].shows;
  }, [shown, items]);

  function toggle(i: number) {
    setOpen((was) => (was.includes(i) ? was.filter((k) => k !== i) : [...was, i]));
  }
  function onKey(event: KeyboardEvent, i: number) {
    const last = items.length - 1;
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: last }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    buttons.current[(to + items.length) % items.length]?.focus();
  }

  return (
    <div className="faq border-t border-line">
      {items.map((item, i) => {
        const expanded = open.includes(i);
        return (
          <div key={item.q} data-reveal="fade" data-open={expanded} className="faq-item">
            <h3>
              <button
                ref={(el) => {
                  buttons.current[i] = el;
                }}
                type="button"
                id={`faq-q-${i}`}
                aria-expanded={expanded}
                aria-controls={`faq-a-${i}`}
                onClick={() => toggle(i)}
                onKeyDown={(event) => onKey(event, i)}
                className="faq-button"
              >
                <span>{item.q}</span>
                <span className="faq-icon" aria-hidden="true" />
              </button>
            </h3>
            <div id={`faq-a-${i}`} className="faq-panel">
              <div className="overflow-hidden">
                <p className="max-w-2xl pb-6 text-muted">
                  {item.a}
                  {item.privacyLink && (
                    <>
                      {' '}
                      <a className="link inline-flex min-h-11 items-center" href={privacyHref}>
                        {item.privacyLink}
                      </a>
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
