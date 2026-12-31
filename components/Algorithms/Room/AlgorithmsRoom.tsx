'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { OPENING_WORDS } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = ['A new search sets out from the last place it reached.'];

export function AlgorithmsRoom() {
  return (
    <RoomFrame
      title="Algorithms"
      opening={OPENING_WORDS}
      replies={REPLIES}
      load={load}
      label="A round hedge maze at night, seen from the air, with a pavilion on a pool in the middle. A search lights the lanterns along its paths in order of distance, and then the best route shines. Use the arrow keys to turn the garden, and press Enter to send a search to another place. Two buttons flood the paths and grow a new garden."
    />
  );
}
