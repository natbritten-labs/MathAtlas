'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);

const REPLIES = [INVITE];
const LABEL = 'A clear night over the sea, with an old brass astrolabe in front of the stars: a round plate engraved with fine circles, and above it a turning lacework of curling leaves. '
  + 'Fine threads of light run from the bright stars to their places on it, because the brass is a map of the sky, drawn by straight lines from the south pole of the sky. '
  + 'Left and right arrow keys turn the lacework and the sky with it. Up and down change the latitude. Enter goes to the next star above the horizon and tells its name and height. A button shows the sky as a globe.';

export function GeometryRoom() {
  return <RoomFrame title="Geometry and Trigonometry" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
