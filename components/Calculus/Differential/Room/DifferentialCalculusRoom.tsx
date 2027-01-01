'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

// The scene tells the opening itself, in step with the picture
const OPENING: [number, string][] = [];
const REPLIES = [INVITE];
const LABEL = 'A timber roller coaster on wet sand by the sea, after sunset. The track is the graph of a function. The car’s headlamp shines along the tangent line, '
  + 'and a row of pink lamps under the track hangs at the height of the slope: the derivative. '
  + 'Left and right arrows move the car, up and down arrows raise and lower the nearest hill or valley. Enter or L goes to the next place where the beam is level. '
  + 'R rides or stops, A goes aboard, T slides two points together, S shows the second curve, I tells how the picture is drawn, and Escape starts again. Buttons do the same.';

export function DifferentialCalculusRoom() {
  return <RoomFrame title="Differential Calculus" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
