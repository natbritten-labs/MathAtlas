import type { Flow, Line } from '@/lib/geometric-flows/agate';

/** Lets a line flow to its end in a worker of its own, which takes about a tenth of a second */
export const solve = (line: Line) => new Promise<Flow>((done, fail) => {
  const worker = new Worker(new URL('./flow.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }: MessageEvent<Flow>) => { done(data); worker.terminate(); };
  worker.onerror = (e) => { fail(new Error(e.message)); worker.terminate(); };
  worker.postMessage(line);
});
