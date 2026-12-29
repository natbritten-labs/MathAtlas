'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';

const load = () => import('./scene').then((m) => m.createRoom);

const OPENING: [number, string][] = [
  [0.8, 'One speck of dust, following three simple rules. Nothing here is random.'],
  [7.2, 'Now a whole cloud of specks, all starting in almost exactly the same place.'],
  [11.5, 'The tiny differences between them grow, and grow.'],
  [17.5, 'Soon they are everywhere. That is chaos.'],
  [23, 'Drag to look around. Tap to drop a new cloud.'],
];
const REPLIES = [
  'They start closer together than you could ever see. Give them a few seconds.',
  'The colours show where each speck began. Watch them get folded together.',
  'Drag to look around. Tap to drop a new cloud.',
];

export function ChaosRoom() {
  return (
    <RoomFrame
      title="Chaos"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="The Lorenz attractor, a butterfly shape traced by a cloud of coloured specks that start together and drift apart. Use the arrow keys to look around it, and press Enter to drop a new cloud."
    />
  );
}
