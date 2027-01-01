'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);
const REPLIES = [INVITE];
const LABEL = 'A wide stone terrace at dawn. Thousands of thin glazed dominoes stand on it in nested L shapes, which begin with a single domino in the corner. '
  + 'When the first falls, each L knocks over the next, and the fallen ones lie flat and make a shining square that keeps growing. '
  + 'Arrow keys look round. Enter pushes the first domino, or sets them all up again when it has fallen. Plus and minus change the gap between the rows. '
  + 'Buttons choose the sum, set the gap, push the first domino, take a row away, set the rows up again and tell more about the picture.';

export function ProofTechniquesRoom() {
  return <RoomFrame title="Proof Techniques" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
