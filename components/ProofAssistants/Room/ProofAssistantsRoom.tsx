'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { OPENING, REPLIES } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const LABEL = 'Inside an immense round library at dusk: eight galleries of dark walnut and brass, one above the other, with a round window in the ceiling and an inlaid floor. '
  + 'Each of its 8,791 books is a real file of Mathlib, the mathematical library of the proof assistant Lean. The leathers show the area of mathematics, and no book rests on one from a higher shelf. '
  + 'The view is from near the polished floor, looking up. A shaft of evening light falls from the window. The book of Dirichlet’s theorem on primes stands on the highest shelf, and the 3,560 books it rests on glow in their own colours, down to the floor. '
  + 'Left and right arrow keys turn round the hall, up and down move between the galleries, and above the last one the view tips up to the window. Enter chooses a book. '
  + 'Buttons light what the book rests on or what rests on it, or take it out, and a list offers famous theorems.';

export function ProofAssistantsRoom() {
  return <RoomFrame title="Proof Assistants" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
