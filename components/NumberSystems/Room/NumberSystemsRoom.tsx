'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { OPENING, REPLIES } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const LABEL = 'A dark room at night. A tall folding screen of black lacquer stands on a wooden floor. '
  + 'On it lies a great curling dragon, made of thousands of small squares of gold leaf. Each leaf is one number, written with the digits 0 and 1 in base i minus 1, and it lies where its digits lead. '
  + 'Darker dragons of the same shape fit into its curls. A candle burns on one side, and a light moves slowly over the gold. '
  + 'Arrow keys move the light. Enter picks another number and draws the arrows that lead to it. Plus and minus change the number of digits. '
  + 'Buttons choose the base, count leaf by leaf, copy the shape once more, and make the neighbours shine.';

export function NumberSystemsRoom() {
  return <RoomFrame title="Number Systems" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
