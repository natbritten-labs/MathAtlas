'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { PixelSvg, FONT } from '@/components/CollatzConjecture/shared/chart';
import { findCycle, topologicalSort } from '@/lib/algorithms/core/graph';
import { INK } from '../shared/palette';
import { StepControls } from '../shared/StepControls';
import { useStepper } from '../shared/useStepper';

const TASKS = ['Survey', 'Foundation', 'Drains', 'Frame', 'Roof', 'Wiring', 'Plumbing', 'Windows', 'Plaster', 'Paint'];
/** Positions on a 0..1 square, roughly in layers. */
const POS: [number, number][] = [
  [0, 0.5],
  [0.2, 0.22],
  [0.2, 0.82],
  [0.4, 0.22],
  [0.6, 0.02],
  [0.6, 0.45],
  [0.6, 0.85],
  [0.8, 0.02],
  [0.8, 0.6],
  [1, 0.6],
];
const START_EDGES: [number, number][] = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 6],
  [3, 4],
  [3, 5],
  [3, 6],
  [4, 7],
  [5, 8],
  [6, 8],
  [7, 8],
  [8, 9],
];

/**
 * A dependency graph for building a house; an arrow means “must come before”. Kahn's algorithm
 * repeatedly takes a task that waits on no unfinished task. Tap one task, then another, to add or
 * remove an arrow; a cycle makes an order impossible, and the algorithm finds it stuck.
 */
