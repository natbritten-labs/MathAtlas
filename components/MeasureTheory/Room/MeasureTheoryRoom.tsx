'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);
const REPLIES = [INVITE];
const LABEL = 'A still life. Two golden fruits lie side by side on a stone ledge, in the light of one high window. The left one is whole and solid. The right one is just closing from two veils of coloured dust. '
  + 'Both were made from one fruit, by turning and moving its pieces. '
  + 'Arrow keys turn the fruit. Enter tells the turns that lead to a grain of the fruit that is closing, or opens the dust of a whole fruit. Plus and minus make more turns or fewer. '
  + 'Buttons show one, two or four fruits, open the dust or the knife, take a colour away and turn a colour back by its letter. Sliders set the number of turns and the place of the knife.';

export function MeasureTheoryRoom() {
  return <RoomFrame title="Measure Theory" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
