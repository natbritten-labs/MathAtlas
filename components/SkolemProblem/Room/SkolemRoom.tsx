'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

// The scene tells the opening itself, in step with the picture
const OPENING: [number, string][] = [];
const REPLIES = [INVITE];
const LABEL = 'A bright sea seen from the waterline, half above and half below. A long line of dolphins runs to the horizon, one for each number of a sequence. '
  + 'Those whose number is above zero leap in the air, those below zero swim under water, and a ring of light marks each one that is exactly zero. '
  + 'Left and right arrows run along the line, up and down arrows rise and dive. Enter or Z goes to the next zero, N to the next near miss, G types a place, '
  + 'keys 1 to 5 choose a rule, R changes its numbers, D dives, and Escape starts again. Buttons do the same.';

export function SkolemRoom() {
  return <RoomFrame title="The Skolem Problem" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
