'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, LABEL, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);
const REPLIES = [INVITE];

export function HomotopyTypeTheoryRoom() {
  return <RoomFrame title="Homotopy Type Theory" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
