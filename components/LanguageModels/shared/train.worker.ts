import { LiveRun, type LiveSpec } from '@/lib/language-models/live';
import { readWeights } from '@/lib/language-models/weights';

type TrainMessage =
  | { type: 'start'; spec: LiveSpec; from?: string }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'rate'; value: number }
  | { type: 'sample'; prompt: number[]; steps: number; seed: number; tag: string; temperature?: number };

let run: LiveRun | null = null;
let running = false;
let generation = 0;
const post = (m: unknown) => (self as unknown as Worker).postMessage(m);

/** Weights for a starting point named by URL, read the same way as the bundled models. */
async function startingWeights(from?: string): Promise<Float32Array | undefined> {
  if (!from) return undefined;
  const r = await fetch(new URL(from, self.location.origin).href);
  if (!r.ok) throw new Error(`could not load the starting model (${r.status})`);
  return readWeights(await r.arrayBuffer()).model.data as Float32Array;
}

function loop(g: number) {
  if (!run || !running || g !== generation) return;
  const report = run.slice(120);
  post({ type: 'report', report });
  if (report.done) running = false;
  else setTimeout(() => loop(g), 0);
}

self.onmessage = async ({ data }: MessageEvent<TrainMessage>) => {
  try {
    if (data.type === 'start') {
      const g = ++generation;
      running = false;
      const weights = await startingWeights(data.from);
      if (g !== generation) return;
      run = new LiveRun({ ...data.spec, weights: weights ?? data.spec.weights });
      running = true;
      post({ type: 'started', valid: run.validLoss() });
      loop(g);
    } else if (data.type === 'pause') running = false;
    else if (data.type === 'resume') {
      if (run && !running) {
        running = true;
        loop(generation);
      }
    } else if (data.type === 'rate') run?.setLearningRate(data.value);
    else if (data.type === 'sample' && run) post({ type: 'sample', tag: data.tag, ids: run.sample(data.prompt, data.steps, data.seed, data.temperature) });
  } catch (e) {
    post({ type: 'error', error: e instanceof Error ? e.message : String(e) });
  }
};
