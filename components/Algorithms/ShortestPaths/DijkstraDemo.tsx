'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { PixelSvg, FONT } from '@/components/CollatzConjecture/shared/chart';
import { dijkstraSteps } from '@/lib/algorithms/core/paths';
import type { Edge } from '@/lib/algorithms/core/graph';
import { INK } from '../shared/palette';
import { StepControls } from '../shared/StepControls';
import { useStepper } from '../shared/useStepper';

const NAMES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const POS: [number, number][] = [
  [0.04, 0.5],
  [0.27, 0.12],
  [0.27, 0.72],
  [0.5, 0.42],
  [0.52, 0.92],
  [0.74, 0.12],
  [0.76, 0.66],
  [0.96, 0.38],
];
const START: Edge[] = [
  { u: 0, v: 1, w: 7 },
  { u: 0, v: 2, w: 3 },
  { u: 1, v: 2, w: 2 },
  { u: 1, v: 3, w: 4 },
  { u: 2, v: 3, w: 7 },
  { u: 2, v: 4, w: 5 },
  { u: 1, v: 5, w: 9 },
  { u: 3, v: 5, w: 3 },
  { u: 3, v: 6, w: 5 },
  { u: 4, v: 6, w: 4 },
  { u: 5, v: 7, w: 6 },
  { u: 6, v: 7, w: 3 },
];
const edgeName = (e: Edge) => `${NAMES[e.u]}–${NAMES[e.v]}`;

/**
 * Dijkstra's algorithm on eight towns joined by roads, one settled town per step. Each town shows
 * its tentative distance; the priority queue is listed under the map. Pick the starting town and
 * change any road's length to see the order and the shortest-path tree change.
 */
