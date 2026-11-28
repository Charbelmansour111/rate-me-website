---
name: Rate Me
description: The pre-launch site of a football coaching app, set over a walk from the locker room to the pitch.
colors:
  brand-orange: '#ff5a00'
  brand-black: '#0b0b0c'
  button-hover: '#e64f00'
  accent-text-light: '#b83c00'
  accent-text-dark: '#ff8a3d'
  page-light: '#fffcf7'
  soft-light: '#f5f1ea'
  softer-light: '#ebe5da'
  muted-light: '#68625a'
  line-light: '#e6e0d4'
  edge-light: '#857e72'
  page-dark: '#0f0e0d'
  panel: '#0f0e0d'
  panel-soft: '#1a1815'
  panel-softer: '#23201c'
  panel-text: '#f6f1e8'
  panel-muted: '#bdb5a8'
  panel-line: '#34302a'
  panel-edge: '#857d70'
  danger-light: '#b3261e'
  danger-dark: '#ffb4ab'
  phone-black: '#17171a'
  phone-rim: '#3d3d44'
  paper-ground: '#ebe5da'
  card-from: '#1c1b29'
  card-to: '#3a1606'
  card-accent: '#ff7a1a'
  card-label: '#e6dcd2'
  position-midfielder: '#22c55e'
  stage-locker-surface: '#f3ece1'
  stage-locker-soft: '#eae1d2'
  stage-locker-softer: '#e0d5c3'
  stage-locker-text: '#0b0b0c'
  stage-locker-muted: '#544c42'
  stage-locker-accent: '#c44300'
  stage-locker-accent-text: '#9e3400'
  stage-locker-line: '#d3c7b3'
  stage-locker-edge: '#7a6f61'
  stage-locker-chalk: '#c7baa4'
  stage-locker-danger: '#a3221b'
  stage-field-surface: '#0b2a1c'
  stage-field-soft: '#103424'
  stage-field-softer: '#163f2d'
  stage-field-text: '#ffffff'
  stage-field-muted: '#bdd4c6'
  stage-field-accent-text: '#ffb07a'
  stage-field-line: '#24503c'
  stage-field-edge: '#7ea892'
  stage-field-chalk: '#2c5c46'
  ink: '#0b0b0c'
  ink-soft: '#161513'
  ink-softer: '#1f1d1a'
  ink-hover: '#2a2621'
  paper: '#fffcf7'
  paper-muted: '#5c554c'
  paper-accent-text: '#a33a00'
  black: '#000000'
  white: '#ffffff'
  app-bar: '#ffffff'
  app-bar-line: '#dbdbdb'
  app-tab: '#5a5a66'
  app-tab-on: '#b33f00'
  app-status-dark: '#0d1812'
typography:
  display:
    fontFamily: 'Bebas Neue, Barlow, sans-serif'
    fontSize: 'clamp(2.6rem, 2rem + 2.4vw, 4.25rem)'
    fontWeight: 400
    lineHeight: 0.92
    letterSpacing: '0.005em'
  display-ar:
    fontFamily: 'Readex Pro, sans-serif'
    fontSize: 'clamp(1.9rem, 1.5rem + 1.6vw, 2.8rem)'
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: '0em'
  body:
    fontFamily: 'Barlow, system-ui, sans-serif'
    fontSize: '1.0625rem'
    fontWeight: 400
    lineHeight: 1.6
  body-ar:
    fontFamily: 'Readex Pro, system-ui, sans-serif'
    fontSize: '1.0625rem'
    fontWeight: 400
    lineHeight: 1.8
  text-sm:
    fontFamily: 'Barlow, system-ui, sans-serif'
    fontSize: '0.875rem'
  text-base:
    fontFamily: 'Barlow, system-ui, sans-serif'
    fontSize: '1rem'
  text-lg:
    fontFamily: 'Barlow, system-ui, sans-serif'
    fontSize: '1.125rem'
  text-xl:
    fontFamily: 'Barlow, system-ui, sans-serif'
    fontSize: '1.25rem'
  card-title:
    fontFamily: 'Bebas Neue, Barlow, sans-serif'
    fontSize: 'clamp(1.35rem, 1.1rem + 0.5vw, 1.6rem)'
  card-small:
    fontFamily: 'Barlow, system-ui, sans-serif'
    fontSize: '0.8125rem'
  kicker:
    fontFamily: 'Barlow, system-ui, sans-serif'
    fontSize: '0.9375rem'
    fontWeight: 600
    letterSpacing: '0.08em'
