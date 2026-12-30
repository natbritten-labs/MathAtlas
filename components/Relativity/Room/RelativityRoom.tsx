'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';

const load = () => import('./scene').then((m) => m.createRoom);

const OPENING: [number, string][] = [
  [0.8, 'An endless hall stands in still water, under the stars. You are drifting through it slowly.'],
  [7.5, 'Now you speed up, to nine tenths of the speed of light. The pillars are still straight, but they no longer look it.'],
  [16, 'You catch light at a different angle when you move. Even pillars you have already passed now appear in front of you.'],
  [24, 'Light from ahead turns bluer and brighter. Light from behind turns redder and fades.'],
  [31, 'Drag to look around, and behind you. Tap to change speed.'],
];
const REPLIES = ['Drag to look around, and behind you. Tap to change speed.'];

export function RelativityRoom() {
  return (
    <RoomFrame
      title="Relativity"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A flight through an endless hall of slender pillars and arches over dark water, seen as it would look close to the speed of light. Use the arrow keys to look around, and press Enter to change your speed."
    />
  );
}
