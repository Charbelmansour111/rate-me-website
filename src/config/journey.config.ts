/**
 * The walk behind the home page (WEBSITE 31): a drawing, from the locker room through the tunnel to
 * the pitch, moved by the scroll (src/motion/drawn-walk.ts, its world in src/motion/scene/world.ts).
 * Not one image: its stills, before the motion code and without it, are CSS
 * (src/app/walk-stills.css, written by scripts/walk-stills.mjs from the same world).
 */

/**
 * Run as the page is parsed, before its first paint (src/components/journey-walk.tsx): to save
 * data, or on 2G, the walk stays a still of the pitch, and its code is never loaded
 * (<html data-walk-still>). The still itself comes the frame after the first paint
 * (<html data-stills>): drawn into it, it would hold that paint back (src/app/journey.css).
 */
export const WALK_SCRIPT =
  "(function(){try{var d=document.documentElement,c=navigator.connection;if(c&&(c.saveData||/^(slow-2g|2g)$/.test(c.effectiveType||'')))d.dataset.walkStill='';requestAnimationFrame(function(){setTimeout(function(){d.dataset.stills=''})})}catch(e){}})()";

/**
 * Where the panels change colour with the walk (0 to 1 of the walk): the locker room, the tunnel,
 * the field. The colours are in src/config/stages.ts. On the page the boundaries are measured
 * (src/motion/stages.ts, WEBSITE 35): each where the gap between two scenes' panels is in the
 * middle of the screen. These are those places on a computer, for what is not measured (the tests,
 * the stage frames); between two stages the colours blend over `stageBlend[stage]` of the walk.
 */
export type StageId = 'locker' | 'tunnel' | 'field';
export const stageRanges: Record<StageId, { from: number; to: number }> = {
  locker: { from: 0, to: 0.16 },
  tunnel: { from: 0.16, to: 0.57 },
  field: { from: 0.57, to: 1 },
};
export const stageBlend: Partial<Record<StageId, number>> = { locker: 0.03, tunnel: 0.03 };

/** Where each stage starts, in steps of a walk measured in `count` steps. */
export const stageFrames = (count: number) =>
  Object.fromEntries(
    Object.entries(stageRanges).map(([id, { from }]) => [id, Math.round(from * (count - 1))]),
  ) as Record<StageId, number>;

export type SceneId = 'locker' | 'tunnel' | 'pitch';

/** The part of the walk (0 to 1) each scene belongs to. Names live in src/i18n (journey). */
export const scenes: Record<SceneId, { from: number; to: number }> = {
  locker: { from: 0, to: 0.15 },
  tunnel: { from: 0.15, to: 0.5 },
  pitch: { from: 0.5, to: 1 },
};

export const sceneAt = (progress: number): SceneId =>
  (Object.keys(scenes) as SceneId[]).find((id) => progress < scenes[id].to) ?? 'pitch';
