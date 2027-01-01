'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);
const REPLIES = [INVITE];
const LABEL = 'A rocky coast and a round island at dusk, seen from the sea. The shoreline is the curve of an equation, and small lamps stand where both coordinates are fractions. '
  + 'A beam through two lamps lands at a third such place, whose mirror image lights up as well. Behind the shore stand hills whose skyline comes from counting solutions of the equation for each prime. '
  + 'Enter lights the next lamp. Comma and full stop go from lamp to lamp and read their fractions, and B sends a beam from the lamp chosen, or through two chosen lamps. 1 to 4 choose the shore. '
  + 'L lights more, R starts again, H shows the hills of all four shores, V looks from above. Plus and minus change how many primes are counted. Arrow keys look round. Buttons and a slider do the same.';

export function BsdRoom() {
  return <RoomFrame title={"Birch and Swinnerton-\u2060Dyer"} opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
