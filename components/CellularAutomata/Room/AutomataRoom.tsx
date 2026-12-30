'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';

const load = () => import('./scene').then((m) => m.createRoom);

const OPENING: [number, string][] = [
  [0.8, 'Each lit square is a living cell. It lives on if two or three of its eight neighbours are alive, and dies if not.'],
  [7.5, 'An empty square with exactly three living neighbours comes alive. The gold ones are about to. That is the whole rule.'],
  [13.5, 'Now keep every step, the newest at the bottom. The shape that walks leaves a staircase, and the one that never changes, a tower.'],
  [21.5, 'Here is a new start of 29 cells. The rule is the same, and nothing else is added.'],
  [27.8, 'Drag to look around. Tap the board to drop in something new.'],
];
const REPLIES = ['Drag to look around, or tap the board to drop in something new.'];

export function AutomataRoom() {
  return (
    <RoomFrame
      title="Cellular Automata"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="Conway’s Game of Life on a dark, polished board. The living cells are lit squares, and every earlier step is kept above them as a thin layer of glass, so that the history of the pattern stands on the board like a cathedral of glowing blocks. Use the arrow keys to look around it, and press Enter to drop a new shape on the board."
    />
  );
}
