'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];

export function CodesRoom() {
  return (
    <RoomFrame
      title="Error-Correcting Codes"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A dark hillside at night, set with 6,912 small glowing lamps, under a thin crescent of Mars. Flashes of light come down from Mars and set each lamp’s brightness, and together the lamps show a photograph of craters at the top of a Martian volcano. Use the left and right arrow keys to change how many flashes are read wrongly, and press Enter to look at one lamp’s flashes. Buttons below choose how the photograph is sent."
    />
  );
}
