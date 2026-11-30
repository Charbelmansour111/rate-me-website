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

The home page is a walk from the locker room through the tunnel to the pitch, drawn (WEBSITE 31):
a line drawing in the tactics board's hand, thick orange and cream lines (ink on the light theme's
paper), through which one camera moves with the scroll behind the page. Not one image is fetched
for it. Its world is lines in metres (`src/motion/scene/world.ts`), drawn on a canvas
(`src/motion/drawn-walk.ts`); a phone held upright is composed for itself (the same world seen
wider across, and from higher over the pitch so it fills the height), never a crop of the wide
view. Arabic shows it as English does: the room is symmetrical, and a mirror would print the shirts'
numbers backwards.
Everything people read sits on panels in front of it, and the panels take the colours of the part of
the walk behind them: warm and light in the locker room, charcoal in the tunnel, deep pitch green
on the field. Thin pitch lines (a centre circle, corner arcs, a box corner, a dashed pass) tie the
pieces to football. The mood is a calm, premium sports product, with orange used for what you act
on. Not brutalist, not loud, no confetti.

### The drawn walk (WEBSITE 31)

**Scenes.** Along the walk (0 to 1 of the page above the footer):

| Part   | Walk         | What is drawn                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------ | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Locker | 0 to 0.19    | A dressing room read at a glance (WEBSITE 32): a long, symmetrical room in one-point perspective onto the tunnel's door. Down both walls, dark recessed alcoves in walnut frames, each with one hanging shirt (no name, no badge, no sponsor); a low walnut bench along the foot of each wall. A light strip, a cream-white core with an orange glow, frames the ceiling and crosses it every 1.6 m, so it reads as frames receding to the door. A clean floor: lines into the depth, faint joints, a centre circle (no mark in it), the strips' reflections in the same cream. |
| Tunnel | 0.19 to 0.53 | Rings converging on a bright mouth that grows as you come; handrail lights streaking past, flickering; a breath of rumble                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Pitch  | 0.53 to 1    | Out of the mouth, the light floods in; up over the goal and the box to the centre circle: grass bands (a muted grass tone), the markings, both goals, the stands, four floodlights and their beams. A match (WEBSITE 32): two teams, orange and cream, passing along a short scripted sequence round the middle, the formations leaning toward the ball, the ball with a short trail, the pass a thin line; behind the far goal a crowd of simple figures (a head and shoulders) doing a wave.                                                                                  |

**Camera.** One continuous move, no cut: a monotone cubic through eight poses (position, tilt), so
it never overshoots or stops at a pose; the page's position is eased toward with a 90 ms lerp,
snapped within half a pixel. The light theme's ground is paper in the locker room and on the pitch,
dark in the tunnel; the dark theme's is night all the way.

**Layers.** Back to front: the ground; the pitch (seen through the tunnel's mouth, and the door,
until out on it: a clip to the opening's box); the tunnel (through the door until in it), with a
lamp's bloom at its mouth, fading as the mouth outgrows the screen; the locker room. Each scene fades as the camera leaves it. Lines are
drawn by style: main (ink or cream), faint (detail), accent (orange, glowing) and light (glowing);
nearer lines stronger. Glows and blooms are made once (a wide faint stroke under the line, a soft
bitmap scaled), never a shadow or a filter.

**The locker room (WEBSITE 32, 34).** Few shapes, one weight: the room's edges, the alcoves (a dark
fill and an outline each), a shirt and its number per alcove, the benches, the light strips, the
floor. Drawn in the same world as the tunnel and the pitch, so its perspective is exact by
construction; the camera moves through it, so it is drawn each frame rather than kept as a picture,
and each alcove's lines go into one small path and one stroke (a few dozen draws in all). The
strips' glow is a wide faint stroke under each, never a shadow. The alcoves' depth lines, the
shirts' hangers and the floor's joints are detail: the first the quality governor drops.

**The locker room's palette (WEBSITE 34).** The brand's family only, at the same cost (a style or
a fill is a colour of the same table, `INK` in `src/motion/scene/world.ts`):

