'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { HINT } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const OPENING: [number, string][] = [
  [0.8, 'Ink on still water. Each point of the tray is a complex number: 0 is in the middle, and the pale ring marks size 1.'],
  [9, 'A function f sends each point z to another. Now every z shows the ink from f(z). As f becomes z², the pattern goes round twice.'],
  [18, 'The function turns and stretches the small round drops, yet they stay very nearly round, except where its derivative is 0.'],
  [27, 'The gold hearts are zeros of a new function. The dark wells are poles, where it grows without limit. On the gold lines, f is a positive number.'],
  [35.5, HINT],
];

export function ComplexAnalysisRoom() {
  return (
    <RoomFrame
      title="Complex Analysis"
      opening={OPENING}
      replies={[HINT]}
      load={load}
      label="Marbled ink on dark water, seen from above. Every point shows the ink found where a complex function sends it, so the pattern gathers into red flowers round the zeros of the function and blue ones round its poles, joined by thin gold lines. Use the arrow keys to move a zero through the ink, and press Enter to drop in a new zero."
    />
  );
}
