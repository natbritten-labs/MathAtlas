'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'Inside an endless weave of thin silver, white gold and moonstone rings, each linked with its neighbours, layer behind layer into the dark. '
  + 'A square sheet of golden light stands in it, and every thread that passes through the sheet shines gold at the crossing. From far away the weave looks like smooth folded satin. '
  + 'Left and right arrow keys tilt the sheet, up and down move it, and Enter plucks the weave. Two sliders below set the size of the sheet and your distance.';

export function LoopQuantumGravityRoom() {
  return <RoomFrame title="Loop Quantum Gravity" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
