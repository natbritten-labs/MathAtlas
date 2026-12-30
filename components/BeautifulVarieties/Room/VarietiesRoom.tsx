'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';

const load = () => import('./scene').then((m) => m.createRoom);

const OPENING: [number, string][] = [
  [0.8, 'You are inside a hollow stone, lined with gold. Every point of its surface solves one equation.'],
  [7.5, 'The surface bends, and yet 27 straight lines lie along it. Three of them are infinitely far away.'],
  [16, 'Now the 5 in the equation falls to 1, and four necks close to sharp points, called nodes. An equation of degree 3 allows no more than four.'],
  [27, 'This equation has degree 6. Its surface has 65 nodes, the most possible, though 15 of them are infinitely far away.'],
  [40, 'One of them from close by: two cones of the surface that meet in a single point.'],
  [47, 'Drag to turn the stone. Tap it to send a straight line through, or tap beside it for the next equation.'],
];
const REPLIES = ['Drag to turn the stone. Tap it to send a straight line through, or tap beside it for the next equation.'];

export function VarietiesRoom() {
  return (
    <RoomFrame
      title="Beautiful Varieties"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A dark hall where one large sculpture of stone or coloured glass, lined with gold, hangs above a polished floor. Its shape is the set of solutions of an equation, which slowly changes into others. Use the arrow keys to turn it. Press Enter to send a straight line through it, and again for the next equation."
    />
  );
}
