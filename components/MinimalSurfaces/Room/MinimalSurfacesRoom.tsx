'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';

const load = () => import('./scene').then((m) => m.createRoom);

const OPENING: [number, string][] = [
  [0.8, 'A film of soap hangs between two rings. It pulls itself in, to as little area as it can.'],
  [7, 'The colours come from its thickness. As the soap drains away, they slide down.'],
  [13, 'Pull the rings apart and the waist narrows. When the gap is two thirds of a ring’s width, the film snaps into two flat discs.'],
  [21, 'At every point, the stretched film bent as much one way as the other. A surface with the same rule can go on for ever.'],
  [28, 'This one is the gyroid. It divides space into two labyrinths that never meet. Here one is lit gold and the other blue.'],
  [35.5, 'Some butterflies grow this shape in their wing scales.'],
  [40, 'In some directions you can see straight through it. We are flying in along one of them.'],
  [46, 'Drag to steer. Tap a wall to open it and see the other labyrinth.'],
];
const REPLIES = ['Drag to steer. Tap a wall to open it and see the other labyrinth.'];

export function MinimalSurfacesRoom() {
  return (
    <RoomFrame
      title="Minimal Surfaces"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A soap film between two rings stretches until it snaps. Then a block of the gyroid appears, a surface that divides space into two labyrinths, one lit gold and the other blue, and a flight begins through its curving porcelain halls. Use the arrow keys to steer, and press Enter to open the wall ahead and cross into the other labyrinth."
    />
  );
}
