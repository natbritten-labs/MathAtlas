import { makeGrower, type GrowOrder } from '@/lib/cosmology/web';

const grow = makeGrower();
self.onmessage = (e: MessageEvent<GrowOrder>) => {
  const grown = grow(e.data);
  self.postMessage(grown, { transfer: grown.frames.flatMap((f) => [f.x.buffer, f.density.buffer, f.picture.buffer]) });
};
