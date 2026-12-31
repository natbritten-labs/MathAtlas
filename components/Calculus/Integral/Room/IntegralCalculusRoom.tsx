'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { OPENING, REPLIES } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

export function IntegralCalculusRoom() {
  return (
    <RoomFrame
      title="Integral Calculus"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A dark hall with two shapes of pale, glowing alabaster, cut into level slices: a sphere, and a cylinder of the same height with a cone bored in from each end. At each height the two slices have equal areas. Use the up and down arrow keys to draw out the pair of slices at another height, the left and right arrow keys to look round the stone, and press Enter to carry the disc across to its ring. A slider below sets the number of slices."
    />
  );
}
