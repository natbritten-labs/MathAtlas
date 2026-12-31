'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];

export function ParticlePhysicsRoom() {
  return (
    <RoomFrame
      title="Particle Physics"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A round steel tank of clear, dark liquid, seen through its window. Particles cross it and leave threads of tiny bright bubbles: gentle curves, tight spirals, and sprays of tracks from one point. Pale blue threads belong to negative particles and pale gold ones to positive particles. Use the arrow keys to turn the tank, and press Enter to send in another particle. Buttons below set the strength of the magnet."
    />
  );
}
