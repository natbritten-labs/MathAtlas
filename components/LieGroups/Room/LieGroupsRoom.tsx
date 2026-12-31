'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'A blue and gold globe in a sunlit marble courtyard, held by silk ribbons, crimson on one side and ivory on the other, that run to posts all round. '
  + 'The globe keeps turning the same way. The ribbons sweep over and under it without touching, and after every second turn they are back as they were at the start. '
  + 'Left and right arrow keys turn the globe, up and down raise and lower the view. Enter goes from ribbon to ribbon and picks it out in colour, and Escape lets it go. '
  + 'Buttons choose the number of ribbons, show how they wind up without the trick, and look from above.';

export function LieGroupsRoom() {
  return <RoomFrame title="Lie Groups & Lie Algebras" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
