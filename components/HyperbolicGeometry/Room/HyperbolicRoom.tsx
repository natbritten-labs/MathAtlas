'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';

const load = () => import('./scene').then((m) => m.createRoom);

const OPENING: [number, string][] = [
  [0.8, 'You are inside a regular dodecahedron, with twelve five-sided windows.'],
  [4.6, 'In our own space, copies of it can never fit together without gaps.'],
  [8.6, 'In hyperbolic space they fit perfectly, four around every edge, forever.'],
  [14.5, 'Drag to look around. Tap a window to fly through it.'],
];
const REPLIES = [
  'Every room looks the same as the one you left.',
  'There is so much space here that if you wander at random, sooner or later you never come home.',
  'Drag to look around. Tap a window to fly through it.',
];

export function HyperbolicRoom() {
  return (
    <RoomFrame
      title="Hyperbolic geometry"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A flight through hyperbolic space filled with glowing dodecahedra. Use the arrow keys to look around, and press Enter to turn towards another window."
    />
  );
}
