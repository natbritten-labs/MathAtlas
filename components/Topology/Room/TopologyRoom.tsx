'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { HINT, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [HINT];
const LABEL = 'Blue and white porcelain on a dark table, lit by one window. A cup with a gold thread tied through its handle softens into a ring, and the thread is still caught. '
  + 'Around it stand a jug, bowls, a vase, jars, a mug, a ewer, a cup with two handles and a pretzel, which soften into balls and rings with one, two or three holes. '
  + 'Arrow keys turn the view. Enter softens a piece, or brings it back.';

export function TopologyRoom() {
  return <RoomFrame title="Topology" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
