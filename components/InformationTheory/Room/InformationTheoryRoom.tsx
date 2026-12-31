'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'A great hanging mobile in a tall white gallery, turning slowly in daylight, with soft shadows on the wall. Each coloured steel plate is a letter, and its weight is how often the letter occurs in a text. '
  + 'Every rod carries two pieces and hangs from the point where they balance. Going down from the top wire, left is 0 and right is 1, and the steps to a letter are its code. '
  + 'Left and right arrow keys turn the mobile, and Enter shows the code of the next letter. After the opening you can type a message of your own, or choose a ready text.';

export function InformationTheoryRoom() {
  return <RoomFrame title="Information Theory" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
