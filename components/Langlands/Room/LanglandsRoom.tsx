'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { OPENING, REPLIES } from './words';

const load = () => import('./scene').then((m) => m.createRoom);
const LABEL = 'A city of slender stone towers with lit windows, by night, along the still water of a wide bay. Each tower belongs to a prime number, and counting the solutions of an equation gives its height. '
  + 'Under the water hangs a second city of pale blue glass, whose depths come from multiplying brackets. It looks like a reflection, yet the two were worked out separately, and they agree at every prime. '
  + 'Arrow keys travel along the shore. Comma and full stop go from tower to tower and read both numbers. Enter taps the picture. Plus and minus change how many brackets are multiplied, and M multiplies them again. '
  + 'E chooses another equation, S changes one number in the equation or mends it, V shows the whole bay, and R makes a ripple. Escape returns to the start. Buttons and a slider do the same.';

export function LanglandsRoom() {
  return <RoomFrame title="The Langlands Program" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
