'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { POINTS, wildLine } from '@/lib/geometric-flows/wild-lines';
import { solve } from './solve';
import { INVITE, OPENING } from './words';

const load = async () => {
  // On a tall screen the line starts turned, so that it fills the picture. The flow does not mind.
  const turn = window.innerWidth < 0.8 * window.innerHeight ? 0.3 : 0;
  const [{ createRoom }, flow] = await Promise.all([import('./scene'), solve(wildLine('coast', POINTS, turn))]);
  return createRoom(flow);
};
const REPLIES = [INVITE];
const LABEL = 'A large slice of agate stands on a window ledge with the low evening sun behind it. Its rim is wild, with capes and bays of every size, and inside it band follows band, calmer and rounder, down to a small round eye. '
  + 'Each band is a closed line at one moment of curve shortening flow. Smaller stones from other lines stand around it: a star, a flower, a leaf, a spiral and a letter S. '
  + 'Arrow keys turn the stone in the light. Enter goes from one moment to the next and tells how long the line was then. '
  + 'A slider goes through time, Grow plays the flow again, and buttons choose the first line. Draw lets you draw your own with a finger or a mouse.';

export function GeometricFlowsRoom() {
  return <RoomFrame title="Geometric Flows" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
