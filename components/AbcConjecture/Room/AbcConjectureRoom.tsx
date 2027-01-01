'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { OPENING, REPLIES } from './words';

const load = () => import('./scene').then((m) => m.createRoom);
const LABEL = 'A sea at first light with hundreds of needles of rock, out to the horizon. Each rock is a sum of two whole numbers with no common factor. '
  + 'Its height is the quality of the sum, and it stands above water when the sum is larger than the product of its different primes. '
  + 'Arrow keys travel over the sea. Plus and minus raise and lower the water. Full stop and comma go from rock to rock, and Enter goes to the next one too. '
  + 'D dives and comes up again, N shows the nearest rocks, T the tallest, F goes further out, Y makes a rock from your own sum, and W shows the whole sea. Buttons and a slider do the same.';

export function AbcConjectureRoom() {
  return <RoomFrame title="The abc Conjecture" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
