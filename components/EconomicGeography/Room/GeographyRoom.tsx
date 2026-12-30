'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';

const load = () => import('./scene').then((m) => m.createRoom);

const OPENING: [number, string][] = [
  [0.8, 'Night in an imaginary country. Its people live in thousands of small villages, spread almost evenly.'],
  [7.5, 'Farmers stay on their land. Workshop workers can move, and they go where their wages buy the most.'],
  [14, 'Sending goods is getting cheaper. Now it pays to work beside other workshops, and some villages begin to grow.'],
  [21.5, 'Nobody planned these towns. Each grew by drawing workers in from the country around it.'],
  [30, 'Tap the land to move the nearest town there. Drag to fly.'],
];
const REPLIES = ['Tap the land to move the nearest town there. Drag to fly.'];

export function GeographyRoom() {
  return (
    <RoomFrame
      title="Economic Geography"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A night flight over an imaginary country whose lights gather from thousands of villages into towns and cities as transport gets cheaper. Use the arrow keys to fly, press Enter to move the nearest town to a place in view, and use the two buttons to make transport dearer or cheaper."
    />
  );
}
