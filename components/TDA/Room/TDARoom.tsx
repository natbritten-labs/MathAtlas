'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'A lily pond in morning light, seen from above. Each bud on the water is a data point, and a round pad grows about every bud at the same speed. '
  + 'Pads that touch join into rafts, and the rafts close into five rings of leaves round five pools of open water, each with a flower and a carp. '
  + 'Under the picture a barcode shows when each pool opened and when it closes: many short bars and five long ones. '
  + 'Right and up arrow keys grow the pads, left and down shrink them. Enter goes from pool to pool, longest-lived first, and tells when each opens and closes. Escape puts the garden back. '
  + 'Two sliders set the size of the pads and the noise, and buttons plant the buds along five rings, one ring, a figure of eight, a spiral, or by chance.';

export function TDARoom() {
  return <RoomFrame title="Topological Data Analysis" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
