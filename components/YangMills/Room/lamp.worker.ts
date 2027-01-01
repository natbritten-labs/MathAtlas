import { makeGaugeLattice, type GaugeLattice } from '@/lib/qft/lattice-gauge';
import { scrambleFrames, workLamp, type LampSpec, type LampStage } from '@/lib/yang-mills/lamp';

export type Ask = { kind: 'make'; spec: LampSpec } | { kind: 'warm'; spec: LampSpec } | { kind: 'scramble'; spec: LampSpec; stage: number; seed: number };
export type Answer =
  | { kind: 'progress'; done: number }
  | { kind: 'made'; stages: LampStage[] }
  | { kind: 'scrambled'; most: number; links: number };

const post = (message: Answer) => self.postMessage(message);
/** The links of the last lamp at every stage, in single precision to save room */
let kept: { of: string; lat: GaugeLattice; links: Float32Array[] } | null = null;

function make(spec: LampSpec): LampStage[] {
  const stages: LampStage[] = [];
  const links: Float32Array[] = [];
  let told = 0;
  for (const { done, reached } of workLamp(spec)) {
    if (reached) { stages.push(reached.stage); links.push(Float32Array.from(reached.links)); }
    if (done - told > 0.01) { told = done; post({ kind: 'progress', done }); }
  }
  kept = { of: JSON.stringify(spec), lat: makeGaugeLattice(spec.dims), links };
  return stages;
}

self.onmessage = ({ data }: MessageEvent<Ask>) => {
  if (data.kind === 'make') { post({ kind: 'made', stages: make(data.spec) }); return; }
  if (kept?.of !== JSON.stringify(data.spec)) make(data.spec);
  if (data.kind === 'warm') return;
  const links = Float64Array.from(kept!.links[data.stage]);
  for (let i = 0; i < links.length; i += 4) {
    const size = Math.hypot(links[i], links[i + 1], links[i + 2], links[i + 3]);
    for (let k = 0; k < 4; k++) links[i + k] /= size;
  }
  post({ kind: 'scrambled', most: scrambleFrames(kept!.lat, links, data.seed), links: links.length / 4 });
};
