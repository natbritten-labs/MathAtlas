'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'A shallow salt lake from the air in early sunlight, turquoise and white, with about forty thousand flamingos standing in it. '
  + 'Above it about a hundred flying flamingos, drawn large, keep the shape of a bell curve. Each stands for one estimate of the number of birds, made by counting a few squares chosen by chance, and the middle of the bell is at the true count. '
  + 'Enter chooses a new set of squares at random and sends up one bird. The arrow keys turn and tilt the view, and Escape goes back to the bell. '
  + 'A slider sets how many squares are counted, and two buttons choose at random once or 100 times. Tapping the lake chooses squares by hand, and tapping a flying bird shows its sample.';

export function StatisticsRoom() {
  return <RoomFrame title="Statistics" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
