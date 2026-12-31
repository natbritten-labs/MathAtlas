'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'A still salt lake at night under stars. A small brass instrument, with a drum of five rules, a glass eye and a jointed arm, moves along an endless row of lamps, lighting them and putting them out. '
  + 'Behind it every earlier moment of the row lies on the water as a line of light, and thousands of these lines weave a cloth of sails, from nearly white gold beside the machine to violet far off. '
  + 'Left and right arrow keys move back and forward through its history. Enter goes to a line further back. The buttons choose another machine.';

export function TheoryOfComputationRoom() {
  return <RoomFrame title="Theory of Computation" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
