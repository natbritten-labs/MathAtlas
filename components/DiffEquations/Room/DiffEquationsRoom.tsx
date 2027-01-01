'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'A tropical river at night, under a low moon. A great mangrove tree and smaller trees along the bank are full of fireflies, and everything is lit by their flashes and mirrored in black water. '
  + 'This is a model, in which each firefly follows one differential equation: it keeps its own rhythm, and hurries or waits a little to follow the average of all. '
  + 'Left and right arrow keys look along the river, and up and down raise and lower the eye. Enter startles the fireflies in one part of the great tree. '
  + 'A slider sets how much they heed one another. Below its critical value of 0.40 they never agree, and above it they fall into step. A button startles all of them.';

export function DiffEquationsRoom() {
  return <RoomFrame title="Differential Equations" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
