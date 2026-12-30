'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';

const load = () => import('./scene').then((m) => m.createRoom);

const TASK = 'Tap the silk to sew on new beads, or the dark for a new pattern. Drag to turn it.';
// The scene says the rest itself, when each thing happens
const OPENING: [number, string][] = [
  [0.8, 'A sheet of silk, sewn with beads of two colours. No straight cut can separate them.'],
  [90, TASK],
];
const REPLIES = [TASK];

export function MachineLearningRoom() {
  return (
    <RoomFrame
      title="Machine Learning"
      opening={OPENING}
      replies={REPLIES}
      load={load}
      label="A sheet of silk sewn with gold and blue beads, wound round each other. A small neural network folds it, layer by layer, until a flat pane of glass passes between the two colours, and then unfolds it to show the border it has found. Use the arrow keys to turn the silk, and press Enter to sew on new beads."
    />
  );
}
