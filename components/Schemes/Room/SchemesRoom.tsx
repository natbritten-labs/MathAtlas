'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { LABEL, OPENING, REPLIES } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

/** Mumford's treasure map as a sea chart: one equation seen over every prime number */
export function SchemesRoom() {
  return <RoomFrame title="Schemes &amp; Modern Algebraic Geometry" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
