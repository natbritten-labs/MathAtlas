'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';

const load = () => import('./scene').then((m) => m.createRoom);

const OPENING: [number, string][] = [
  [0.8, 'In empty space, light travels in straight lines.'],
  [3.8, 'Put a black hole in the way, and the light bends around it.'],
  [8.8, 'Now give it a disk of glowing gas. The arch over the top is the back of the disk.'],
  [14.5, 'Drag to fly around it. Tap the gas to light it up.'],
];
const REPLIES = [
  'Watch it go round. The gas closer in moves faster, so the spot is stretched into an arc.',
  'Look underneath too. Some of its light goes around the hole and reaches you a second way.',
  'Drag to fly around it. Tap the gas to light it up.',
];

export function BlackHoleRoom() {
  return (
    <RoomFrame
      title="Black holes"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A black hole with a glowing disk of gas, drawn by following light through curved space. Use the arrow keys to fly around it, and press Enter to light up a spot of gas."
    />
  );
}
