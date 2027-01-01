'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'A round loom of pale wood stands in a dyer’s workshop in morning light. Seventeen brass pegs stand round its ring, one for each person, and a cord joins every two: red for friends, blue for strangers. '
  + 'The cords cross in layers and make a regular weave in which no four people are joined by one colour. '
  + 'Left and right arrow keys go from cord to cord, Enter changes the colour of that cord, and up and down turn the loom. A group joined by one colour rises out of the weave and glows. '
  + 'Buttons choose how many people there are, whether to avoid three or four of one colour, string the cords at random, find a group of one colour, and show a way to avoid it if there is one.';

export function RamseyTheoryRoom() {
  return <RoomFrame title="Ramsey Theory" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
