'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { LABEL, OPENING, REPLIES } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

/** Bronze brushed along a flow: smooth the flow, and only what goes round the holes is left */
export function HodgeConjectureRoom() {
  return <RoomFrame title="Hodge Conjecture" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
