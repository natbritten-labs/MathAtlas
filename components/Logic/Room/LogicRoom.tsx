'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, STILL } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

// The scene tells the opening itself, in step with the game. This is what a still picture says.
const OPENING: [number, string][] = [[60, STILL]];
const REPLIES = [INVITE];
const LABEL = 'A ruined garden courtyard in the morning sun. From an old stone basin grows a hydra, half plant and half animal: scaled green necks that fork and fork again, and on each a large coral, cream or magenta flower with a small friendly face that looks at you. '
  + 'When a head is cut, it falls in petals, and the neck below grows copies of what is left on it. Still, every fight ends with no hydra left. '
  + 'Arrow keys look round. Enter cuts a head. 1, 2 and 3 set the number of copies, and 0 lets it grow with each cut. N, F and G fight by themselves, cutting the lowest head, the highest, or where it hurts most. '
  + 'U takes a cut back, H grows another hydra, I tells more, and Escape starts again. Buttons do the same.';

export function LogicRoom() {
  return <RoomFrame title="Mathematical Logic" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
