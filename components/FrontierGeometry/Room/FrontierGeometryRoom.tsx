'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [OPENING[OPENING.length - 1][1]];
const LABEL = 'The corridor of a grand old hotel at night, seen from above. It has a patterned carpet, walnut panels, brass and opal lamps, and it turns a right-angled corner. A coral velvet sofa is half-way round, with its hollow front against the inner corner and its back against both outer walls. '
  + 'Left and right arrows push the sofa along the corridor. Up and down arrows change the sofa. Enter taps the picture. Buttons choose a sofa, hold the sofa still so that the corridor turns instead, and let you design your own.';

export function FrontierGeometryRoom() {
  return <RoomFrame title="Frontier Geometry" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
