'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { OPENING, REPLIES } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const LABEL = 'A planet with seas, land and streaming clouds, seen from space, and a smaller planet shaped like a ring beside it, both lit by a low sun. '
  + 'Fine rings of light mark every spot where the air is still, gold for plus one and blue for minus one. On the ball they always add up to 2, and on the ring to 0. '
  + 'The arrow keys turn the world. Enter goes from one still spot to the next and counts it with a small arrow, and Escape ends the count. '
  + 'Buttons choose a ball, a ring or a world with two holes, make the weather calmer or wilder, and show the winds as threads.';

export function AlgebraicTopologyRoom() {
  return <RoomFrame title="Algebraic Topology" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
