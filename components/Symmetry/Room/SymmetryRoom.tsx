'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';

const load = () => import('./scene').then((m) => m.createRoom);

const OPENING: [number, string][] = [
  [0.8, 'One small branch, with a flower, some berries and a bird. It has no symmetry of its own.'],
  [8, 'Reflect it in a line, and there are two. Give them both a half turn, and there are four.'],
  [15, 'Keep following the same rules, and copies of the one branch fill the whole wall.'],
  [22, 'Other rules turn the branch, or slide it, and it makes a different pattern.'],
  [30, 'There are exactly seventeen kinds of repeating pattern, and no more. Fedorov proved it in 1891, and Pólya independently in 1924.'],
  [39, 'Drag to move the branch, and every copy with it. Tap a place to see the rule that holds there.'],
];
const REPLIES = ['Drag to move the branch, and every copy with it. Tap a place to see the rule that holds there.'];

export function SymmetryRoom() {
  return (
    <RoomFrame
      title="Symmetry & Tilings"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A wall of embroidered silk. One branch with a flower, leaves, berries and a small bird is copied over all of it by one of the seventeen kinds of symmetry that a repeating pattern can have. Use the arrow keys to move the branch and every copy with it, press Enter to see one of the rules at work, and use the two buttons below to change the kind of symmetry."
    />
  );
}
