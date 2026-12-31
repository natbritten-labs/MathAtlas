'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { HINT, OPENING_WORDS } from './words';

const load = () => import('./scene').then((m) => m.createRoom);
const REPLIES = [HINT];

export function PanicsRoom() {
  return (
    <RoomFrame
      title="Bubbles and Panics"
      opening={OPENING_WORDS}
      replies={REPLIES}
      load={load}
      label="A hundred and twenty thin glass globes hang in a dark hall over a polished black floor. Each is a bank, with a lamp burning on oil that stands for its capital, and glass threads between them are loans. Press Enter to break a globe and see which others break. Use the left and right arrow keys to change how many loans each bank makes. The buttons set how thick the cushions of capital are."
    />
  );
}
