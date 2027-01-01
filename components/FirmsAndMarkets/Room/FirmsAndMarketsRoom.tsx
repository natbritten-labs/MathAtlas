'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'A spa terrace above a wooded valley in morning light. Stone springs stand in a curve in one great basin, and each jet is as tall as the amount of water its owner sells. '
  + 'Golden balls on the water round a spring show its profit, one for every ten dollars a day. The basin rises with the total, and a gilded gauge in it shows the price, which sinks as the water rises. When enough is sold, water runs over the brim and down a stair. '
  + 'Left and right arrow keys close or open a spring. Up and down change how much your own spring sells, and the others answer. Enter goes from spring to spring and to the gauge and tells about each. Escape lets go of your spring. '
  + 'Sliders set the number of springs and the cost of pumping. Two buttons let the owners settle, or make them act as one.';

export function FirmsAndMarketsRoom() {
  return <RoomFrame title="Firms and Markets" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
