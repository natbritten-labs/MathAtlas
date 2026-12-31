'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { HINT, OPENING_WORDS } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [HINT];

export function CyclesRoom() {
  return (
    <RoomFrame
      title="Cycles and Chaos"
      opening={OPENING_WORDS}
      replies={REPLIES}
      load={load}
      label="A machine of glass and brass in a dark workshop, in which coloured water stands for money. Streams of spending fall into a tall tank of income, which drains through valves into tanks for the government, the banks and other countries, and is pumped back to the top. A pen draws the level of income on a drum of paper. Use the arrow keys to look around, and press Enter to open or shut the government’s spending valve. Three buttons choose how firms invest."
    />
  );
}
