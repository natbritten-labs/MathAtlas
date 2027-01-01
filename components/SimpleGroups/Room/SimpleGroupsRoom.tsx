'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { LABEL, OPENING, REPLIES } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

/** Five cubes in a gold cage, and the sixty turns that cannot be split */
export function SimpleGroupsRoom() {
  return <RoomFrame title="Finite Simple Groups" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
