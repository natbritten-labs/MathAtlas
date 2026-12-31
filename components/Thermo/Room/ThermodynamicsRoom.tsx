'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { HINT, OPENING_WORDS } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [HINT];

export function ThermodynamicsRoom() {
  return (
    <RoomFrame
      title="Thermodynamics"
      opening={OPENING_WORDS}
      replies={REPLIES}
      load={load}
      label="A snow crystal of clear ice growing in dark, cold air, from a speck to a plate to a star with six branching arms, while warmth leaves its growing tips. Use the left and right arrow keys to cool or warm the air, the up and down arrow keys to make it moister or drier, and press Enter to tap the crystal or the dark beside it. Above 0 °C the crystal melts into a drop."
    />
  );
}
