'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'A marble quarry in the mountains at sunrise. In the corner of a huge box cut from the rock stands a stack of 60 by 60 by 60 places for equal white blocks, lower and lower towards us, with a turquoise pool in front. '
  + 'The stack was drawn at random from all that are possible. Its corners are smooth, and the rough steps between them fill a round bowl. Seen exactly along the diagonal, it is a flat hexagon of diamond tiles in three directions, and the bowl is nearly a circle. '
  + 'Arrow keys turn the view, which goes flat at the diagonal. Enter lifts out or puts in one block. '
  + 'Buttons choose the size and shape of the box, show the circle, go to the flat view, and empty the box, fill it or draw a new random stack.';

export function CombinatoricsRoom() {
  return <RoomFrame title="Combinatorics &amp; Counting" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
