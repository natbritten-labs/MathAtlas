import { readWeights, type LoadedModel } from '@/lib/language-models/weights';
import { runJob, type Job, type ModelName } from '@/lib/language-models/jobs';

const models = new Map<ModelName, Promise<LoadedModel>>();

function load(name: ModelName): Promise<LoadedModel> {
  let p = models.get(name);
  if (!p) {
    p = fetch(new URL(`/models/${name}.bin`, self.location.origin).href)
      .then((r) => {
        if (!r.ok) throw new Error(`could not load the ${name} model (${r.status})`);
        return r.arrayBuffer();
      })
      .then(readWeights);
    p.catch(() => models.delete(name));
    models.set(name, p);
  }
  return p;
}

/** Typed arrays in a result are moved to the page rather than copied. */
function buffers(x: unknown, out: ArrayBuffer[] = [], depth = 0): ArrayBuffer[] {
  if (depth > 4 || !x || typeof x !== 'object') return out;
  if (ArrayBuffer.isView(x)) {
    if (x.buffer instanceof ArrayBuffer && !out.includes(x.buffer) && x.byteLength === x.buffer.byteLength) out.push(x.buffer);
    return out;
  }
  for (const v of Array.isArray(x) ? x : Object.values(x)) buffers(v, out, depth + 1);
  return out;
}

self.onmessage = async ({ data }: MessageEvent<{ id: number; model: ModelName; job: Job }>) => {
  try {
    const lm = await load(data.model);
    const result = runJob(lm, data.job);
    (self as unknown as Worker).postMessage({ id: data.id, result }, buffers(result));
  } catch (e) {
    (self as unknown as Worker).postMessage({ id: data.id, error: e instanceof Error ? e.message : String(e) });
  }
};
