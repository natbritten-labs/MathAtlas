'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [OPENING[OPENING.length - 1][1]];
const LABEL = 'A great flock of starlings over a winter marsh at first light, mirrored in still water. A matrix moves every bird at once, so the round flock is drawn out into a long ellipsoid. '
  + 'Golden lines of birds run straight through the middle: these are the directions that the matrix keeps. Below are the determinant and the eigenvalues. '
  + 'Arrow keys pull one bird and make a new matrix, and Enter applies the matrix again. The buttons choose a stretch, a shear, a rotation or a flattening.';

export function LinearAlgebraRoom() {
  return <RoomFrame title="Linear Algebra" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
