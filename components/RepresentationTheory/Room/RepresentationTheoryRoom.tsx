'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { LABEL, OPENING, REPLIES } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

/** Sand on a singing brass plate, and the five ways a note can answer when the square is turned */
export function RepresentationTheoryRoom() {
  return <RoomFrame title="Representation Theory" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
