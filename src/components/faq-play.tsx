import type { ReactNode } from 'react';
import { frozen } from '@/lib/frozen';

/**
 * The FAQ's board (WEBSITE 20, 35): a stadium scoreboard, its lamps lit, and on its screen a "?"
 * until a question opens; then a small drawing of that question's answer, from its own facts only
 * (src/i18n: each question's `shows`). The questions (src/components/faq-accordion.tsx) set
 * `data-show` on the board and say what it shows in the caption under it (aria-live, polite);
 * CSS crossfades the drawings and draws the new one in (src/app/motion.css, .faq-board). The
 * frame is drawn in by the motion code as the section comes in (src/motion/brush.ts). The
 * drawings are mirrored in Arabic (an SVG transform), never the words. Inline SVG: no image, no script of its own.
 */
export function FaqPlay({ mark, tag, rtl }: { mark: string; tag: string; rtl: boolean }) {
  /** Mirrored in Arabic about the board's middle; words are placed by x, never mirrored. */
  const flip = rtl ? 'matrix(-1 0 0 1 360 0)' : undefined;
  const x = (at: number) => (rtl ? 360 - at : at);
  /** A line of the drawing: in the panel's text colour, or orange. */
  const line = (d: string, accent = false, width = 3) => (
    <path
      d={d}
      className={accent ? 'faq-art-accent' : 'faq-art-line'}
      strokeWidth={width}
      pathLength={1}
    />
  );
  /** Someone, from the chest up: a head and the line of the shoulders. */
  const person = (x: number, y: number, r: number, w: number, h: number) => {
    const top = y + r + 4;
    return (
      <>
        <circle cx={x} cy={y} r={r} className="faq-art-line" strokeWidth={3} pathLength={1} />
        {line(
          `M${x - w} ${top + h}Q${x - w} ${top} ${x} ${top}Q${x + w} ${top} ${x + w} ${top + h}`,
        )}
      </>
    );
  };
  const art = (id: string, children: ReactNode, mirror = true) => (
    <g data-art={id} className="faq-art">
      {mirror ? <g transform={flip}>{children}</g> : children}
    </g>
  );

  return frozen(
    <svg
      viewBox="0 0 360 400"
      className="faq-play faq-board"
      data-faq-board
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-brush="0.9"
      data-brush-stagger="0.16"
    >
      {/* The board, its screen; its legs and the ground */}
      <path
        className="faq-play-line"
        d="M40 70H320V250H40Z"
        strokeWidth="5"
        pathLength={1}
        data-brush-stroke
      />
      <path
        className="faq-play-line"
        d="M58 106H302V236H58Z"
        strokeWidth="2.5"
        pathLength={1}
        data-brush-stroke
      />
      <path
        className="faq-play-line"
        d="M96 250V350M264 250V350M60 350H300"
        strokeWidth="5"
        pathLength={1}
        data-brush-stroke
      />
      {/* The lamps along the top, lit */}
      <g className="faq-play-lamps">
        {[80, 112, 144, 176, 208, 240, 272].map((x) => (
          <circle key={x} cx={x} cy="88" r="6" />
        ))}
      </g>

      {/* No question open: the question, where the score goes */}
      {art(
        'none',
        <text className="faq-play-mark" x="180" y="196" textAnchor="middle">
          {mark}
        </text>,
        false,
      )}
      {/* Who it is for: an assistant coach, a coach with a whistle, an academy */}
      {art(
        '0',
        <>
          {person(116, 146, 9, 17, 28)}
          {line('M130 168H146V190H130Z', true)}
          {person(180, 138, 11, 21, 36)}
          {line('M180 154L193 168', true, 2)}
          <circle cx="196" cy="172" r="4.5" className="faq-art-fill" />
          {line('M226 168L254 148L282 168M232 168V202H276V168M248 202V184H260V202')}
          {line('M254 148V126', false, 2.5)}
          <path d="M254 126H272L267 133L272 140H254Z" className="faq-art-fill" />
          {line('M84 214H284', false, 2)}
        </>,
      )}
      {/* Free for players: a tag, its words never mirrored */}
      <g data-art="1" className="faq-art">
        <g transform={flip}>
          {line('M70 144H240L268 171L240 198H70Z')}
          <circle
            cx="246"
            cy="171"
            r="6"
            className="faq-art-accent"
            strokeWidth={3}
            pathLength={1}
          />
          {line('M252 166Q280 142 292 118', true, 2.5)}
        </g>
        <text className="faq-art-text" x={x(155)} y="177" textAnchor="middle">
          {tag}
        </text>
      </g>
      {/* Parents see progress: the monthly report, shared with them */}
      {art(
        '2',
        <>
          {line('M78 118H130L146 134V222H78ZM130 118V134H146')}
          {line('M88 140H118M88 152H124M88 164H110', false, 2.5)}
          <rect x="88" y="196" width="10" height="16" className="faq-art-fill" />
          <rect x="104" y="186" width="10" height="26" className="faq-art-fill" />
          <rect x="120" y="176" width="10" height="36" className="faq-art-fill" />
          {line('M160 170H204M194 160L206 170L194 180', true)}
          {person(236, 148, 9, 16, 30)}
          {person(272, 156, 8, 14, 24)}
        </>,
      )}
      {/* When it launches: no date yet, and an email when early access opens */}
      <g data-art="3" className="faq-art">
        <g transform={flip}>
          {line('M86 124H170V222H86ZM86 146H170')}
          {line('M106 114V132M150 114V132', true)}
          {line('M176 174H196M189 167L197 174L189 181', true)}
          {line('M204 146H286V204H204ZM204 146L245 178L286 146')}
        </g>
        <text className="faq-art-mark" x={x(128)} y="206" textAnchor="middle">
          {mark}
        </text>
      </g>
      {/* Roles in a drill: with the ball (orange) and without it (rings), on the pitch */}
      {art(
        '4',
        <>
          {line('M180 108V234', false, 2)}
          <circle
            cx="180"
            cy="171"
            r="24"
            className="faq-art-line"
            strokeWidth={2}
            pathLength={1}
          />
          <circle cx="104" cy="140" r="10" className="faq-art-fill" />
          <circle cx="124" cy="200" r="10" className="faq-art-fill" />
          <circle cx="146" cy="160" r="10" className="faq-art-fill" />
          {line('M116 134Q140 118 160 128M136 206Q160 214 170 196', true, 2.5)}
          <circle
            cx="216"
            cy="146"
            r="10"
            className="faq-art-line"
            strokeWidth={3}
            pathLength={1}
          />
          <circle
            cx="238"
            cy="196"
            r="10"
            className="faq-art-line"
            strokeWidth={3}
            pathLength={1}
          />
          <circle
            cx="266"
            cy="158"
            r="10"
            className="faq-art-line"
            strokeWidth={3}
            pathLength={1}
          />
          <circle cx="158" cy="170" r="4" className="faq-art-ball" />
        </>,
      )}
      {/* Devices: the answer names phones, iPhone and Android */}
      {art(
        '5',
        <>
          <rect
            x="110"
            y="116"
            width="62"
            height="110"
            rx="11"
            className="faq-art-line"
            strokeWidth={3}
            pathLength={1}
          />
          {line('M130 126H152', false, 2.5)}
          <circle cx="141" cy="214" r="4" className="faq-art-fill" />
          <rect
            x="194"
            y="116"
            width="62"
            height="110"
            rx="11"
            className="faq-art-line"
            strokeWidth={3}
            pathLength={1}
          />
          <circle cx="225" cy="127" r="3" className="faq-art-fill" />
          {line('M212 214H238', true, 2.5)}
        </>,
      )}
      {/* How data is used: kept safe, never sold */}
      {art(
        '6',
        <>
          {line('M180 114L228 130V164Q228 206 180 228Q132 206 132 164V130Z')}
          {line('M168 164V152A12 12 0 0 1 192 152V164', true)}
          <rect x="161" y="163" width="38" height="31" rx="5" className="faq-art-fill" />
        </>,
      )}
      {/* The community: two phones, talking */}
      {art(
        '7',
        <>
          <rect
            x="80"
            y="140"
            width="48"
            height="86"
            rx="9"
            className="faq-art-line"
            strokeWidth={3}
            pathLength={1}
          />
          <rect
            x="232"
            y="140"
            width="48"
            height="86"
            rx="9"
            className="faq-art-line"
            strokeWidth={3}
            pathLength={1}
          />
          {line(
            'M140 116H220Q230 116 230 126V148Q230 158 220 158H178L164 170V158H140Q130 158 130 148V126Q130 116 140 116Z',
            true,
          )}
          <circle cx="158" cy="137" r="4" className="faq-art-fill" />
          <circle cx="180" cy="137" r="4" className="faq-art-fill" />
          <circle cx="202" cy="137" r="4" className="faq-art-fill" />
        </>,
      )}
    </svg>,
  );
}
