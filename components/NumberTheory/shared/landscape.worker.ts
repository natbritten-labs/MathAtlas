import { LANDSCAPE_LIMIT, oddSieve, paintLandscape, viewReach, type LandscapeView, type Layout, type Quadratic } from '@/lib/number-theory/landscape';

/** Paints the number landscape off the main thread, sieving further as the reader zooms out. */

export interface LandscapeJob { id: number; layout: Layout; view: LandscapeView; w: number; h: number; poly: Quadratic | null }
export interface LandscapePicture { id: number; w: number; h: number; pixels: ArrayBuffer; limit: number }

let bits = oddSieve(100_000);
let limit = 100_000;
let waiting: LandscapeJob | null = null;

function work() {
  const job = waiting;
  waiting = null;
  if (!job) return;
  const reach = Math.min(LANDSCAPE_LIMIT, viewReach(job.layout, job.view, job.w, job.h));
  if (reach > limit) {
    limit = Math.min(LANDSCAPE_LIMIT, Math.ceil(reach * 1.5));
    bits = oddSieve(limit);
  }
  const pixels = new Uint8ClampedArray(4 * job.w * job.h);
  paintLandscape(pixels, job.w, job.h, { layout: job.layout, view: job.view, bits, limit, poly: job.poly });
  (self as unknown as { postMessage: (m: LandscapePicture, t: Transferable[]) => void }).postMessage({ id: job.id, w: job.w, h: job.h, pixels: pixels.buffer, limit }, [pixels.buffer]);
}

self.onmessage = (e: MessageEvent<LandscapeJob>) => {
  // Only the newest view matters: let any that piled up during a drag overwrite each other.
  if (!waiting) setTimeout(work, 0);
  waiting = e.data;
};
