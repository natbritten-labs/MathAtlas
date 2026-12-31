'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'An oval billiard table with dark green cloth and a walnut and brass rail, in a dark old room under one low lamp. A ball leaves a thin thread of golden light on the cloth wherever it rolls. '
  + 'After hundreds of strokes the threads leave an empty ellipse in the middle, edged with bright light. '
  + 'Left and right arrow keys turn the aim, up and down move the ball along the table, and Enter shoots. The buttons choose the table: ellipse, circle or stadium.';

export function BilliardsRoom() {
  return <RoomFrame title="Mathematical Billiards" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