| Part                         | Light                                                                              | Dark                                            |
| ---------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------- |
| Walls and floor (the ground) | warm clay `#cdb89c`                                                                | deep warm charcoal-brown `#100c09`              |
| Shelves, alcove frames       | walnut `#68442a`                                                                   | walnut `#885e3e` at 70%                         |
| Benches (WEBSITE 35)         | dark walnut `#3a2618` at 75%, low                                                  | `#3e2b1d` at 85%, barely lit                    |
| Alcove interiors             | darker than the room                                                               | near black                                      |
| Shirts                       | solid orange `#ff5a00`, cream numbers; one in four cream `#f4ead8`, orange numbers | the same, quieter (orange at 60%, cream at 50%) |
| Light strips                 | a cream-white core, an orange glow                                                 | the core at 55%, the glow low                   |
| The strips on the floor      | the same cream, faint                                                              | the same, fainter                               |

The tunnel is near-black with orange light in both themes; the pitch a muted grass (`#b0bc9e` by
day, `#080e09` by night). No flat grey anywhere in the drawing.

**The match (WEBSITE 32, 36, `src/motion/scene/match.ts`).** Positions from a short scripted pass
sequence, not physics: a pass, a touch, the next pass; each team's shape leans toward the ball and
breathes, round the centre circle. Always eleven a side (WEBSITE 36): on a computer, a tablet and a
phone, every session, all the way down the page; no smaller game, no still formation while the page
moves, and nothing the governor may change. One sprite per team (a disc, orange or cream, with an
ink ring), made once a theme and drawn scaled; nothing is allocated a frame. On a phone at four
times slower CPU it holds 49 to 50 fps over a full scroll; drawing the pitch with its 22 players
costs 3 to 5 ms there. Under reduced motion and to save data, the still of the pitch has the eleven
of each side in their places. The canvas says `data-players="11v11"` (the tests).

**The crowd (WEBSITE 33, 36).** Side stands beyond both touchlines, four rows a side rising away
from the pitch, well apart, and three tiers behind the far goal. Over the pitch the view widens, so
the side stands fill the page's margins beside the panels at 1440 and 2576 (and a narrow stand shows
on each edge of a phone); the header never covers them. People, not shapes (WEBSITE 36): a small
head clear of the shoulders, a narrow torso with rounded shoulders, thin arms raised in the wave,
room between them (2 m a figure, 2.6 m tall, a little larger than life so they read); a scarf on one
in four, orange or cream; no faces, no flags, no club colours. A warm brown ink by day, lighter than
black; by night a warm mid tone, quieter than the panels. Three sprite rows, one per phase of the wave
(arms down, half up, up), each made at four sizes (2, 1, 1/2, 1/4) once a theme; each row of the
stand is laid along in segments of 8 m holding whole figures, each segment the sprite row mapped onto
it in perspective (one transform, one drawImage, from the size nearest its height on the screen),
its phase and a few pixels of bounce from a crest running along the row. (Until WEBSITE 36 the
mapping drew the sprite upside down: shoulders as bowls, heads under them.) Four rows a side on a
computer, two on a phone; the governor's first step fades out every other row. Under reduced
motion and to save data, the still of the pitch has the crowd arms up.

**A phone held upright (WEBSITE 32).** The same world, composed for a tall screen, not a crop: a
wider view across and a taller one, so the locker room shows more of its light strips above and its
floor and benches below, the tunnel more of its rings above and below, and the pitch, seen from
higher, its stand and crowd at the top and the near half at the bottom. Checked at 360 x 800,
375 x 667, 390 x 844, 430 x 932 and 820 x 1180.

**Cost.** A frame projects the world's points (one pass over a typed array), skips every line
off the screen or under a pixel long, and strokes each line as its own path: one path for many
lines would make the GPU canvas draw it through a mask of the whole screen (30 fps at 5 megapixels
where one path a line holds 60). Nothing is allocated. It draws only when the walk moved, the theme
or the size changed, or, in the tunnel, for its flicker; never in a hidden tab. Its code is its own
chunk, loaded after the first paint.

