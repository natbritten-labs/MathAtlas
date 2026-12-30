'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';

const load = () => import('./scene').then((m) => m.createRoom);

const OPENING: [number, string][] = [
  [0.6, 'This bright point is an electric charge. Its field reaches out from it in every direction.'],
  [5, 'Move it, and the field far away does not know yet. The news runs outwards at the speed of light.'],
  [10.5, 'Shake it, and wave follows wave. A radio aerial sends its signal like this, and light is the same kind of wave.'],
  [20, 'Send it round in a circle at seven tenths of the speed of light, and its waves wind into a spiral.'],
  [28, 'Drag the charge to send out waves of your own, or tap to change how it moves.'],
];
const REPLIES = ['Drag the charge to send out waves of your own, or tap to change how it moves.'];

export function ElectromagnetismRoom() {
  return (
    <RoomFrame
      title="Electromagnetism"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A small bright electric charge in the dark, with thousands of fine field lines streaming out of it. When it moves, kinks run out along the lines as glowing shells, and when it circles they form a spiral. Drag to move the charge. Use the arrow keys to tug it, and press Enter to change between shaking, circling and stopping."
    />
  );
}
