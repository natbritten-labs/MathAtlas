'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'A round enamelled disc with a gold edge lies on pale slate in window light. It holds five round medallions of green, amber, garnet, violet and blue enamel, one for each last digit in base 5. '
  + 'Each holds five smaller ones for the digit before, and so on inwards without end, so every whole number has one place, marked by a point of light. Adding 1 turns the great wheel by one step, and the wheels inside turn wherever a digit carries. '
  + 'Arrow keys tilt the view. Enter moves the light to a medallion, and Enter again adds 1. A box takes any whole number or simple fraction, and buttons add 1, multiply by the prime, go deeper or back, and choose the prime 2, 3, 5 or 7.';

export function PAdicNumbersRoom() {
  return <RoomFrame title="p-adic Numbers" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
