'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];

export function CryptographyRoom() {
  return (
    <RoomFrame
      title="Cryptography"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A dark plastered room at sunset. On the left stand two brass screens, one in front of the other, each pierced with thousands of small holes in random places. Sunlight that passes through both of them falls on the end wall as spots of light, and the spots form a picture, such as a bird. Use the left and right arrow keys to slide the front screen out of line, and press Enter to look at one dot of the picture. Buttons below choose another picture."
    />
  );
}
