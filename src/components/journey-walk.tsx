import type { ReactNode } from 'react';

import { WALK_SCRIPT, type SceneId, type StageId } from '@/config/journey.config';

import { DrawnLine } from './drawn-line';

/**
 * The walk from the locker room to the pitch, behind the page: a drawing (WEBSITE 31,
 * src/motion/drawn-walk.ts). Before its code (and without it) the canvas shows a still of the same
 * drawing as its CSS background: the locker room, or the pitch under reduced motion, to save data
 * and without JavaScript (src/app/walk-stills.css). No image is fetched.
 */
export function WalkCanvas() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: WALK_SCRIPT }} />
      <canvas data-walk className="walk" aria-hidden="true" />
    </>
  );
}

/** Dims the walk over the end of the page, under the footer (src/motion/chrome.ts). */
export function WalkDim() {
  return <div className="walk-dim" data-walk-dim aria-hidden="true" />;
}

/** The panels' colours for each part (src/config/stages.ts). */
const STAGE: Record<SceneId, StageId> = { locker: 'locker', tunnel: 'tunnel', pitch: 'field' };

/** A part of the page. Without the motion code its panels keep their stage's colours. */
export function WalkGroup({ scene, children }: { scene: SceneId; children: ReactNode }) {
  return (
    <div className="walk-group" data-stage={STAGE[scene]}>
      <div className="walk-content">{children}</div>
    </div>
  );
}

/**
 * An open view between two sections: the walk shows through, with nothing written on it but a
 * diagonal band drawn as it comes in (src/components/drawn-line.tsx).
 */
export function WalkGap() {
  return (
    <div className="walk-gap" data-walk-gap aria-hidden="true">
      <DrawnLine variant="divider" />
    </div>
  );
}