**Stills.** Before its code, and without it, the canvas's CSS background is the same drawing as an
SVG (`src/app/walk-stills.css`, written by `scripts/walk-stills.mjs` from the same world): the locker
room at first paint; the pitch under reduced motion, to save data or on 2G (`<html
data-walk-still>`, decided before the first paint), without JavaScript or should the code not load.

**Quality governor (WEBSITE 36).** It judges the frames in windows of 5 s: when a window's median
is over 22 ms it takes one step, and never steps back up in the session (sessionStorage keeps it, so
the next page starts where this one ended). A first visit starts at full quality. What it may change,
in this order and nothing else: (1) the crowd's density, every other row; (2) the glow, the tunnel's
flicker, the blooms and the ball's and the pass's trails; (3) the pitch's secondary detail: faint
lines, joints, nets, the stands' ribs, the grass bands and the beams (the panels' colours then change
once a stage); (4) the canvas's resolution, halved. Each step fades in over 0.9 s, never a pop; the
resolution's change crossfades from the last full frame. It never changes the players: eleven a
side, playing. `walk-quality` in localStorage holds a step (the tests).

**Budgets.** 0 image bytes. The walk's chunk under 40 KB gzipped; the stills under 15 KB gzipped
(render-blocking CSS). The canvas at the screen's size, at twice its density at most on a computer,
1.5 on a phone: under 80 MB (2576 x 1449 at 2: 60 MB), plus a 128 px bloom and a 64 x 256 beam.
60 fps on a computer, 45 or more on a phone at four times slower CPU. `tests/unit/journey.test.ts`
holds the world, the camera and the stills; `tests/e2e/motion.spec.ts` the rest.

The panels' colours blend with the walk only where they show: the values go on the panels on the
screen and the header, never on `<html>`, whose custom properties restyle every element of the
page (about 27 ms on a fast computer, whatever the property). Where a stage ends is measured on the
page (WEBSITE 35, `src/motion/stages.ts`): where the open gap between the last panel of one scene and
the first of the next is in the middle of the screen, for this screen's size, again whenever the
page's size changes; the blend runs over a third of a screen round it, in 8 steps. So a panel always
shows its own scene's colours, never a mix: the features panel was half way between cream and
charcoal at 1440 x 900, as the old fixed boundary (0.22 of the walk) fell on it. On a phone the
colours change once, at each boundary. Each blend's colours are worked out ahead, while the page is
idle: pushing a mix's text to AA is a search, too slow for a frame.

**The page above the drawing (WEBSITE 34).** The UI is always brighter than the drawing behind it:
each panel's surface at least 1.3:1 (relative luminance, as WCAG counts it) over the mean of the
canvas behind it, in every stage and both themes, as the page opens and through the tunnel's
mouth. The drawing is dimmed in its own palette, never with a CSS filter or a scrim, so it costs
nothing a frame: by day a deeper, calmer clay and grass under cream panels; by night a near-black
ground, quieter lines, a low halo on the light strips, softer beams and a warm mid-tone crowd under
charcoal panels. The accents stay: the side stands, the players, the orange strips and the bands.
`tests/e2e/chrome.spec.ts` reads the canvas behind the panel nearest the middle at nine places
along the walk, both themes, and checks the ratio.

**The tunnel is the exception (WEBSITE 35).** Its panels are near-black over a black tunnel, so they
stand out by their edge, not their luminance: a 1 px light border (cream at 24%) and a soft orange
glow. Measured there, the surface is about 1.0:1 over the tunnel (no near-black can reach 1.1:1 over
a tunnel with lit lines behind it), the border 1.8:1; as the mouth brightens, the black panel is
well apart the other way. The test asks, in the tunnel: a surface under 0.008 luminance, the border
there, 1.3:1 or more between it and the canvas, and the glow.

