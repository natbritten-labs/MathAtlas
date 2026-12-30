'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';

const load = () => import('./scene').then((m) => m.createRoom);

const OPENING: [number, string][] = [
  [0.8, 'This is matter in the young universe. It is spread almost evenly, with faint ripples.'],
  [7.5, 'Where there is a little more of it, gravity is a little stronger, and pulls in more.'],
  [14.5, 'Matter gathers into walls, threads and knots, and leaves great dark voids between them.'],
  [22.5, 'Today galaxies are strung along these threads. Astronomers call it the cosmic web.'],
  [30, 'Drag to look around. Tap a bright knot to fly to it, or a dark place to start again.'],
];
const REPLIES = ['Drag to look around. Tap a bright knot to fly to it, or a dark place to start again.'];

export function CosmologyRoom() {
  return (
    <RoomFrame
      title="Cosmology"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A slow flight through the matter of the universe while it grows from almost even to a web of glowing threads and knots with dark voids between. Use the arrow keys to look around. Press Enter to fly to a knot, or, if there is only darkness at that place, to start again with other ripples."
    />
  );
}
