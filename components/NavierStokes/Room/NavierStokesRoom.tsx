'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, LABEL, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);
const REPLIES = [INVITE];

export function NavierStokesRoom() {
  return <RoomFrame title="The Navier–Stokes Problem" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
