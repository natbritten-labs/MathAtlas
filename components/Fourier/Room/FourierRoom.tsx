'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';

const load = () => import('./scene').then((m) => m.createRoom);

const OPENING: [number, string][] = [
  [0.8, 'A circle turns at a steady speed. The light on its rim draws a circle too.'],
  [7, 'Put a smaller circle on the rim, turning twice as fast the other way. Now the light draws something new.'],
  [13.5, 'Keep adding circles, each with its own size and its own steady speed.'],
  [20.5, 'Here 1,023 circles, stacked one on another, draw a hummingbird.'],
  [27.5, 'Draw a line, and circles will draw it back. Tap to change how many there are.'],
];
const REPLIES = ['Draw a line, or tap to change how many circles there are.'];

export function FourierRoom() {
  return (
    <RoomFrame
      title="Fourier"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A tower of turning rings of light above a dark glass table. Each ring rides on the rim of the one before, and the last one draws a picture on the glass in a single line. Drag to draw a line of your own, which the circles then draw back. Use the arrow keys to walk round the table, and press Enter to change the number of circles."
    />
  );
}
