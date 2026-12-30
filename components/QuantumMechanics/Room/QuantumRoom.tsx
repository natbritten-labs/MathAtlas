'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';

const load = () => import('./scene').then((m) => m.createRoom);

const OPENING: [number, string][] = [
  [0.8, 'This is one atom of hydrogen. It has a single electron. Look for it, and you find it in one place.'],
  [5, 'Do the same again with thousands of atoms, and it turns up somewhere different each time.'],
  [11, 'Together they make a cloud. It is brighter where the electron is likelier to be found.'],
  [18, 'The cloud comes from a wave, and its colours show where the wave is in its cycle.'],
  [26, 'Tap to make the electron drop to a lower level.'],
];
const REPLIES = ['Drag to look around. Tap to make the electron jump.'];

export function QuantumRoom() {
  return (
    <RoomFrame
      title="Quantum Mechanics"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A hydrogen atom. Flashes mark the places where its electron is found, and thousands of them build up a glowing cloud. Use the arrow keys to look around it, and press Enter to make the electron jump between levels, giving out or taking in coloured light."
    />
  );
}
