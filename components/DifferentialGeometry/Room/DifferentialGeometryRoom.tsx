'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { HINT, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [HINT];
const LABEL = 'A still life in window light: oranges on dark green velvet. One orange is cut round in a single strip and rolls across the cloth, leaving its peel behind as a flat double spiral. '
  + 'Beside it lie the bare fruit, an orange with a triangle of threads pinned to it, and a curled sheet of paper. '
  + 'Left and right arrow keys roll the orange back and forth along its peel. Enter asks about the peel. The buttons choose how wide the next orange is cut.';

export function DifferentialGeometryRoom() {
  return <RoomFrame title="Differential Geometry" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
