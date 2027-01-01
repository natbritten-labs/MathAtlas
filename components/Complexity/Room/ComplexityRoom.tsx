'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'A thunderstorm over a dark sea, with a lighthouse far away against the last light. Lightning hangs from the cloud and is the record of a search: every fork is a guess at a yes-or-no question, every dead channel broke a rule, and the one bright path that reaches the sea is an answer that keeps them all. '
  + 'Arrow keys look round. Enter goes to the next dead channel and says why it died. N searches a new puzzle, C checks the answer rule by rule, B and S choose the blind or the smart search, and L is for slow. '
  + 'Plus and minus change the number of questions, and comma and full stop the number of rules. Escape brings back the first storm. Buttons and sliders do the same.';

export function ComplexityRoom() {
  return <RoomFrame title="Computational Complexity" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
