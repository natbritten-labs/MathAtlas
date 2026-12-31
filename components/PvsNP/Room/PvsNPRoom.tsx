'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [OPENING[OPENING.length - 1][1]];
const LABEL = 'A puzzle of dark lacquered square tiles on green velvet. Each tile edge carries half a moth, and where two halves meet they make one moth, which lifts its wings: luna moths, sunset moths, pink hawk-moths, garden tigers, death’s-heads and blue underwings. '
  + 'Arrow keys choose a tile. Enter turns it a quarter. Space picks it up, and puts it down again in another place. The buttons check the board, let the computer search, make a new puzzle and choose its size.';

export function PvsNPRoom() {
  return <RoomFrame title="P versus NP" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