The cookie bar comes once the page is quiet: small, at the bottom, Essential only and Accept the
same size. (The first visit's intro of WEBSITE 25 is gone: there is nothing to wait for.)

## Colors

### Primary

- **Brand orange `#ff5a00`.** Buttons (the same in every stage), the chosen tab, focus rings, the
  kicker line, icons. Large text (24px and up, or bold 19px and up) uses the
  stage's large orange: `#ff5a00` on charcoal and green, `#c44300` on the light locker room (3:1).
- **Accent text.** Small orange text uses the stage's accent text: `#9e3400` in the locker room,
  `#ff8a3d` in the tunnel, `#ffb07a` on the field; `#ff5a00` itself is under 4.5:1 for small text.

### The stages

The scenes tint only the drawing behind the page: no green anywhere in the UI. The UI has two
palettes, and each part of the page takes one by the scene behind it (`src/config/stages.ts`, `--st-*`
custom properties copied into `src/app/palette.css`, kept equal by `tests/unit/stages.test.ts`);
panels pass them on to their cards, text accents, borders, buttons, chips and bands, and the header
takes them too.

| Palette    | The UI                                                                                                                                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Cream      | `#f6efe3`, dark text `#0b0b0c`, muted `#4f463b`, orange (`#c44300`, small text `#9a3300`); bands orange and light orange                                                                                     |
| Charcoal   | `#46403a` (softer cards `#4e4842`, `#524c46`), cream text `#f6f1e8`, muted `#d6cdc0`, orange `#ff7a33` (small text `#ffb47a`); bands orange and cream                                                        |
| Near-black | The tunnel, both themes (WEBSITE 35): the tactics panel's `#121110`, cards `#1c1a18` and `#24211e`, cream text, muted `#c9c1b4`, orange `#ff5a00` (small text `#ff8a3d`); bands solid orange and solid cream |

The light theme is cream in the locker room and on the pitch, the dark theme charcoal; in the
tunnel both are near-black (WEBSITE 35), never taken from the dimmed drawing: into and out of it they
blend (written only on the panels on the screen and the header, never on `<html>`), the text pushed
lighter or darker wherever a blend would put it under AA. The header and its nav go near-black too
while the tunnel is on screen; chips and buttons there are cream on black, the chosen one orange.

**Why charcoal, not near-black, outside the tunnel (WEBSITE 34).** There a panel must be 1.3:1
brighter than the drawing behind it, and the night drawing is near black: a near-black panel cannot
be (`#0f0e0d` over pure black is 1.22:1). So the dark theme's panels are a warm charcoal `#46403a`
with a 1 px light border (`--st-panelEdge`, cream at 20%) and a soft orange glow (`box-shadow: 0 0
36px -14px`, orange at 35%), and the header's bar is filled to 78% (`BAR_CLEAR`) so its text keeps
AA over any pixel.

The unit test checks AA (4.5:1 for text, 3:1 for outlines and large orange) for every stage in both
themes, every blend in 100 steps and every step the walk shows, that the tunnel is the near-black in
both themes, that a measured boundary gives each stage its own colours outside its blend, and that
no UI token is green; the header's text passes over its see-through bar on a black and a white pixel
alike. The footer stays on its own dark base (below). The phones' screens inside the panels stay as
they are.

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
- Everything mirrors in Arabic (logical properties: `margin-inline`, `inset-inline`).

## Elevation & Depth

Depth comes from the walk behind the panels, not from shadows. On a computer every effect stays; on
a phone what costs smoothness goes (WEBSITE 27): its walk full screen, nothing over the text; no
blended stage colours, no smooth scrolling, no words or cards rising in, no brush strokes drawing,
no mouse effects (whose code is never loaded there); the header's progress line follows the scroll
in CSS. No `backdrop-filter`, and no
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
corner on cards, and a dashed pass with an arrow.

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

The end of the page (WEBSITE 35): Community, Pre-register, Questions, then the footer. The form comes
before the questions; the answer about joining the community says "Pre-register above".

The FAQ's left column holds a stadium scoreboard (`faq-play.tsx`, WEBSITE 20, 35): white strokes, a
row of lit orange lamps, and a screen. On it an orange "?" ("؟" in Arabic) until a question opens;
then a small drawing of that question's answer, from the answer's own facts only: who it is for (an
assistant coach, a coach with a whistle, an academy), free for players (a tag with those words),
parents (the monthly report, shared), the launch (a calendar with no date, an email), roles (players
with the ball in orange, without it in rings, on a pitch), devices (two phones: the answer names
iPhone and Android, nothing else), data (a shield and a lock), the community (two phones, a
message). The last question opened that is still open leads; with none, the "?". The drawings
crossfade and draw in (0.35 s, a line's dash from 1 to 0), instantly under reduced motion; the board
never changes size. A caption under it says what it shows (aria-live, polite); focus never moves.
The drawings are mirrored in Arabic by an SVG transform, never the words. Inline SVG, no image, no
script of its own: the questions (`faq-accordion.tsx`) set `data-show` on it. On a phone it stays,
small (9.5 rem), above the questions. Its frame is drawn in stroke by stroke with the tactics
paint's code (`src/motion/brush.ts`), simply drawn under reduced motion. It is not a pitch: the
tactics section owns the board.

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

Calm, on a dark base (`#0d0c0b`) in both themes, cream text (`#f6f1e8`), orange for what you act
on. One thin orange line drawn across its top is its only decoration. The logo and a short line,
the language switch, and how to reach us (the email and the social links, when they are set),
then three columns of links: Product (Features, The app, Pre-register), Company (Community, FAQ),
Legal (Privacy, Terms, Cookie settings). Stacked on a phone; 44px targets; a 2px orange focus
ring. Nothing that is not known is shown: no placeholder (`business` in `src/config/site.ts`).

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

A canvas fixed behind the page, at the screen's size, the drawing of the walk (above). Without
motion: a still of the same drawing, the pitch. Over the last 12% of the page a black layer dims it
to 45% brightness (never a filter on the canvas).

### The drawn lines (WEBSITE 31, 32)

The tactics panel's thick drawn bands, as one system: `DrawnLine` (`src/components/drawn-line.tsx`,
styles and tokens in `src/app/drawn.css`). Each is a ready-made SVG path, drawn in from its start (a
`scaleX` the compositor runs), once; never layout, never a loop. Nothing crosses the screen between
the panels (WEBSITE 32): the open gaps are the walk alone.

| Variant     | Where                                                             | How it draws                                       |
| ----------- | ----------------------------------------------------------------- | -------------------------------------------------- |
| `underline` | under every section heading, in its own space                     | as it comes on to the screen                       |
| `corner`    | two corners of the why and feature cards, in their padding's edge | on hover and focus on a computer; there on a phone |
| `button`    | in the lower padding of the hero's buttons                        | on hover and focus                                 |
| `band`      | a thick roller band on about three panels in four (below)         | as it comes in                                     |
| `rule`      | the footer's top                                                  | as it comes in                                     |

**Bands (WEBSITE 33).** As on the tactics panel and its size: a band about 100 px thick (78 for a
panel's second one), solid paint, never a tint: brand orange `#ff5a00` with thin ridges of lighter and
darker orange, or the panel's second colour (cream on a dark panel, a light orange on a cream
one, where cream would not show), one flat colour (WEBSITE 35: no tint toward white, every ridge
opaque). Each sits half over its panel's edge, under
the panel's content, so the half that shows lies in the padding and never covers a word: in a corner
(`top-end`, `bottom-start`), along the bottom, or nearly upright along a side (`start`, `end`),
turned about its middle. Each panel its own: the hero a long orange band low at the bottom-start and
a cream one in the top-end corner; the why panel an upright one on its start edge; the app's screens
a cream band along the bottom; the community an upright one on its end edge and a cream one at the
bottom-start; the form one small band in a corner; the tactics panel its own strokes. The features
and the questions have none. Arabic mirrors their place, angle and path; a phone shows them at 55%
thickness and drops each panel's second. The underline under a heading is the same solid orange.

Tokens: `--drawn-underline` 9px, `--drawn-corner` 5px, `--drawn-button` 3px, `--band-cream` (the panel's `--st-band`),
`--band-scale`, `--drawn-time` 0.8s. Under reduced motion and without JavaScript every line is
simply there, drawn (`<html data-lines>` is set only by the motion code, `src/motion/lines.ts`).

## Motion

- GSAP with ScrollTrigger and Lenis, loaded after the first scroll, touch, key or mouse move, and on
  a computer also during the intro once the page is idle (WEBSITE 35), so it never lands in the
  middle of a first scroll; its parts start a frame apart. Never under `prefers-reduced-motion`: the
  page is then complete and still.
- A first visit (WEBSITE 35): nothing arrives or is worked out mid-scroll. The walk's world is built
  as its code starts, during the intro; the crowd's and players' sprites and every stage blend's
  colours are made ahead in idle time; the walk starts at full quality (WEBSITE 36). The fonts are
  self-hosted and preloaded (`display: optional` in Arabic), so nothing swaps. Each scene's panels
  are one steady compositor layer (`.walk-group`, `will-change: transform`): over the walk's canvas
  they were made layers by overlap, rebuilt and re-rastered whole each time an animation in them
  started or stopped. Cards lean in 3D only while the mouse is on them.
- A phone's load (WEBSITE 37): the walk's code, its start and its first frame each come in a task
  of their own, and the drawn lines learn which are on screen from an observer, never by reading
  every box at once. The drawings (pitch lines, drawn lines, the tactics and FAQ boards, icons) keep
  their insides as frozen markup (`src/lib/frozen.ts`), which hydration skips; a unit test holds it
  to React's own markup. No dictionary reaches the browser's code (paths live in
  `src/i18n/paths.ts`), and the logo never prefetches the page it is on. Tried and dropped:
  `content-visibility` on the sections below the first screen (the page's height then changed
  under the walk, the pin and the smooth scroll) and hydrating sections as they come near through
  `<Suspense>` (React then sends them as hidden blocks that need JavaScript to show).
- Pins (WEBSITE 35): the tactics panel is the only part that holds still while the page scrolls,
  on a computer only, for half a screen of extra scroll at most (0.6 is the limit); its three steps
  come as it rises, the play runs while it holds. On a phone nothing is pinned: the panel scrolls
  and its steps run on time. The walk keeps moving with the page throughout.
- The walk draws in its own loop (requestAnimationFrame, only when something changed) and moves the
  stage colours with it; GSAP and ScrollTrigger run the sections' choreography, Lenis the mouse
  wheel's glide on a computer.
- Content is visible at rest; only what is still below the screen waits to rise in. Headings rise
  word by word, never letter by letter (Arabic letters join). The footer rises in, part by part, as
  its orange line draws itself.
- Hover motion is for mouse users only: the light on cards, the tilt and glare on phones (React
  Bits TiltedCard), the tabs drawn to the mouse
  (React Bits Magnet), a 2px lift and a slow photo zoom on feature cards.
- Durations 0.3 to 0.8s, easing `power3.out` or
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
- Use stock photos for atmosphere only (the community), with no faces, logos or
  names, never as our coach, player or club.

### Don't

- No `backdrop-filter`, no blurred shadows on large things over the walk, no gradients that fight
  the photo behind.
- No pin longer than 0.6 of a screen, none on a phone; no compositor layer over the walk that comes
  and goes as the page scrolls (a lasting 3D transform, an always-running animation in a panel).
- No club, league or competition marks, and no stock person presented as a real coach.
- No numbers, quotes, dates or claims the product cannot back.
- No motion that runs before first use or under reduced motion.
- No `<Suspense>` around content that must read without JavaScript, and nothing that changes the
  page's height after it loads: the walk, the pin and the smooth scroll are measured from it.
