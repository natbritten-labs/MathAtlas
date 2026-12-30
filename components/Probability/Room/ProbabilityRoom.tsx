'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';

const load = () => import('./scene').then((m) => m.createRoom);

const HOW = 'Tap the pins to change the odds, or a channel to see how a bead got there. Drag to look around.';
const OPENING: [number, string][] = [
  [0.8, 'A bead falls through rows of brass pins. At each one it goes left or right, by chance.'],
  [6.5, 'It passes 24 pins on the way down, and nobody can say where it will land.'],
  [11.8, 'Ten more beads, and then a hundred. Each one makes its own choices.'],
  [18.5, 'With thousands of beads, the heaps take on a shape that can be predicted. It is called the bell curve.'],
  [26, 'The line of light shows how high probability expects the heaps to be.'],
  [32.5, HOW],
];

export function ProbabilityRoom() {
  return (
    <RoomFrame
      title="Probability"
      opening={OPENING}
      replies={[HOW]}
      load={load}
      label="A tall machine of brass and glass in a dark room. Thousands of beads of gold and coloured glass fall through 24 rows of pins, going left or right at each by chance, and heap up in 25 glass channels in the shape of a bell curve. Use the left and right arrow keys to look around, and the up and down keys to look higher or lower. Press Enter to change the odds at the pins or, when you are looking at the channels, to see the path of one bead."
    />
  );
}
