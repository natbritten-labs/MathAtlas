'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, LABEL, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);
const REPLIES = [INVITE];

export function AlgebraicGeometryRoom() {
  return <RoomFrame title="Algebraic Geometry" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
