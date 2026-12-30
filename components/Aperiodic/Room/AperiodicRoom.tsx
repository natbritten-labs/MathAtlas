'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';

const load = () => import('./scene').then((m) => m.createRoom);

const OPENING: [number, string][] = [
  [0.8, 'This tile is called the hat. It has thirteen sides.'],
  [5, 'Copies of it can cover a floor of any size, but the pattern as a whole never repeats.'],
  [12, 'Some of the hats have to be turned over. They are the gold ones, about one in every eight.'],
  [19, 'The hats gather into clusters, the clusters into larger clusters, and so on without end.'],
  [27, 'Drag to glide over the floor. Tap a hat to see the clusters it belongs to.'],
];
const REPLIES = ['Drag to glide over the floor. Tap a hat to see the clusters it belongs to.'];

export function AperiodicRoom() {
  return (
    <RoomFrame
      title="Aperiodic Tilings"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A great polished floor of blue enamel tiles in gold wire. Every tile is the same thirteen-sided shape, the hat, and the few that are turned over are gold. Use the arrow keys to glide over the floor, and press Enter to light up the clusters that one hat belongs to, and then every other place where the same group of hats appears."
    />
  );
}
