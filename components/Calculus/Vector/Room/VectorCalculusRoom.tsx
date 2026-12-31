'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [OPENING[OPENING.length - 1][1]];
const LABEL = 'A field of ripe barley at dusk, running to the horizon. Every stalk bends the way the wind blows where it stands, and whirls in the wind comb the field into great turning rosettes. '
  + 'A red paper wheel turns in the middle of one, and a loop of light lies among the stalks. Below are two totals that always agree: the wind added up along the loop, and the curl added up over the ground inside. '
  + 'Arrow keys move the loop, plus and minus change its size, and Enter sets down a whirl in the middle of it. The buttons choose between turning and spreading.';

export function VectorCalculusRoom() {
  return <RoomFrame title="Vector Calculus" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
