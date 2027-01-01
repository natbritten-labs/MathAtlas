'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'Fireworks over a harbour at night, mirrored in the water. Two shells burst side by side, and every star bursts again, five times. Each last spark is one multiplication. '
  + 'The gold flower multiplies two tables of numbers in the ordinary way, with eight stars at every burst, and the blue one in Strassen’s way, with seven. '
  + 'Arrow keys turn the flowers. Enter chooses the next spark and lists its products. N sends up a new shell. B shows both flowers, O the ordinary one, S Strassen’s, and T three by three blocks. '
  + 'Plus and minus change the number of bursts, P puts the answer together, A counts additions, and Escape goes back to the start. Buttons and a slider do the same.';

export function FastMultiplicationRoom() {
  return <RoomFrame title="Fast Multiplication" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