rounded:
  sm: '4px'
  button: '0.5rem'
  art: '0.85rem'
  inner: '1rem'
  card: '1.25rem'
  phone: '2.6rem'
  phone-screen: '2.2rem'
  phone-focus: '2.8rem'
  app-md: '0.75rem'
  badge: '0.35rem'
  line: '2px'
  pill: '999px'
spacing:
  section: 'clamp(1.5rem, 4vw, 3.5rem)'
  panel: 'clamp(1.5rem, 4vw, 3.5rem)'
  gutter: 'clamp(1.25rem, 4vw, 2.5rem)'
  wrap: '76rem'
  target: '44px'
components:
  button-primary:
    backgroundColor: '{colors.brand-orange}'
    textColor: '{colors.brand-black}'
    rounded: '{rounded.button}'
    padding: '0.6rem 1.6rem'
    height: '3.25rem'
  button-primary-hover:
    backgroundColor: '{colors.button-hover}'
    textColor: '{colors.brand-black}'
  button-ghost:
    textColor: '{colors.panel-text}'
    rounded: '{rounded.button}'
    padding: '0.6rem 1.6rem'
    height: '3.25rem'
  panel:
    backgroundColor: '{colors.panel}'
    textColor: '{colors.panel-text}'
    rounded: '{rounded.card}'
    padding: '{spacing.panel}'
  tab-pill:
    backgroundColor: '{colors.brand-orange}'
    textColor: '{colors.brand-black}'
    rounded: '{rounded.pill}'
    height: '3rem'
---

# Design System: Rate Me

The source of truth is the code: colours in `src/app/palette.css` (with every AA pair checked by
`tests/unit/palette.test.ts`), type and components in `src/app/globals.css`, the walk and the
panels in `src/app/journey.css`, motion in `src/app/motion.css` and `src/motion/`. This file
describes them; when the two differ, the code wins and this file is updated.

## Overview

The home page is a walk: a rendered image sequence (our own Blender renders, the masters in
`public/journey/seq`, 960 x 540) from the locker room through the tunnel to the pitch, scrubbed by
the scroll behind the page. A phone held upright (under 48rem) plays its own set (WEBSITE 28,
masters in `public/journey/portrait`), fitted and extended from the landscape frames, not cropped
to a centre strip. Each is the landscape frame zoomed to 1.1 to 1.4 times the screen's width (more
in the locker room, so the shirts and the board show), panned along a smoothed path that follows
the detail (6 px a frame at most), and extended above and below by scene: the locker room's ceiling
and floor and the tunnel's dark ceiling and glossy floor from short, blurred mirrors of the frame's
own edges fading into their colours (bright lights masked first); the field's sky as a gradient
from its top rows, its grass as an out-of-focus foreground (never a row repeated). Fill colours
average neighbouring frames, so nothing flickers. A phone never asks for a landscape frame.
Everything is delivered at one of three levels (below); the drawn tactics board (WEBSITE 27,
`src/motion/pitch-walk.ts`) is level 0, and a still drawing under reduced motion or without
JavaScript, on a phone and a computer alike.
Everything people read sits on panels in front of it, and the panels take the colours of the part of
the walk behind them: warm and light in the locker room, charcoal in the tunnel, deep pitch green
on the field. Thin pitch lines (a centre circle, corner arcs, a box corner, a dashed pass) tie the
pieces to football. The mood is a calm, premium sports product, with orange used for what you act
on. Not brutalist, not loud, no confetti.

The walk moves like film, never like a slideshow (WEBSITE 22). A worker keeps the frames' bytes
in memory and in the Cache API (the frames are served immutable, their addresses carry the render's
`rev`) and decodes only a window round the walk. The picture never jumps across frames it does not
have: it holds on the last one, then moves through the nearest it has; a fast scroll keeps it under
half a second behind, and it glides to where the page is in a third of a second. Two frames of
every frame fade into each other by how far their picture moves (`src/config/walk-pairs.ts`, from
`scripts/walk-pairs.mjs`), at least 0.16 of the way either side of the middle; two of level 1,
every second frame apart (or further while its file still comes), crossfade all the way, so the
light walk is soft, never stepped; at rest one frame shows alone.

