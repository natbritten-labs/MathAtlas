'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';

const load = () => import('./scene').then((m) => m.createRoom);

const OPENING: [number, string][] = [
  [0.8, 'This is the landscape of Riemann’s zeta function. The colours show the direction its values point in.'],
  [6.5, 'Each light stands on a zero, where the ground falls away for ever.'],
  [13, 'They stand in one straight line. Riemann guessed in 1859 that they always do, and it was proved in 2026.'],
  [21, 'Every zero also makes a wave. Add up the waves, and lights appear in the sky at the prime numbers.'],
  [29, 'Tap a light to see its wave. Drag to look around.'],
];
const REPLIES = ['Tap a light to see its wave. Drag to look around.'];

export function RiemannRoom() {
  return (
    <RoomFrame
      title="Riemann Hypothesis"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A flight at night over the landscape of the zeta function. Beams of light rise from its zeros, which stand in a straight line to the horizon, and northern lights hang above the prime numbers. Use the arrow keys to look around, and press Enter to see the wave of one zero."
    />
  );
}
