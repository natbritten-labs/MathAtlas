'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';

const load = () => import('./scene').then((m) => m.createRoom);

const OPENING: [number, string][] = [
  [0.8, 'Here are the whole numbers, one to a pane. The primes shine, and the others are dark blue.'],
  [7.5, 'Now let i be a square root of −1, and give every number a + bi a pane of its own. The row becomes a plane.'],
  [14.5, '5 is no longer prime, because it is (2 + i)(2 − i), and those two are lit instead. 3 does not split, so it stays lit.'],
  [22.5, 'Pane by pane, from the smallest numbers outwards, the primes fill a window. The pattern repeats eight times round the centre.'],
  [31, 'There are 3,209 numbers here, and 692 of them are prime. The sun comes round and throws them all across the floor.'],
  [39, 'Drag to move the sun. Tap a pane to take its number apart.'],
];
const REPLIES = ['Drag to move the sun. Tap a pane to take its number apart.'];

export function NumberTheoryRoom() {
  return (
    <RoomFrame
      title="Number Theory"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A great rose window in a dark stone nave. Each pane stands for a number a + bi, and the primes are lit in coloured glass, in a pattern with eightfold symmetry. Sunlight throws the window across the floor. Use the arrow keys to move the sun, and press Enter to take one number after another apart."
    />
  );
}
