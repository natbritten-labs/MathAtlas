'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';

const load = () => import('./scene').then((m) => m.createRoom);

const OPENING: [number, string][] = [
  [0.8, 'This is a knot, tied in a closed loop. However you pull it, it never comes undone.'],
  [6.2, 'Now stretch a film across it, like soap on a bent wire.'],
  [12, 'Every knot there is can be the edge of a surface like this one, with two separate sides.'],
  [19, 'On this knot, the film can swing all the way round and sweep through the whole of space.'],
  [27, 'Tap the film to pop it.'],
];
const REPLIES = ['Pop. Here comes another knot.', 'Drag to look around. Tap the film to pop it.'];

export function KnotRoom() {
  return (
    <RoomFrame
      title="Knot Theory"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A golden wire tied in a knot, with a shimmering film like soap stretched across it, gold on one side and blue on the other. Use the arrow keys to look around it, and press Enter to pop the film and see another knot."
    />
  );
}
