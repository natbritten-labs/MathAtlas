'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';

const load = () => import('./scene').then((m) => m.createRoom);

const OPENING: [number, string][] = [
  [0.8, 'Two jets of ink, shot straight at each other.'],
  [4.4, 'Each one curls into a pair of whirls. When they meet, they swap partners and leave another way.'],
  [11, 'Every swirl here is worked out from the Navier–Stokes equations as you watch.'],
  [19, 'In three dimensions, mathematicians are still working out when those equations break down.'],
  [27, 'Stir it. Tap to drop in more ink.'],
];
const REPLIES = [
  'Every drop opens like a flower, and each petal is a pair of whirls.',
  'Stir it. Tap to drop in more ink.',
];

export function FluidsRoom() {
  return (
    <RoomFrame
      title="Fluid Dynamics"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="Glowing ink in dark water. Two jets collide and curl apart into swirls. Use the arrow keys to push the water, and press Enter to drop in more ink."
    />
  );
}
