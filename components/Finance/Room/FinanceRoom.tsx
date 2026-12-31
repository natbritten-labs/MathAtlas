'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'An old weaving workshop at dusk. One silk thread, the made-up past of a share price, comes to a knot that stands for today. From the knot, hundreds of fine silk threads fan out, each a possible future of the price, '
  + 'and end over a walnut bar in a heap shaped like a lopsided bell. A silver rod marks the fixed price of an option, and only the threads that end above it shine. '
  + 'Arrow keys move the rod and turn the loom, and Enter lights one thread and tells its story. A slider sets how restless the price is.';

export function FinanceRoom() {
  return <RoomFrame title="Finance" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