export function DijkstraDemo() {
  const [edges, setEdges] = useState<Edge[]>(START);
  const [source, setSource] = useState(0);
  const [picked, setPicked] = useState(1);
  const steps = useMemo(() => dijkstraSteps(NAMES.length, edges, source), [edges, source]);
  const ref = useRef<HTMLDivElement>(null);
  const stepper = useStepper(ref, steps.length, steps, 1.5);
  const k = stepper.step;
  const st = k > 0 ? steps[k - 1] : null;
  const settled = new Set(steps.slice(0, k).map((s) => s.settle));
  const dist = st ? st.dist : NAMES.map((_, i) => (i === source ? 0 : Infinity));
  const parent = st ? st.parent : NAMES.map(() => -1);
  const queue: [number, number][] = st ? st.queue : [[0, source]];
  const inQueue = new Set(queue.map(([, v]) => v));
  const improved = new Set(st ? st.improved : []);
  const treeEdge = (e: Edge) => (parent[e.v] === e.u && settled.has(e.v)) || (parent[e.u] === e.v && settled.has(e.u));

  const setWeight = (w: number) => setEdges((es) => es.map((e, i) => (i === picked ? { ...e, w } : e)));

  let callout: string;
  if (!st) callout = `Every town starts at distance ∞ except ${NAMES[source]}, at 0. Each step settles the town in the queue with the smallest tentative distance, then tries every road out of it. Press Step.`;
  else if (!stepper.finished) {
    const lowered = st.improved.map((i) => {
      const e = edges[i];
      const to = e.u === st.settle ? e.v : e.u;
      return `${NAMES[to]} to ${st.dist[to]}`;
    });
    callout = `Settled ${NAMES[st.settle]} at ${st.dist[st.settle]}. ${lowered.length ? `Its roads lowered ${lowered.join(' and ')}.` : 'None of its roads improved anything.'} No other route to ${NAMES[st.settle]} can be shorter: it would have to leave through a town in the queue, already at least ${st.dist[st.settle]} away, and roads have no negative lengths.`;
  } else {
    const far = dist.reduce((b, d, i) => (d > dist[b] ? i : b), source);
    callout = `All ${steps.length} towns settled, in order ${steps.map((s) => NAMES[s.settle]).join(', ')}. The emerald roads form the shortest-path tree: each town’s parent is the town it was last improved from. The farthest is ${NAMES[far]}, at ${dist[far]}.`;
  }

  return (
    <DemoFrame>
      <div ref={ref} style={{ background: INK.background }}>
        <PixelSvg height={(w) => Math.max(250, Math.min(360, w * 0.5))} label={`Road map with eight towns, Dijkstra's algorithm from ${NAMES[source]}, ${settled.size} settled`}>
          {(w, h) => {
            const X = (i: number) => 26 + POS[i][0] * (w - 52);
            const Y = (i: number) => 26 + POS[i][1] * (h - 52);
            return (
              <g>
                {edges.map((e, i) => {
                  const tree = treeEdge(e);
                  const hot = improved.has(i);
                  const stroke = tree ? INK.done : hot ? INK.moving : INK.axis;
                  const mx = (X(e.u) + X(e.v)) / 2;
                  const my = (Y(e.u) + Y(e.v)) / 2;
                  return (
                    <g key={i} onClick={() => setPicked(i)} style={{ cursor: 'pointer' }}>
                      <line x1={X(e.u)} y1={Y(e.u)} x2={X(e.v)} y2={Y(e.v)} stroke={stroke} strokeWidth={tree || hot ? 3 : 1.5} strokeOpacity={tree || hot ? 1 : 0.6} />
                      <line x1={X(e.u)} y1={Y(e.u)} x2={X(e.v)} y2={Y(e.v)} stroke="transparent" strokeWidth={16} />
                      <circle cx={mx} cy={my} r={10} fill={INK.background} stroke={i === picked ? INK.current : 'none'} strokeWidth={1.5} />
                      <text x={mx} y={my + 4} textAnchor="middle" fontSize={FONT.tick} fill={i === picked ? INK.current : INK.dim}>
                        {e.w}
                      </text>
                    </g>
                  );
                })}
                {NAMES.map((name, i) => {
                  const fill = st && i === st.settle ? INK.current : settled.has(i) ? INK.done : inQueue.has(i) ? INK.frontier : INK.item;
                  return (
                    <g key={name} onClick={() => setSource(i)} style={{ cursor: 'pointer' }}>
                      <circle cx={X(i)} cy={Y(i)} r={17} fill={INK.panelLight} stroke={fill} strokeWidth={i === source ? 3.5 : 2} />
                      <text x={X(i)} y={Y(i) - 1} textAnchor="middle" fontSize={FONT.tick} fill={INK.text}>
                        {name}
                      </text>
                      <text x={X(i)} y={Y(i) + 11} textAnchor="middle" fontSize={10} fill={fill}>
                        {dist[i] === Infinity ? '∞' : dist[i]}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          }}
        </PixelSvg>
        <div className="flex flex-wrap items-center gap-1.5 px-3 pb-3 text-xs" style={{ color: INK.dim }}>
          <span>Queue, cheapest first:</span>
          {queue.length === 0 && <span>empty</span>}
          {queue.map(([d, v]) => (
            <span key={v} className="rounded border px-1.5 py-0.5" style={{ borderColor: INK.frontier, color: INK.text }}>
              {NAMES[v]} {d}
            </span>
          ))}
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Starting town" options={NAMES.map((n, i) => ({ value: i, label: n }))} value={source} onValueChange={setSource} />
        <StepControls stepper={stepper} label="towns" showSpeed={false} />
        <div className="flex flex-wrap gap-1" role="group" aria-label="Pick a road to change">
          {edges.map((e, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setPicked(i)}
              aria-pressed={i === picked}
              className="rounded border px-1.5 py-0.5 text-xs"
              style={{ borderColor: i === picked ? INK.current : 'rgba(148,163,184,0.3)', color: INK.text }}
            >
              {edgeName(e)} {e.w}
            </button>
          ))}
        </div>
        <LabeledSlider label={`Length of road ${edgeName(edges[picked])}`} value={edges[picked].w} min={1} max={15} onValueChange={setWeight} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={settled.size} label="towns settled" />
          <DemoStat value={queue.length} label="in the queue" />
          <DemoStat value={k === 0 ? '–' : st!.dist[st!.settle]} label="distance just settled" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Tap a town to start from it, or a road’s number to pick it. Yellow: the town being settled. Sky blue: in the queue. Orange: roads that just lowered a distance. Each settled
          distance is at least the one before it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
