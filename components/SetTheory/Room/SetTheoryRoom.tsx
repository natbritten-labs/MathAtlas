'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'A mountain path at dusk, running through red wooden gates lit by lanterns. There is a gate for every whole number, closer and closer together, and after all of them a larger black and gold gate marked omega. '
  + 'Then the rows begin again. Seen from above, the path winds up a dark wooded mountain, and every row of small lights ends at a great gate, all the way to omega squared at the summit. '
  + 'Left and right arrow keys look round. On the path, up and down walk forward and back. Enter names a gate. Buttons come closer to the summit, go back, pair the gates with the whole numbers, and change between the path and the mountain.';

export function SetTheoryRoom() {
  return <RoomFrame title="Set Theory" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
