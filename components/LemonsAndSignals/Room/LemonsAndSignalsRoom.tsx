'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'A peacock in an old garden in the early morning, with his train open: rank upon rank of eyes in turquoise, bronze and green. '
  + 'Left and right arrow keys move the sun, and the colours of the feathers change with it. Up opens the train and down folds it. '
  + 'Enter goes from eye to eye and tells where each colour comes from. A button shows seven birds, each with a hidden strength and the train that suits him best. '
  + 'There, up and down change what a train costs, and Enter goes from bird to bird. Escape goes back.';

export function LemonsAndSignalsRoom() {
  return <RoomFrame title="Lemons and Signals" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
