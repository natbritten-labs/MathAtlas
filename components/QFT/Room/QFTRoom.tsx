'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];

export function QFTRoom() {
  return (
    <RoomFrame
      title="Quantum Field Theory"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A great dark table set with tens of thousands of small steel compass needles, lit by a cool window on the left and a warm lamp on the right. As the table cools the needles line up in patches that shine in different colours, with vortices between them. Use the arrow keys to move a magnet over the needles, and press Enter to send out a wave. A slider below sets the temperature."
    />
  );
}
