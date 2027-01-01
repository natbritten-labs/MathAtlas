'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import type { RoomOptions } from '@/components/shared/room/stage';
import { LABEL, OPENING, REPLIES } from './words';

const load = () => Promise.all([import('./scene'), import('@/lib/yang-mills/lamp-sample')]).then(([scene, { LAMP_SAMPLE }]) => (container: HTMLElement, options: RoomOptions) => scene.createRoom(container, options, LAMP_SAMPLE));

export function YangMillsRoom() {
  return <RoomFrame title="Yang–Mills and the Mass Gap" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
