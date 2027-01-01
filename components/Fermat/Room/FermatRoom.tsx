'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { LABEL, OPENING, REPLIES } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

/** Two cubes of glass blocks that almost make a third */
export function FermatRoom() {
  return <RoomFrame title="Fermat’s Last Theorem" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
