'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'A mountain valley at dawn, with mist on its floor and the sun just above the far ridges. White gliders leave ribbons of silk in the air. '
  + 'The ribbons of early practice flights sag into the mist. Those of trained gliders wind up out of the shadow into the sunlight, round columns of rising air that golden specks reveal. '
  + 'Arrow keys look around. Enter starts a new column of rising air. The buttons choose how many practice flights the gliders have had.';

export function ReinforcementLearningRoom() {
  return <RoomFrame title="Reinforcement Learning" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
