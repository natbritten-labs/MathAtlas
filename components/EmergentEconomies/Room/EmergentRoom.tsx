'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { HINT, OPENING_WORDS } from './words';

const load = () => import('./scene').then((m) => m.createRoom);
const REPLIES = [HINT];

export function EmergentRoom() {
  return (
    <RoomFrame
      title="Emergent Economies"
      opening={OPENING_WORDS}
      replies={REPLIES}
      load={load}
      label="Piles of old gold coins stand in rows on a black polished table under one low lamp. Each pile is what one of 300 people has, and coins fly between the piles as they trade. Use the left and right arrow keys to turn the table. Press Enter to ask about a pile. The buttons set how much of everybody’s wealth is shared out equally after every 300 trades."
    />
  );
}
