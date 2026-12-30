'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';

const load = () => import('./scene').then((m) => m.createRoom);

const OPENING: [number, string][] = [
  [0.8, 'Every star in this floor is a player. Each one plays a game with the eight around it, and so far everybody cooperates.'],
  [7.6, 'One player now defects. It earns 1.85 from each neighbour who cooperates, while they earn only 1 from each other.'],
  [15, 'Then everybody copies the neighbour who earned most, and they all play again. New defectors turn up gold.'],
  [22.5, 'Defectors earn nothing from one another, so groups of cooperators can win ground back. They turn up turquoise.'],
  [30, 'Drag left or right to change what defecting earns. Tap a star to change that player’s mind.'],
];
const REPLIES = ['Drag left or right to change what defecting earns. Tap a star to change that player’s mind.'];

export function GameTheoryRoom() {
  return (
    <RoomFrame
      title="Game Theory"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A courtyard at night with a floor of glazed star-shaped tiles. Each tile is a player who cooperates or defects with its neighbours and then copies the most successful one, turning over when it changes. A symmetrical carpet of blue, turquoise, red and gold grows from one defector. Use the left and right arrow keys to change what defecting earns, the up and down arrow keys to tilt the view, and press Enter to change a player’s mind."
    />
  );
}
