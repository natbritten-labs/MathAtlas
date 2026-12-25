import type { Edge } from '@/lib/graph-theory/graph';
import { ForceLayout } from '@/lib/graph-theory/layout';
import { makeRandom } from '@/lib/quantum-mechanics/random';

/** Runs a force layout off the main thread. Each 'step' message is answered with the new positions. */
export type ToLayout = { kind: 'start'; n: number; edges: Edge[]; seed: number } | { kind: 'step'; hold: { v: number; x: number; y: number } | null; warm?: number };
export interface FromLayout {
  x: Float32Array;
  y: Float32Array;
  heat: number;
  ms: number;
}

let layout: ForceLayout | null = null;

self.onmessage = ({ data }: MessageEvent<ToLayout>) => {
  if (data.kind === 'start') {
    layout = new ForceLayout(data.n, data.edges, makeRandom(data.seed), undefined, 24);
    return;
  }
  if (!layout) return;
  const reply = advance(layout, data.hold, data.warm);
  self.postMessage(reply, { transfer: [reply.x.buffer, reply.y.buffer] });
};

function advance(l: ForceLayout, hold: { v: number; x: number; y: number } | null, warm = 0): FromLayout {
  const t = performance.now();
  l.heat = Math.max(l.heat, warm);
  l.held.clear();
  if (hold) {
    l.held.add(hold.v);
    l.x[hold.v] = hold.x;
    l.y[hold.v] = hold.y;
  }
  l.step();
  return { x: l.x.slice(), y: l.y.slice(), heat: l.heat, ms: performance.now() - t };
}
