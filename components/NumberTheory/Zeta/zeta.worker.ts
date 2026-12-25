import { paintZeta, type ZetaView } from '@/lib/number-theory/zeta-picture';

/** Paints the zeta function off the main thread: a coarse picture at once, then finer ones. */

export interface ZetaJob { id: number; w: number; h: number; view: ZetaView }
export interface ZetaPicture { id: number; w: number; h: number; view: ZetaView; grain: number; pixels: ArrayBuffer }

let job: ZetaJob | null = null;
let grain = 0;
let row = 0;
let pixels = new Uint8ClampedArray(0);

/** Paint for about 25 ms, then yield so that a newer view can take over. */
function work() {
  if (!job || grain < 1) return;
  const { id, w, h, view } = job;
  const until = performance.now() + 25;
  while (row < h && performance.now() < until) {
    paintZeta(pixels, w, h, view, grain, row, Math.min(h, row + grain));
    row += grain;
  }
  if (row >= h) {
    const done = pixels.slice();
    (self as unknown as { postMessage: (m: ZetaPicture, t: Transferable[]) => void }).postMessage({ id, w, h, view, grain, pixels: done.buffer }, [done.buffer]);
    row = 0;
    // Far up the strip each value takes thousands of terms, so the finest pass is left out there.
    grain = grain === 3 && Math.abs(view.im) > 1500 ? 0 : Math.floor(grain / 3);
  }
  setTimeout(work, 0);
}

self.onmessage = (e: MessageEvent<ZetaJob>) => {
  const idle = !job || grain < 1;
  job = e.data;
  grain = 9;
  row = 0;
  pixels = new Uint8ClampedArray(4 * job.w * job.h);
  if (idle) setTimeout(work, 0);
};
