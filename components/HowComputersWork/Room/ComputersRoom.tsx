'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';

const load = () => import('./scene').then((m) => m.createRoom);

const HINT = 'Tap a 0 or a 1 to change the numbers. Tap a gate or a transistor to see what it does. Drag to move the light.';
const OPENING: [number, string][] = [
  [0.8, 'This is a silicon chip. The lines on it are so fine that they split white light into colours.'],
  [7.5, 'Closer in, the colours turn into metal wiring, laid down in layers. Here a pit has been cut through the upper ones.'],
  [14.5, 'At the bottom are the transistors. Each one is a switch, and electricity turns it on and off.'],
  [21, 'Joined up, they can add. This is 15 + 1, and a carry is passing from each column to the next.'],
  [30, HINT],
];
const REPLIES = [HINT];

export function ComputersRoom() {
  return (
    <RoomFrame
      title="How Computers Work"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A flight down into a silicon chip, to a small circuit of transistors and metal wires that adds two numbers of four bits. Wires light up while they carry a 1. Use the arrow keys to move the light and the view, press Enter to hear what the gate in the middle does, and press Tab to reach a button for each bit of the two numbers."
    />
  );
}
