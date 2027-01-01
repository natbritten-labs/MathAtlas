'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'Flower fields from the air, reaching to the horizon. They are hexagons in seven colors: red, coral, yellow, white, pink, violet and plum. '
  + 'A golden hoop floats over them. Every place under it is exactly one step from its center. The flowers under the hoop light up, and the color under its center is never among them. '
  + 'Arrow keys move the hoop, and with Shift they turn the view. Enter plants the field under its center in another color. Keys 3 to 7 choose how many colors are planted, and plus and minus change the size of the fields. '
  + 'H, R and S choose the hoop, a rod one step long, or the spindle, which is a frame of eleven such rods. Page Up and Page Down turn the rod or the spindle. Escape puts everything back. Buttons and a slider do the same.';

export function ColoringPlaneRoom() {
  return <RoomFrame title="Coloring the Plane" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
