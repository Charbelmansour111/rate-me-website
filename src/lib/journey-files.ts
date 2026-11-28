import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { framePath, type Sequence } from '@/config/journey.config';

/**
 * Whether every frame of a sequence is in public/ (every `every`-th one and the last, for a light
 * set). Looked up when the pages are built.
 */
export const hasFrames = (sequence: Sequence) =>
  Array.from({ length: sequence.count }, (_, i) => i)
    .filter((i) => i % (sequence.every ?? 1) === 0 || i === sequence.count - 1)
    .map((i) => framePath(sequence, i))
    .every((url) => existsSync(join(process.cwd(), 'public', url)));
