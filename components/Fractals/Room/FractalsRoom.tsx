'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';

const load = () => import('./scene').then((m) => m.createRoom);

const OPENING: [number, string][] = [
  [0.8, 'This is the Mandelbrot set. One short rule, used over and over, draws all of it.'],
  [7, 'Its edge never becomes smooth, however close you get.'],
  [13, 'You are falling into it now, and every second and a half it grows more than four times larger.'],
  [20, 'Tap anywhere to fall in there instead.'],
];
const REPLIES = [
  'Wherever you fall in, a tiny copy of the whole set is waiting.',
  'Tap anywhere to fall in there instead.',
];

export function FractalsRoom() {
  return (
    <RoomFrame
      title="Fractals"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="An endless fall into the glowing edge of the Mandelbrot set, past spirals within spirals, to a tiny copy of the whole set. Use the arrow keys to look around, and press Enter to fall in somewhere else."
    />
  );
}
