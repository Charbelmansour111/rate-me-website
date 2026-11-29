import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { framePath, type Sequence } from '@/config/journey.config';
import { frameList } from '@/motion/walk-frames';

/**
 * Whether every frame of a sequence is in public/ (every `every`-th one and the last, for a light
 * set). Looked up when the pages are built.
 */
export const hasFrames = (sequence: Sequence) =>
  frameList(sequence, sequence.every ?? 1)
    .map((i) => framePath(sequence, i))
    .every((url) => existsSync(join(process.cwd(), 'public', url)));
