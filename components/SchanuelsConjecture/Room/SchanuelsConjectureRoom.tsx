'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { OPENING, REPLIES } from './words';

const load = () => import('./scene').then((m) => m.createRoom);
const LABEL = 'Two skies of stars, one over the other. The golden stars are algebraic numbers, which solve equations made of whole numbers, with dark halos round the simplest. '
  + 'The rose and violet stars are where the exponential carries them. Only one of them lands on a golden star: 0 lands on 1. '
  + 'Arrow keys move over the sky, and plus and minus go closer or further away. Enter taps the picture and tells you about the star there. N finds a near miss, E and P dive to e and to pi. '
  + 'Comma and full stop wind the sky out and in, D chooses the highest power in the equations, and Escape shows the whole sky. Buttons and a slider do the same.';

export function SchanuelsConjectureRoom() {
  return <RoomFrame title="Schanuel’s Conjecture" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
