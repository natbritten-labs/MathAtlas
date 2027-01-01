'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { OPENING, REPLIES } from './words';

const load = () => import('./scene').then((m) => m.createRoom);
const LABEL = 'A snow plain at night with a row of paper lanterns on poles, one for each of 0, 1, 2, 3 and on to the horizon. '
  + 'Beyond it, in the dark, hang endless garlands of lanterns. They are numbers larger than every ordinary one, such as c, c + 1 and 2c. '
  + 'Left and right arrows look around, or walk along the chosen chain. Full stop and comma go one number on or back, and Enter goes on too. '
  + 'C goes to c, 2 to 2c, S to c times c, H to half of c, and 0 back to the first lantern. B shows a chain between two others, plus and minus change the number of demands, '
  + 'A asks a statement of both worlds, and W shows the whole view. Buttons and a slider do the same.';

export function ModelTheoryRoom() {
  return <RoomFrame title="Model Theory" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
