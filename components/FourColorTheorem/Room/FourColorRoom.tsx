'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';

const load = () => import('./scene').then((m) => m.createRoom);

const OPENING: [number, string][] = [
  [0.8, 'Clear glass, held in place by strips of lead. The lead lines divide the window into hundreds of pieces, like a map.'],
  [7.5, 'Now each piece is given one of four colors. Pieces that share a border must never match.'],
  [14.5, 'This piece is stuck. It already touches all four colors.'],
  [19.5, 'To free it, two colors trade places along a Kempe chain, which is a connected patch of just those two colors.'],
  [28.5, 'Are four colors enough for every flat map? Yes. Kenneth Appel and Wolfgang Haken proved it in 1976, with a computer.'],
  [37, 'Drag to move the sun. Tap a piece of glass, or its light on the floor, to change its color.'],
];
const REPLIES = ['Drag to move the sun. Tap a piece of glass, or its light on the floor, to change its color.'];

export function FourColorRoom() {
  return (
    <RoomFrame
      title="Four Color Theorem"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A dark stone church with one enormous stained-glass window. Its pieces fill with four colors, and no two neighbors match, while colored light falls through the dusty air on to the floor. Use the arrow keys to move the sun, and press Enter to change the color of a piece."
    />
  );
}
