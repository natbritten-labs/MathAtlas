'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

// The scene tells the opening itself, because its words depend on the size of the screen
const OPENING: [number, string][] = [];
const REPLIES = [INVITE];
const LABEL = 'Dusk over wet fields, with swallows on telegraph wires. Each bird on the upper wire stands at an eigenvalue of a table of random numbers, and they keep their distance. The birds on the lower wire stand at places of pure chance, some pressed together and some far apart. '
  + 'Behind them, in front of a great setting sun, as many as 2,000 swallows sit on many wires, and together they fill a half circle. '
  + 'Arrow keys look round. Enter sends up the birds on both wires to a new table and new places. Comma and full stop slide the numbers of the table, plus and minus change its size, 0, 1, 2 and 4 set the strength of the push, T shows the table, and Escape starts again. Buttons and sliders do the same.';

export function RandomMatrixRoom() {
  return <RoomFrame title="Random Matrices" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