The page scrolls freely, natively on touch and through Lenis' glide on a mouse wheel, and the
picture keeps up with it, one motion (WEBSITE 26): in ordinary scrolling it is where the page is,
or behind on the frames it has decoded; on a jump of more than 40 frames it shows the nearest frame
of a thumbnail track (every sixth frame at 320 px, 15 MB) at once, and the exact frame as soon as
it is decoded. One loop runs everything the scroll drives (GSAP's ticker). While the page moves the
background fetches only the frames of level 1 near the walk, four at a time (WEBSITE 29), and
decodes two at a time, level 1's before level 2's (WEBSITE 27: without decoding while moving the
picture stepped). Decoded frames stay under 84 MB (40 of level 2, 63 of level 1; 46 on a phone),
under 100 MB with the thumbnails. A quality governor watches the median of the last 90 frames: over
22 ms, the walk drops level 2, then blending (and the panels' colours change once a stage), then
half its resolution, then gives way to the drawing for good; it steps back after 2 s under 18 ms
(never from the drawing). A few slow frames never step it down.
The panels' colours blend with the walk only where they show: the values go on the panels on the
screen and the header, never on `<html>`, whose custom properties restyle every element of the
page (about 27 ms on a fast computer, whatever the property); 60 steps over the walk. On a phone
the colours change once, at each boundary.

### The background's levels and budgets (WEBSITE 30)

The walk is light enough for any device and any line. Three levels, chosen in
`src/motion/walk.ts` (`chooseLevel`, `sharpAllowed`):

| Level | What                                                   | Files                                                                                                    | Bytes                                       |
| ----- | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| 0     | The drawing: no photo at all, not even the first frame | none                                                                                                     | 0                                           |
| 1     | Every second frame (191), crossfaded                   | computer 768 x 432 AVIF (WebP without AVIF); phone 360 x 640 WebP; one file each (`public/journey/pack`) | 2.6 MB; phone 1.4 MB (WebP fallback 4.0 MB) |
| 2     | Every frame (381) at 960 x 540, over level 1           | `public/journey/full`, AVIF only, one by one                                                             | 5.1 MB more: 7.7 MB in all                  |

How the level is chosen:

- **Level 0:** to save data, on 2G or slow 2G, or on a line the browser puts under 1.5 Mbit/s. The
  page's first script decides it before the first paint and sets `<html data-walk-level="0">`, so
  CSS asks for no photo. Also on a software renderer (SwiftShader, llvmpipe), and whenever level 1's
  file comes slower than 1.5 Mbit/s over its first 1.5 s: the file stops and the drawing takes over.
  Reduced motion shows the still drawing.
- **Level 1:** everyone else, phones always. The set is one file whose first part is the intro's
  (every twelfth frame, then the locker room into the tunnel: 0.59 MB on a computer); the rest
  follows from the top.
- **Level 2:** a computer whose line carried level 1's file at 10 Mbit/s or more (that visit's
  speed is noted for the next) and whose browser decodes AVIF. It comes only once level 1 is whole
  and the first window is decoded, one frame at a time, nearest the walk first, only while the page
  is still. Each frame takes the place of its level 1 frame as it comes, with a 250 ms fade where
  it is on show. The quality governor can drop it again.

The in-between frames of WEBSITE 23 (tier 2, RIFE) are no longer delivered: at level 2 every
frame and the crossfade carry the motion, and their 7.5 MB did not fit the budget.

Budgets: under 1 MB before the page can be used (the page and the intro's part), under 3 MB for a
smooth first scroll (level 1), under 8 MB for the whole background on a computer and under 4 MB on
a phone, 0 MB at level 0. `scripts/walk-levels.mjs` writes the sets and the files from the masters;
`tests/unit/journey.test.ts` holds the budgets.

A first visit on a computer opens on a short intro (WEBSITE 25): the wordmark on the brand black,
on the centre spot of a faint pitch, a 2px orange line filling as the frames come, and a quiet Skip;
no sentence. It waits only for the intro's part of level 1's file and the 24 frames nearest the
start decoded, never more than 6.5 s; then it fades and the rest comes behind it. After it the
background fetches by distance from the walk, the 60 frames ahead and 20 behind first (WEBSITE 29).
The Cache API keeps only whole files, under addresses that carry the render, so a second visit
plays at once from it, with no intro, and a private window never meets stale or partial frames. A
phone has no intro: its walk shows the frames it holds as they come. Decided before the first
paint: never on a return visit, at level 0 or under reduced motion. The cookie bar comes after it:
small, at the bottom, Essential only and Accept the same size.

## Colors

### Primary

- **Brand orange `#ff5a00`.** Buttons (the same in every stage), the chosen tab, focus rings, the
  kicker line, icons, the running line. Large text (24px and up, or bold 19px and up) uses the
  stage's large orange: `#ff5a00` on charcoal and green, `#c44300` on the light locker room (3:1).
- **Accent text.** Small orange text uses the stage's accent text: `#9e3400` in the locker room,
  `#ff8a3d` in the tunnel, `#ffb07a` on the field; `#ff5a00` itself is under 4.5:1 for small text.

### The stages

`src/config/stages.ts` holds the panels' tokens for each part of the walk (`--st-*` custom
properties, copied into `src/app/palette.css`, kept equal by `tests/unit/stages.test.ts`):

| Stage                   | Surface   | Text      | Muted     | Lines     | Pitch lines | Panel edge  |
| ----------------------- | --------- | --------- | --------- | --------- | ----------- | ----------- |
| Locker room (0 to 0.22) | `#f3ece1` | `#0b0b0c` | `#544c42` | `#d3c7b3` | black       | black       |
| Tunnel (0.22 to 0.59)   | `#0f0e0d` | `#f6f1e8` | `#bdb5a8` | `#34302a` | orange      | orange, 30% |
| Field (0.59 to the end) | `#0b2a1c` | `#ffffff` | `#bdd4c6` | `#24503c` | white       | white, 35%  |

The ranges are shares of the walk (`stageRanges` in `src/config/journey.config.ts`), so they
follow any frame count. Across a boundary the colours blend over 0.4 of the shorter stage, in OKLab;
wherever a blend would put text under AA, the text is pushed lighter or darker until it passes, and
the unit test checks every mix in 100 steps.

### Neutral

- **Light theme outside the home page's panels (legal pages):** warm off-white `#fffcf7`, sand
  `#f5f1ea` and `#ebe5da`, text `#0b0b0c`, muted `#68625a`.
- The greys are taken from the walk (sand, warm grey, charcoal) so the panels sit in it.

### Named Rules

- **The panels follow the walk.** One set of stage colours for every panel at a time; the header and
  the footer use them too. Reduced motion: each part keeps its own stage, switching at the boundary.
- **Black on orange.** Text on the orange button is black (6.3:1); white would be 3.1:1.
- **AA or it does not ship.** A new text and ground pair is added to the palette or stage test first.

## Typography

- **Display:** Bebas Neue (capitals only, tight 0.92 line height) for headings in English; Readex
  Pro bold, normal case, 1.3 line height in Arabic (`display: optional`, so it never swaps
  mid-page).
- **Body:** Barlow 17px, 1.6 line height; Readex Pro in Arabic with 1.8 line height.
- **Kicker:** the small label over a heading, 15px semibold, 0.08em tracking (none in Arabic), with
  a short orange line before it.

### Hierarchy

h1 `clamp(3.25rem … 5.5rem)`, h2 `clamp(2.6rem … 4.25rem)`, h3 `clamp(1.9rem … 2.4rem)`; Arabic
sizes are smaller because Readex Pro is wider and taller. Captions and card text 16px at least,
18px for card titles, 20px for the links in the phone's menu.

## Layout

- Content width 76rem with `clamp(1.25rem, 4vw, 2.5rem)` gutters; panel padding
  `clamp(1.5rem, 4vw, 3.5rem)`.
- Between sections, an open gap of 60 to 70% of the screen shows the walk with nothing on it.
- The running line sits outside the content: in the margin on a computer, in the gutter on a phone.
- Everything mirrors in Arabic (logical properties: `margin-inline`, `inset-inline`).

## Elevation & Depth

Depth comes from the walk behind the panels, not from shadows. On a computer every effect stays; on
a phone what costs smoothness goes (WEBSITE 27): its walk full screen, a little brighter and crisper
(brightness 1.1, contrast 1.05 on the canvas alone), nothing over the text; no
blended stage colours, no smooth scrolling, no words or cards rising in, no brush strokes drawing,
no mouse effects (whose code is never loaded there); the header's progress line follows the scroll
in CSS, and the running line is the still one, every node filled. No `backdrop-filter`, and no
blurred shadow on anything large over the walk: it would be repainted as it moves. Phones float on
a soft orange glow and stand on a ground shadow, both radial gradients.

## Shapes

Buttons and small controls 0.5rem corners; panels and cards 1.25rem; the header bar 1rem; phones
2.6rem with a 2.2rem screen; tabs, chips and tags fully round.

## Components

### Looks

Three looks, chosen by what a block holds and the same in every stage (`src/app/pitch.css`):

- **Ink** (`#0b0b0c`, orange edge): what you act on. The "Plan, build, organize" cards, the
  feature dialog.
- **Paper** (`#fffcf7`, black edge): what you read and keep. The feature cards.
- **Split** (half black, half orange, on the diagonal): the one key call to action of a section.
  Words on the black half, a black button on the orange half (`btn-dark`), a dashed pass between.
  Laid out by its own width (a container query), so it works in a half column.

### Paint

Behind the tactics section, two thick oblique strokes, orange and white, as if rolled on: wide
strokes at -12 degrees with thin ridges of lighter and darker paint along them (more strokes, no
filter, no blur). They show only in the panel's gaps and margins: the words and the board stand on
the panel's own solid colour in front of them. Rolled on (dash offset) as the section comes in,
paused off screen; still under reduced motion.

### Pitch lines

`src/components/pitch-lines.tsx`, drawn in the stage's pitch-line colour: the halfway line and
half of the centre circle on every panel's top edge, corner arcs in its corners, a penalty-box
corner on cards, a dashed pass with an arrow, and half a pitch at the top of the footer.

### Buttons

Primary: orange, black text, 52px tall. Ghost: a 1.5px outline in the text colour, orange on
hover. Dark: black with white text, only on the orange half of a split. Every button and link is
at least 44px tall.

### Chips

Tags and role chips: fully round, 1.5px outline; "Coming soon" is an orange outline with accent
text.

### Cards / Containers

Panels as above. "What you get" is a carousel of paper cards: one 16:10 photo each (an app screen
where a photo would be stock), the feature's icon, its title, one line of what it gives, Coming
soon where it applies, More. Four a view from 1280px, three from 1024, one and a half on a phone;
the whole section fits one screen at 1440 x 900 and 1280 x 720. On a computer the row stops at the
content's edges (whole cards, a clear start and end). Swipe, drag, arrows, dots and arrow keys,
mirrored in Arabic; at either end its arrow dims (`aria-disabled`, still reachable), the dots fill
up to the last card in view and a counter says "7 of 7". A button over each card opens it in a
dialog (bigger photo, three facts from the app, Pre-register). Three cards show the app's own
screens (`src/config/app-shots.ts`): a 16:10 face cut so it reads at card size, "Example" in the
card's body on the More line (never on the picture), and in the dialog the whole screen in the
phone frame, or, for the monthly report (a PDF), its two pages as white sheets on `paper-ground`,
slightly turned, captioned "Monthly report (PDF)". On `/ar` the captions add "التطبيق معروض
بالإنجليزية": the layout mirrors, the screenshots do not.

The community section shows three faces at most, however they are added (portraits, a photo, a
screen): a test counts every photograph with faces in it (`src/config/photos.ts`) and fails above
three. Its three portraits are captioned "Photos for illustration", and the
app itself in the site's phone frame (WEBSITE 19): a request received in front, the Coaches
Channel with a request sent behind it, offset to the far side and inside its column. "Example" and
what it is go under the phones; on `/ar` also "التطبيق معروض بالإنجليزية".

The FAQ's left column holds a stadium scoreboard (`faq-play.tsx`, WEBSITE 20): white strokes, a
row of lit orange lamps, an orange "?" where the score goes (mirrored to "؟" in Arabic, no digits).
It is not a pitch: the tactics section owns the board. It is drawn in stroke by stroke with the
tactics paint's code (`src/motion/brush.ts`), simply drawn under reduced motion, and left out on
phones.

The walk fades into the footer: no border, a gradient from transparent to the footer's own colour
over the last stretch above it, at every width.

### Inputs / Fields

Outlined with the 3:1 edge colour, 52px tall, labels above, errors in the danger colour with text,
never colour alone.

### Navigation

A slim floating bar (56px, 1rem corners): see-through over the locker room at the top (62% of the
stage surface, so its text passes AA over any pixel), solid once the page moves, in the stage's
colours. The wordmark at 24px, four section links (the one being read on an orange tint with an
orange line), language and theme in one small box, Pre-register. A 2px orange line along its
bottom edge shows how far down the page you are. On a phone: the wordmark, Pre-register and a
menu button that opens the rest in a dialog.

### Footer

On the field's colours, with half a pitch drawn across its top over a faint black-and-white band
of turf (faded at its edges, never under text). The contact block, Privacy, Terms,
Cookie settings and the language switch.

### Inside the app

Three phones a view, sized from the screen's height so each is under 72% of it (`31vh` wide, at
most 340px), so three fit whole at 1440 x 900 and 1280 x 720, the middle one with the strongest
(orange) glow. One phone frame everywhere (`phone-frame.tsx`, WEBSITE 18): a thin ink bezel, side
keys, a drawn status bar (9:41, the island, signal, battery) over the screenshot, a soft reflection,
a ground shadow. The coach view shows the app's clean demo screens (calendar, roles, a received
match request), which carry their own tab bar. On older captures (the player's home) the app's own
bar is drawn over the screenshot's: Ionicons,
white, `#dbdbdb` hairline, the chosen tab in `#b33f00`. A button over each phone opens a dialog
with what its screen does. The player view ends on the app's own card screen in the same phone
frame (WEBSITE 20; the drawn card is gone), with "Example" under it.

### The walk

A canvas fixed behind the page, at the frames' own size and scaled by CSS. One frame shows at a
time, crossfading only in a short window between neighbours. Without motion: one still picture
behind each group of sections. Over the last 12% of the page a black layer dims it to 45%
brightness (never a filter on the canvas).

### The running line

An orange line down the page's edge (the right edge in Arabic), outside the content, behind the
panels: a node at each section heading fills as you reach it and a ball rides the tip. Hidden from
screen readers.

## Motion

- GSAP with ScrollTrigger and Lenis, loaded after the first scroll, touch, key or mouse move. Never
  under `prefers-reduced-motion`: the page is then complete and still.
- One loop: Lenis runs on GSAP's ticker; the walk, the stage colours, the header's progress line,
  the running line and the dimming are all set from the same scroll.
- Content is visible at rest; only what is still below the screen waits to rise in. Headings rise
  word by word, never letter by letter (Arabic letters join). The footer rises in, part by part, as
  its pitch lines draw themselves.
- Hover motion is for mouse users only: the light on cards, the tilt and glare on phones (React
  Bits TiltedCard), the tabs drawn to the mouse
  (React Bits Magnet), a 2px lift and a slow photo zoom on feature cards.
- Durations 0.3 to 0.8s (the footer's lines 1.1s), easing `power3.out` or
  `cubic-bezier(0.2, 0.8, 0.2, 1)`: things settle, they never bounce or overshoot. Nothing loops
  off screen. "Scroll" at the top fades once the page moves.

## Do's and Don'ts

### Do

- Put every new section on a panel, with a kicker, a display heading and the panel's pitch lines.
- Give a block its look by what it holds (ink, paper, split), never at random.
- Check each new colour pair in the palette or stage test and each new string in Arabic, right to
  left.
- Show real app screens and real, licensed photographs, credited in `docs/PHOTO-CREDITS.md`.
- Photos with a visible face are black and white; photos with no face (from behind, legs, the
  ball, turf, cones, a goal, equipment) are in colour, on the feature cards too; there the trophy
  squad, which shows faces, is the one in black and white (`src/config/photos.ts`, `faces` and `tone`, checked by
  `tests/unit/photos.test.ts`); app screens stay as the app shows them, with an "Example" tag
  where they show sample data. Any mark on a stock photo (a club's or a tournament's name, a
  sponsor, a league patch) goes under a soft round blur; makers' logos on boots and balls stay.
- Use stock photos for atmosphere only (the community, the footer's turf), with no faces, logos or
  names, never as our coach, player or club.

### Don't

- No `backdrop-filter`, no blurred shadows on large things over the walk, no gradients that fight
  the photo behind.
- No club, league or competition marks, and no stock person presented as a real coach.
- No numbers, quotes, dates or claims the product cannot back.
- No motion that runs before first use or under reduced motion.
