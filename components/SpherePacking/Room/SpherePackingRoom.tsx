'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';

const load = () => import('./scene').then((m) => m.createRoom);

const OPENING: [number, string][] = [
  [0.8, 'This is a glass marble. Light bends on its way in and out, so you see the room upside down in it.'],
  [7.5, 'Here come 649 more, all the same size. They settle anyhow, and a lot of the space between them stays empty.'],
  [14.5, 'Poured like this, marbles fill less than two thirds of the space inside the heap. Pouring in more does not change that.'],
  [21.5, 'Now shake them, and let each one find a place, layer upon layer, the way a greengrocer stacks oranges.'],
  [29, 'They fill about 74% now. Kepler said in 1611 that nothing does better, and Thomas Hales proved it in 1998.'],
  [37.5, 'Drag to turn the pile. Tap a marble to see how many others touch it.'],
];
const REPLIES = ['Drag to turn the pile. Tap a marble to see how many others touch it.'];

export function SpherePackingRoom() {
  return (
    <RoomFrame
      title="Sphere Packing"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="Hundreds of glass marbles on black slate, with coloured threads twisted inside them. They are poured into a heap and then stacked into a square pyramid. Use the arrow keys to turn the pile, and press Enter to lift out a marble with the ones that touch it. Two buttons jumble or stack the marbles and look at them from above."
    />
  );
}
