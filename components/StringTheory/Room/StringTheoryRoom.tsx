'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'A dark hall. Glowing loops of string rise over black water, and each leaves its own history below it as a tube of thin blown glass, amber where it is new, then rose, green, blue and violet. '
  + 'The tubes join and part, so that together they make one branching plant of glass, with a stem in the water and wide open mouths, fluted by the vibration of the strings. '
  + 'Arrow keys turn the glass, and Enter plucks a string. Buttons below give every string the same note.';

export function StringTheoryRoom() {
  return <RoomFrame title="String Theory" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
