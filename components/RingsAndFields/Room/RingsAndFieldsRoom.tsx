'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { LABEL, OPENING, REPLIES } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

/** Arithmetic strung as sculpture: a thread from every number to its answer */
export function RingsAndFieldsRoom() {
  return <RoomFrame title="Rings &amp; Fields" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
