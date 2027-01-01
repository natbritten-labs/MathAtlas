'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);
const REPLIES = [INVITE];
const LABEL = 'A chessboard of black lacquer and green jade on a stone terrace. Its first row holds 1, 2, 4, 8 and so on up to 128 grains of rice. From the tenth square on, the heaps stand in a line that leads down over flooded rice fields, '
  + 'each holding twice as much as the one before, until the last ones are mountains of rice above the clouds. The heap of square 64 is about 4,500 metres high. A small brown heap beside the board shows what adding 1,000 grains each time would give. '
  + 'Left and right arrows fly from square to square, up and down raise and lower the view, and Enter reads the heap in front. Home returns to the board, and End goes to square 64. '
  + 'Sliders choose the square and a number to pass. Buttons change the rule, and turn the heaps into columns that count doublings.';

export function FunctionsRoom() {
  return <RoomFrame title="Functions and Their Graphs" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
