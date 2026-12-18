'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { PixelSvg, FONT } from '@/components/CollatzConjecture/shared/chart';
import { bellmanFord, dijkstra } from '@/lib/algorithms/core/paths';
import type { Edge } from '@/lib/algorithms/core/graph';
import { INK } from '../shared/palette';
import { StepControls } from '../shared/StepControls';
import { useStepper } from '../shared/useStepper';

const NAMES = ['S', 'A', 'B', 'C', 'D', 'T'];
const POS: [number, number][] = [
  [0.03, 0.5],
  [0.36, 0.1],
  [0.36, 0.9],
  [0.66, 0.1],
  [0.66, 0.9],
  [0.97, 0.5],
];
/** Directed edges. B → A is the one that starts negative; D → B closes a cycle B, A, C, D. */
const BASE: Edge[] = [
  { u: 0, v: 1, w: 4 },
  { u: 0, v: 2, w: 6 },
  { u: 2, v: 1, w: -5 },
  { u: 1, v: 3, w: 3 },
  { u: 2, v: 4, w: 2 },
  { u: 3, v: 4, w: 1 },
  { u: 4, v: 2, w: 4 },
  { u: 3, v: 5, w: 5 },
  { u: 4, v: 5, w: 3 },
];
const PRESETS: { label: string; weights: Partial<Record<number, number>> }[] = [
  { label: 'All positive', weights: { 2: 2, 6: 4 } },
  { label: 'One negative road', weights: { 2: -5, 6: 4 } },
  { label: 'Negative cycle', weights: { 2: -5, 6: -1 } },
];
const fmt = (d: number) => (d === Infinity ? '∞' : String(d).replace('-', '−'));

/**
 * A small directed graph where one edge can be negative. Dijkstra's answer (fixed once a node is
 * settled) is set beside Bellman–Ford's, which relaxes every edge once per round. Wrong Dijkstra
 * distances are rose; a negative cycle makes Bellman–Ford keep improving and is reported.
 */
