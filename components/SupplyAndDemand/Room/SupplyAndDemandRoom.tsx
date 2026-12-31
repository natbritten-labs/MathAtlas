'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'A floating market from above in the early morning. Orange boats sell mangoes and blue boats buy them. '
  + 'In line, the blue boats run down from the highest price a buyer would pay and the orange boats run up from the lowest price a seller would take, so that they form a demand curve and a supply curve. '
  + 'Left and right arrow keys make every buyer willing to pay less or more. Up and down make every seller need more or less. Enter goes from boat to boat and tells its limit, and Escape lets it go. '
  + 'Two sliders do the same as the arrow keys, one button sends the boats to haggle again, and another sets a price cap.';

export function SupplyAndDemandRoom() {
  return <RoomFrame title="Supply and Demand" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
