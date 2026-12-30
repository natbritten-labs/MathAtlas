'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { HINT, OPENING_WORDS } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [HINT];

export function WavesRoom() {
  return (
    <RoomFrame
      title="Waves and Optics"
      opening={OPENING_WORDS}
      replies={REPLIES}
      load={load}
      label="Rain falling over a lake under dark clouds. Sunlight is followed through one raindrop, and then a double rainbow stands over the land. Use the up and down arrow keys to move the Sun, the left and right arrow keys to look around, and press Enter to visit a drop and see where its light goes. Two buttons make the drops smaller or larger."
    />
  );
}