export function NegativeEdgesDemo() {
  const [edges, setEdges] = useState<Edge[]>(BASE);
  const [picked, setPicked] = useState(2);
  const n = NAMES.length;
  const dj = useMemo(() => dijkstra(n, edges, 0, true), [edges, n]);
  const bf = useMemo(() => bellmanFord(n, edges, 0, true), [edges, n]);
  const ref = useRef<HTMLDivElement>(null);
  const stepper = useStepper(ref, bf.rounds.length, bf, 1);
  const k = stepper.step;
  const shown = bf.rounds.slice(0, Math.max(1, Math.min(k + 1, bf.rounds.length)));
  const done = stepper.finished;
  const truth = bf.negativeCycle ? null : bf.dist;
  const cycleSet = new Set(bf.negativeCycle ?? []);
  const cycleEdge = (e: Edge) => {
    const c = bf.negativeCycle;
    return !!c && done && c.some((x, i) => x === e.u && c[(i + 1) % c.length] === e.v);
  };
  const wrong = truth ? truth.map((d, i) => dj.dist[i] !== d) : NAMES.map(() => false);
  const wrongCount = wrong.filter(Boolean).length;
  const negatives = edges.filter((e) => e.w < 0).length;

  const apply = (weights: Partial<Record<number, number>>) => setEdges(BASE.map((e, i) => (weights[i] !== undefined ? { ...e, w: weights[i]! } : e)));
  const setWeight = (w: number) => setEdges((es) => es.map((e, i) => (i === picked ? { ...e, w } : e)));

  let callout: string;
  if (k === 0)
    callout = negatives
      ? `Dijkstra (left column) has already run. Bellman–Ford makes no assumption about signs: each round it tries every road once, keeping any improvement. Press Step.`
      : 'With every road non-negative, Dijkstra is right. Bellman–Ford gets the same answers more slowly: press Step to watch its rounds.';
  else if (!done) callout = `Round ${k}: after it, every distance is at most the length of the best route using ${k} road${k === 1 ? '' : 's'} or fewer.`;
  else if (bf.negativeCycle)
    callout = `The cycle ${bf.negativeCycle.map((c) => NAMES[c]).join(' → ')} → ${NAMES[bf.negativeCycle[0]]} has total length ${fmt(bf.negativeCycle.reduce((s, c, i) => s + edges.find((e) => e.u === c && e.v === bf.negativeCycle![(i + 1) % bf.negativeCycle!.length])!.w, 0))}. Going round it again always helps, so there is no shortest route. After ${n - 1} rounds Bellman–Ford checks once more, finds a road that still improves, and reports the cycle.`;
  else if (wrongCount)
    callout = `Bellman–Ford finished after ${bf.rounds.length - 1} rounds. Dijkstra got ${NAMES.filter((_, i) => wrong[i]).join(', ')} wrong (rose): it settled a town before finding the cheaper route through the negative road, and it never looks back at a settled town.`;
  else callout = `Both agree. Bellman–Ford needed ${bf.rounds.length - 1} rounds of ${edges.length} relaxations; Dijkstra looked at each road once.`;

  return (
    <DemoFrame>
      <div ref={ref} style={{ background: INK.background }}>
        <PixelSvg height={(w) => Math.max(220, Math.min(300, w * 0.42))} label="Directed graph with a possibly negative edge">
          {(w, h) => {
            const X = (i: number) => 24 + POS[i][0] * (w - 48);
            const Y = (i: number) => 24 + POS[i][1] * (h - 48);
            return (
              <g>
                <defs>
                  {[
                    ['neg-arrow', INK.axis],
                    ['neg-arrow-bad', INK.wrong],
                    ['neg-arrow-pick', INK.current],
                  ].map(([id, fill]) => (
                    <marker key={id} id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                      <path d="M0,0 L10,5 L0,10 z" fill={fill} />
                    </marker>
                  ))}
                </defs>
                {edges.map((e, i) => {
                  const x1 = X(e.u);
                  const y1 = Y(e.u);
                  const x2 = X(e.v);
                  const y2 = Y(e.v);
                  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
                  const nx = -(y2 - y1) / len;
                  const ny = (x2 - x1) / len;
                  // Bend each edge to its left so that B → D and D → B do not overlap.
                  const bend = 16;
                  const cx = (x1 + x2) / 2 + nx * bend;
                  const cy = (y1 + y2) / 2 + ny * bend;
                  const r = 18;
                  const sx = x1 + ((cx - x1) / Math.hypot(cx - x1, cy - y1)) * r;
                  const sy = y1 + ((cy - y1) / Math.hypot(cx - x1, cy - y1)) * r;
                  const ex = x2 + ((cx - x2) / Math.hypot(cx - x2, cy - y2)) * r;
                  const ey = y2 + ((cy - y2) / Math.hypot(cx - x2, cy - y2)) * r;
                  const bad = cycleEdge(e);
                  const pick = i === picked;
                  const stroke = bad ? INK.wrong : pick ? INK.current : e.w < 0 ? INK.moving : INK.axis;
                  const lx = (x1 + x2) / 4 + cx / 2;
                  const ly = (y1 + y2) / 4 + cy / 2;
                  return (
                    <g key={i} onClick={() => setPicked(i)} style={{ cursor: 'pointer' }}>
                      <path d={`M${sx},${sy} Q${cx},${cy} ${ex},${ey}`} fill="none" stroke={stroke} strokeWidth={pick || bad ? 2.5 : 1.6} markerEnd={`url(#${bad ? 'neg-arrow-bad' : pick ? 'neg-arrow-pick' : 'neg-arrow'})`} />
                      <path d={`M${sx},${sy} Q${cx},${cy} ${ex},${ey}`} fill="none" stroke="transparent" strokeWidth={14} />
                      <rect x={lx - 12} y={ly - 9} width={24} height={17} rx={4} fill={INK.background} />
                      <text x={lx} y={ly + 4} textAnchor="middle" fontSize={FONT.tick} fill={e.w < 0 ? INK.moving : pick ? INK.current : INK.dim}>
                        {fmt(e.w)}
                      </text>
                    </g>
                  );
                })}
                {NAMES.map((name, i) => (
                  <g key={name}>
                    <circle cx={X(i)} cy={Y(i)} r={16} fill={INK.panelLight} stroke={cycleSet.has(i) && done ? INK.wrong : INK.item} strokeWidth={2} />
                    <text x={X(i)} y={Y(i) + 4} textAnchor="middle" fontSize={FONT.label} fill={INK.text}>
                      {name}
                    </text>
                  </g>
                ))}
              </g>
            );
          }}
        </PixelSvg>
        <div className="overflow-x-auto px-2 pb-2">
          <table className="mx-auto text-xs tabular-nums" style={{ color: INK.text }}>
            <thead>
              <tr style={{ color: INK.dim }}>
                <th className="px-2 py-1 text-left font-normal">town</th>
                <th className="px-2 py-1 font-normal">Dijkstra</th>
                {shown.map((_, r) => (
                  <th key={r} className="px-2 py-1 font-normal">
                    {r === 0 ? 'start' : `round ${r}`}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {NAMES.map((name, i) => (
                <tr key={name}>
                  <td className="px-2 py-0.5">{name}</td>
                  <td className="px-2 py-0.5 text-center" style={{ color: done && wrong[i] ? INK.wrong : INK.text }}>
                    {fmt(dj.dist[i])}
                  </td>
                  {shown.map((row, r) => {
                    const changed = r > 0 && row[i] !== shown[r - 1][i];
                    return (
                      <td key={r} className="px-2 py-0.5 text-center" style={{ color: changed ? INK.moving : INK.dim }}>
                        {fmt(row[i])}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.label} onClick={() => apply(p.weights)}>
              {p.label}
            </ActionButton>
          ))}
        </div>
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
              {NAMES[e.u]}→{NAMES[e.v]} {fmt(e.w)}
            </button>
          ))}
        </div>
        <LabeledSlider label={`Length of road ${NAMES[edges[picked].u]} → ${NAMES[edges[picked].v]}`} value={edges[picked].w} min={-8} max={10} displayValue={fmt(edges[picked].w)} onValueChange={setWeight} />
        <StepControls stepper={stepper} label="rounds" showSpeed={false} />
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Roads are one-way. Orange numbers in the table changed in that round; orange roads are negative. Tap a road or its button to pick it, then set its length.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
