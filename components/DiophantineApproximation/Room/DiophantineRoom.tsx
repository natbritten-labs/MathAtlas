'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { HINT, OPENING_WORDS } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [HINT];

export function DiophantineRoom() {
  return (
    <RoomFrame
      title="Diophantine Approximation"
      opening={OPENING_WORDS}
      replies={REPLIES}
      load={load}
      label="Pearls of every size stand in a row on a wet black floor, one for each fraction, touching but never overlapping. A thread of light falls between them towards a number, and the view follows it down without end. Use the left and right arrow keys to change the number, the up and down arrow keys to climb or fall, and press Enter to visit a pearl. Four buttons choose the golden ratio, the square root of 2, e or pi."
    />
  );
}
