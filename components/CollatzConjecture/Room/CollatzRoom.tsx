'use client';

import { useSyncExternalStore } from 'react';
import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, isSmall, OPENINGS } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'A large branching coral on a rock in clear blue-green water, violet at its foot and gold at its tips, with sunlight falling on it and small fish passing. '
  + 'The coral is made of the paths of the whole numbers down to 1 under the Collatz rule: halve an even number, triple an odd one and add one. '
  + 'It is a sculpted version of a drawing by Edmund Harriss, the Collatz seaweed. '
  + 'Arrow keys turn the view. Enter chooses a number and sends a light along its path to 1. '
  + 'Below the coral you can ask for another number, type one of your own, or choose how many numbers grow.';

const never = () => () => {};

export function CollatzRoom() {
  // A phone grows fewer numbers, and the words say how many
  const small = useSyncExternalStore(never, isSmall, () => false);
  return <RoomFrame title="The Collatz Conjecture" opening={small ? OPENINGS.small : OPENINGS.large} replies={REPLIES} load={load} label={LABEL} />;
}
