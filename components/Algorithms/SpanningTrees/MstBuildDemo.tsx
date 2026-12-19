'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { DisjointSets, kruskal, neighbourGraph, prim, randomPoints, type Point } from '@/lib/algorithms/core/mst';
import { INK } from '../shared/palette';
import { PointBoard } from '../shared/PointBoard';
import { StepControls } from '../shared/StepControls';
import { useStepper } from '../shared/useStepper';

const N = 18;
type Method = 'kruskal' | 'prim';

/**
 * Kruskal's and Prim's algorithms on points the reader drags. The candidate edges join each point
 * to its four nearest neighbours; an edge's weight is its length. Kruskal takes edges shortest
 * first anywhere, skipping any that would close a cycle; Prim grows one tree from point 0.
 */
export function MstBuildDemo() {
  const [points, setPoints] = useState<Point[]>(() => randomPoints(N, 11, 0.12));
  const [seed, setSeed] = useState(12);
  const [method, setMethod] = useState<Method>('kruskal');
  const edges = useMemo(() => neighbourGraph(points, 4), [points]);
  const run = useMemo(() => (method === 'kruskal' ? kruskal(N, edges) : prim(N, edges, 0)), [method, edges]);
  const other = useMemo(() => (method === 'kruskal' ? prim(N, edges, 0) : kruskal(N, edges)), [method, edges]);
  const ref = useRef<HTMLDivElement>(null);
  const stepper = useStepper(ref, run.steps.length, run, 4);
  const k = stepper.step;
  const done = stepper.finished;
  const cur = k > 0 ? run.steps[k - 1] : null;
  const accepted = new Set(run.steps.slice(0, k).filter((s) => s.accepted).map((s) => s.edge));
  const weight = [...accepted].reduce((s, e) => s + edges[e].w, 0);

  // Pieces so far: for Kruskal a forest of components, for Prim one tree.
  const ds = new DisjointSets(N);
  for (const e of accepted) ds.union(edges[e].u, edges[e].v);
  const roots = new Map<number, number>();
  const piece = points.map((_, i) => {
    const r = ds.find(i);
    if (!roots.has(r)) roots.set(r, roots.size);
    return roots.get(r)!;
  });
  const sizes = new Map<number, number>();
  piece.forEach((p) => sizes.set(p, (sizes.get(p) ?? 0) + 1));
  const inPrimTree = (i: number) => i === 0 || [...accepted].some((e) => edges[e].u === i || edges[e].v === i);

  const fill = (i: number) => {
    if (method === 'prim') return inPrimTree(i) ? INK.done : INK.item;
    return (sizes.get(piece[i]) ?? 1) > 1 ? `hsl(${((piece[i] * 137.508 + 40) % 360).toFixed(0)}, 65%, 64%)` : INK.item;
  };
  const pieces = method === 'kruskal' ? roots.size : 1 + [...Array(N).keys()].filter((i) => !inPrimTree(i)).length;

  let callout: string;
  if (!cur)
    callout =
      method === 'kruskal'
        ? 'Kruskal’s algorithm looks at the edges from shortest to longest, anywhere on the map, and keeps each one unless its ends are already connected. Press Step.'
        : 'Prim’s algorithm grows a single tree from the ringed point, each time adding the shortest edge from the tree to a point outside it. Press Step.';
  else if (!done) {
    const e = edges[cur.edge];
    callout = cur.accepted
      ? method === 'kruskal'
        ? `Kept the edge of length ${e.w}: it joins two separate pieces. ${pieces} piece${pieces === 1 ? '' : 's'} left.`
        : `Added the edge of length ${e.w}, the shortest leaving the tree. ${accepted.size + 1} of ${N} points are in the tree.`
      : method === 'kruskal'
        ? `Skipped the edge of length ${e.w} (rose): both ends are already in the same piece, so it would close a cycle.`
        : `Discarded an edge of length ${e.w} from the queue: both ends had joined the tree since it was queued.`;
  } else
    callout = `Finished: ${run.tree.length} edges join all ${N} points, total length ${run.weight}. ${method === 'kruskal' ? 'Prim' : 'Kruskal'} builds a tree of the same total, ${other.weight}${other.weight === run.weight ? '' : ' (a tie between equal edges)'}, in a different order. Drag a point and run it again.`;

  return (
    <DemoFrame>
      <div ref={ref} className="p-2" style={{ background: INK.background }}>
        <PointBoard
          points={points}
          mode="drag"
          onMove={(i, p) => setPoints((ps) => ps.map((q, j) => (j === i ? p : q)))}
          fill={fill}
          ring={(i) => (method === 'prim' && i === 0 ? INK.special : undefined)}
          height={(w) => Math.max(260, Math.min(400, w * 0.62))}
          label={`${N} points, ${method === 'kruskal' ? 'Kruskal' : 'Prim'}'s algorithm, ${accepted.size} tree edges`}
          under={(X, Y) =>
            edges.map((e, i) => {
              const isCur = cur?.edge === i;
              const inTree = accepted.has(i);
              const stroke = isCur ? (cur!.accepted ? INK.current : INK.wrong) : inTree ? INK.done : INK.axis;
              return (
                <line
                  key={i}
                  x1={X(points[e.u])}
                  y1={Y(points[e.u])}
                  x2={X(points[e.v])}
                  y2={Y(points[e.v])}
                  stroke={stroke}
                  strokeOpacity={inTree || isCur ? 1 : 0.3}
                  strokeWidth={inTree || isCur ? 3 : 1}
                  strokeDasharray={isCur && !cur!.accepted ? '5 4' : undefined}
                />
              );
            })
          }
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Algorithm"
          options={[
            { value: 'kruskal', label: 'Kruskal (shortest edge anywhere)' },
            { value: 'prim', label: 'Prim (grow one tree)' },
          ]}
          value={method}
          onValueChange={setMethod}
        />
        <ActionButton
          onClick={() => {
            setPoints(randomPoints(N, seed, 0.12));
            setSeed((s) => s + 1);
          }}
        >
          New points
        </ActionButton>
        <StepControls stepper={stepper} label="edges" />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={k} label="edges examined" />
          <DemoStat value={`${accepted.size} / ${N - 1}`} label="tree edges" />
          <DemoStat value={weight} label="total length" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Grey lines are the candidate edges (each point to its four nearest); lengths are in hundredths of the box width. Drag points to move them, or focus the map: arrow keys
          nudge the dashed-ringed point, Space picks the next. For Kruskal, points in the same piece share a colour.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
