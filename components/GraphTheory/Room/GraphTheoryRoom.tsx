'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);
const REPLIES = [INVITE];

export function GraphTheoryRoom() {
  return (
    <RoomFrame
      title="Graph Theory"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A small old city under snow at night, on two islands and both banks of a black river. Seven bridges join the four pieces of land. Somebody with a lantern walks over them, and each bridge they cross stays lit. Use the arrow keys to turn the city, and press Enter to send the lantern over the next bridge. Buttons below start the walk again, build an eighth bridge, and show the city as a graph of four lights and seven threads."
    />
  );
}
