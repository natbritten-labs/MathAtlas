'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'A glassblower’s workshop at night. A lumpy piece of glowing glass, a picture of a three-dimensional space, floats over an oak bench, beside a small glass ring. '
  + 'Ricci flow thins its necks. Each is cut and capped when it is thin enough, and the parts become perfect spheres of coloured glass. '
  + 'Left and right arrow keys choose a place along the glass, up swells it there and down presses it in, and then the flow runs. Enter stops and starts it. Buttons choose a piece and pull loops tight, and a slider moves through time.';

export function PoincareRoom() {
  return <RoomFrame title="Poincaré Conjecture" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
