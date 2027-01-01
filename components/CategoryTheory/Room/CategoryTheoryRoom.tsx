'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { LABEL, OPENING, REPLIES } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

/** Two drawings on two walls, and the one path in space that casts them both */
export function CategoryTheoryRoom() {
  return <RoomFrame title="Category Theory" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
