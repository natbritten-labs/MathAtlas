'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { HINT, OPENING_WORDS } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

export function LanguageModelsRoom() {
  return (
    <RoomFrame
      title="How Language Models Work"
      opening={OPENING_WORDS}
      replies={[HINT]}
      load={load}
      label="A letterpress workshop at night. A line of metal type ends in a gap, and a small language model chooses the next piece: the likeliest pieces stand in a wooden case, each as tall as its chance, and threads of light run from the gap to the words the model is looking at. A sheet of paper settles on the finished lines, and the letters bite into it. Use the left and right arrow keys to make its choices more careful or wilder, and press Enter to set the likeliest piece. Two buttons make the model wait for your choice, and start a new story."
    />
  );
}
