'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { LABEL, OPENING, REPLIES } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

/** Silk let down over hidden things: of all the sheets there could be, it finds the one with least energy */
export function FunctionalAnalysisRoom() {
  return <RoomFrame title="Functional Analysis" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