export function TopoSortDemo() {
  const [edges, setEdges] = useState<[number, number][]>(START_EDGES);
  const [first, setFirst] = useState<number | null>(null);
  const n = TASKS.length;
  const result = useMemo(() => topologicalSort(n, edges.map(([u, v]) => ({ u, v }))), [edges, n]);
  const cycle = useMemo(() => findCycle(n, edges.map(([u, v]) => ({ u, v }))), [edges, n]);
  const ref = useRef<HTMLDivElement>(null);
  const stepper = useStepper(ref, result.steps.length, result, 2);
  const k = stepper.step;
  const taken = new Map(result.order.slice(0, k).map((v, i) => [v, i + 1]));
  const indegree = k > 0 ? result.steps[k - 1].indegree : (() => {
    const d = new Array<number>(n).fill(0);
    for (const [, v] of edges) d[v]++;
    return d;
  })();
  const ready = new Set(k > 0 ? result.steps[k - 1].ready : Array.from({ length: n }, (_, i) => i).filter((i) => indegree[i] === 0));
  const inCycle = new Set(cycle ?? []);
  const cycleEdge = (u: number, v: number) => cycle !== null && cycle.some((c, i) => c === u && cycle[(i + 1) % cycle.length] === v);

  const tap = (i: number) => {
    if (first === null) setFirst(i);
    else if (first === i) setFirst(null);
    else {
      const [u, v] = [first, i];
      setEdges((es) => (es.some(([a, b]) => a === u && b === v) ? es.filter(([a, b]) => !(a === u && b === v)) : [...es, [u, v]]));
      setFirst(null);
    }
  };
  const done = stepper.finished;
  let callout: string;
  if (first !== null) callout = `${TASKS[first]} must come before… tap another task to add that arrow (or remove it if it exists).`;
  else if (k === 0)
    callout = cycle
      ? `There is a cycle: ${cycle.map((c) => TASKS[c]).join(' → ')} → ${TASKS[cycle[0]]}. Each must come before the next, so no order works. Step to watch Kahn’s algorithm get stuck.`
      : `Tasks with no arrows coming in (sky blue) can start now. Press Step: Kahn’s algorithm takes one, deletes its arrows, and any task whose earlier tasks are all done becomes ready.`;
  else if (!done) callout = `Took ${TASKS[result.order[k - 1]]}. Ready now: ${[...ready].map((r) => TASKS[r]).join(', ') || 'nothing'}.`;
  else if (result.stuck.length)
    callout = `Stuck after ${result.order.length} tasks: ${result.stuck.map((s) => TASKS[s]).join(', ')} each still wait on something, because of the cycle in rose. A graph has a topological order exactly when it has no directed cycle.`;
  else callout = `A valid order: ${result.order.map((o) => TASKS[o]).join(', ')}. Every arrow points forwards in it. Each task and each arrow was handled once, so the work is linear in the size of the graph.`;

  return (
    <DemoFrame>
      <div ref={ref} style={{ background: INK.background }}>
        <PixelSvg height={(w) => Math.max(300, Math.min(380, w * 0.55))} label="Dependency graph of building tasks">
          {(w, h) => {
            const X = (i: number) => 36 + POS[i][0] * (w - 72);
            const Y = (i: number) => 24 + POS[i][1] * (h - 60);
            const r = w < 500 ? 15 : 20;
            return (
              <g>
                <defs>
                  <marker id="topo-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                    <path d="M0,0 L10,5 L0,10 z" fill={INK.axis} />
                  </marker>
                  <marker id="topo-arrow-bad" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                    <path d="M0,0 L10,5 L0,10 z" fill={INK.wrong} />
                  </marker>
                </defs>
                {edges.map(([u, v], e) => {
                  const x1 = X(u);
                  const y1 = Y(u);
                  const x2 = X(v);
                  const y2 = Y(v);
                  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
                                    const bad = cycleEdge(u, v);
                  const gone = taken.has(u);
                  return (
                    <line
                      key={e}
                      x1={x1 + ((x2 - x1) / len) * (r + 2)}
                      y1={y1 + ((y2 - y1) / len) * (r + 2)}
                      x2={x2 - ((x2 - x1) / len) * (r + 2)}
                      y2={y2 - ((y2 - y1) / len) * (r + 2)}
                      stroke={bad ? INK.wrong : INK.axis}
                      strokeOpacity={gone ? 0.15 : 0.9}
                      strokeWidth={1.6}
                      markerEnd={`url(#${bad ? 'topo-arrow-bad' : 'topo-arrow'})`}
                    />
                  );
                })}
                {TASKS.map((t, i) => {
                  const fill = taken.has(i) ? INK.done : ready.has(i) ? INK.frontier : inCycle.has(i) ? INK.wrong : INK.item;
                  return (
                    <g key={t} onClick={() => tap(i)} style={{ cursor: 'pointer' }}>
                      <circle cx={X(i)} cy={Y(i)} r={r} fill={INK.panelLight} stroke={first === i ? INK.current : fill} strokeWidth={first === i ? 3 : 2} />
                      <text x={X(i)} y={Y(i) + 4} textAnchor="middle" fontSize={FONT.tick} fill={INK.text}>
                        {taken.has(i) ? taken.get(i) : indegree[i]}
                      </text>
                      <text x={X(i)} y={Y(i) + r + 13} textAnchor="middle" fontSize={FONT.tick} fill={fill}>
                        {t}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          }}
        </PixelSvg>
        <div className="flex flex-wrap justify-center gap-1 px-2 pb-2">
          {TASKS.map((t, i) => (
            <button
              key={t}
              type="button"
              onClick={() => tap(i)}
              className="rounded border px-1.5 py-0.5 text-[11px]"
              style={{ borderColor: first === i ? INK.current : 'rgba(148,163,184,0.3)', color: INK.text }}
              aria-label={`Select ${t}`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setEdges((es) => (es.some(([a, b]) => a === 9 && b === 3) ? es : [...es, [9, 3]]))}>Add a cycle (Paint before Frame)</ActionButton>
          <ActionButton onClick={() => setEdges(START_EDGES)}>Reset arrows</ActionButton>
        </div>
        <StepControls stepper={stepper} label="tasks" showSpeed={false} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={edges.length} label="arrows" />
          <DemoStat value={ready.size} label="ready now" />
          <DemoStat value={cycle ? 'yes' : 'no'} label="directed cycle?" alarming={!!cycle} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Numbers in the circles: arrows still coming in from unfinished tasks (the in-degree), or the position in the order once taken. Ties among ready tasks go to the earliest in the list.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
