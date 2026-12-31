'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { HINT, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [HINT];

export function MechanicsRoom() {
  return (
    <RoomFrame
      title="Classical Mechanics"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A steel bob on a very long wire swings over a black floor in a dark hall and pours a thin thread of sand, which draws its path as fine ridges. Use the arrow keys to pull the bob aside; it is let go when you stop. Press Enter to sweep the floor and start a new figure."
    />
  );
}
