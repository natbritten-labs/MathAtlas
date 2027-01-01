'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import { INVITE, OPENING } from './words';

const load = () => import('./scene').then((m) => m.createRoom);
const REPLIES = [INVITE];
const LABEL = 'Two sand dunes side by side at sunrise. The crest of the left one is a smooth curve. The crest of the right one is Weierstrass’s curve, jagged like a range of rock towers. '
  + 'Up close the smooth crest turns into a straight line with a slope, while the rough crest shows new towers at every depth and never turns straight. '
  + 'Enter flies in to a crest, and again goes closer. Plus and minus go closer and back. Left and right arrows turn the view, or slide along the crest when you are close. Up and down arrows raise and lower it. '
  + 'Buttons and sliders choose the dune, how close, the length of the ruler, the height of each wave, how many waves are added, and waves or zigzags.';

export function RealAnalysisRoom() {
  return <RoomFrame title="Real Analysis" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
