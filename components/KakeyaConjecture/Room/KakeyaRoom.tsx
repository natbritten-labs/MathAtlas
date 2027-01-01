'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'A steel needle on a table covered with old gold leaf. The needle turns inside a circle, then inside a smaller curved triangle. '
  + 'A fan of dyed silk opens, is cut into blades, and the blades slide over one another without turning, until 512 slivers make a tree that covers about a fifth of the space. '
  + 'A second tree is laid across the first, and together they hold the needle in every direction. '
  + 'Left and right arrow keys turn the needle, up and down tilt the view, and Enter lights a blade. Two sliders set the number of blades and how far they have slid, and buttons choose the circle, the deltoid, one fan or two.';

export function KakeyaRoom() {
  return <RoomFrame title="The Kakeya Conjecture" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
