'use client';

import { RoomFrame } from '@/components/shared/room/RoomFrame';
import type { Chameleon } from '@/lib/pdes/chameleon';
import { INVITE, OPENING } from './words';

/** The skin is made in a worker while the scene’s code loads */
const grow = () => new Promise<Chameleon>((done, fail) => {
  const worker = new Worker(new URL('./grow.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }: MessageEvent<Chameleon>) => { done(data); worker.terminate(); };
  worker.onerror = (e) => { fail(new Error(e.message)); worker.terminate(); };
  worker.postMessage(Math.min(window.innerWidth, window.innerHeight) < 560 ? 0.027 : 0.022);
});
const load = async () => {
  const [{ createRoom }, skin] = await Promise.all([import('./scene'), grow()]);
  return createRoom(skin);
};

const REPLIES = [INVITE];
const LABEL = 'A chameleon on a lichened branch, seen from the side, with its tail wound into a spiral. An equation runs over its skin: from an almost even start, bands and spots come up all over the body by themselves, '
  + 'as rings round the thin tail and as spots and bands on the flank. Its turret eye looks at you. '
  + 'Arrow keys turn the view. Enter touches the flank: it adds a drop, warms a spot or starts a ripple, according to the law that is chosen. '
  + 'Buttons choose between heat, wave and pattern, and between spots, stripes and a labyrinth. A slider sets the size of the pattern, and Begin again starts from plain skin.';

export function PartialDifferentialEquationsRoom() {
  return <RoomFrame title="Partial Differential Equations" opening={OPENING} replies={REPLIES} load={load} label={LABEL} />;
}
