import type { Orbit } from '@/lib/fractals/escape';
import { pixelFollower, type Scene } from '@/lib/fractals/scene';

/** Escape times for a few rows of a picture at a time, off the main thread. */

export interface Job {
  id: number;
  scene: Scene;
  orbit: Orbit | null;
  width: number;
  height: number;
}
export type ToWorker = Job | { id: number; row: number; rows: number };
export interface FromWorker {
  id: number;
  row: number;
  rows: number;
  values: Float32Array;
}

/** The latest few jobs, since a lesson can have two pictures sharpening at once. */
const jobs = new Map<number, { job: Job; at: ReturnType<typeof pixelFollower> }>();
const KEPT = 6;
const out = new Float64Array(2);

self.onmessage = (e: MessageEvent<ToWorker>) => {
  const m = e.data;
  if ('scene' in m) {
    jobs.set(m.id, { job: m, at: pixelFollower(m.scene, (2 * m.scene.view.half) / m.width, m.orbit ?? undefined) });
    if (jobs.size > KEPT) jobs.delete(jobs.keys().next().value!);
    return;
  }
  const known = jobs.get(m.id);
  if (!known) return;
  const { job, at } = known;
  const { id, width, height, scene } = job;
  const pixel = (2 * scene.view.half) / width;
  const values = new Float32Array(2 * width * m.rows);
  for (let j = 0; j < m.rows; j++) {
    for (let i = 0; i < width; i++) {
      at((i + 0.5 - width / 2) * pixel, (height / 2 - m.row - j - 0.5) * pixel, out);
      values[2 * (j * width + i)] = out[0];
      values[2 * (j * width + i) + 1] = out[1];
    }
  }
  const reply: FromWorker = { id, row: m.row, rows: m.rows, values };
  self.postMessage(reply, { transfer: [values.buffer] });
};
