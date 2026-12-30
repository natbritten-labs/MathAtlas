'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';

const load = () => import('./scene').then((m) => m.createRoom);

const OPENING: [number, string][] = [
  [0.8, 'Start with one spray of petals.'],
  [5, 'Turn it a fifth of the way round, and again, until it is back where it began.'],
  [10.4, 'Now copy it by every turn that leaves an icosahedron looking the same. There are exactly 60.'],
  [18, 'Do any two of those turns, one after the other, and you get another of the 60. Together they are a group.'],
  [27, 'Draw something, and all 60 copies draw with you. Tap for a different group.'],
];
const REPLIES = ['Draw something, or tap for a different group.'];

export function GroupRoom() {
  return (
    <RoomFrame
      title="Group Theory"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A ball of silken petals around a lamp, made from one spray copied by the 60 turns of an icosahedron. Drag to draw a stroke that is copied everywhere. Use the arrow keys to turn it, and press Enter to change the group."
    />
  );
}
