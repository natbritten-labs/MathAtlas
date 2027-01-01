'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'A long vaulted stone gallery. Sun comes in through an opening along the roof and falls through carved wooden screens onto a row of numbered floor tiles. '
  + 'There is one screen for each of the primes 2, 3, 5, 7 and so on, shut in front of the numbers that prime divides, so beams of light reach only the prime numbers. Primes two apart glow gold. '
  + 'Left and right arrow keys look round, up and down walk along the row. Enter goes to the next pair. '
  + 'Buttons slide each screen in or out and choose pairs 2, 4 or 6 apart, and you can type a number to go to.';

export function TwinPrimesRoom() {
  return <RoomFrame title="Twin Primes" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
