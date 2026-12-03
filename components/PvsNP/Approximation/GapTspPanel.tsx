'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { mulberry32 } from '@/lib/complexity/cnf';
import { PETERSEN, findHamiltonianPath, hasEdge, randomGraph, type Graph } from '@/lib/pnp/graphs';
import { gapTspDecides, gapTspDistances, gapTspFloor, heldKarp } from '@/lib/pnp/approximation';
import { INK } from '../shared/canvas';
import { grouped } from './shared';

/**
 * The Sahni–Gonzalez argument, live. Turn a graph into a travelling-salesman
 * instance: edges cost 1, non-edges cost M. A tour of cost n exists exactly
 * when the graph has a Hamiltonian cycle; otherwise every tour costs at least
 * n − 1 + M. An algorithm with any fixed ratio would land on one side of the
 * gap once M is large enough, and so decide an NP-complete problem.
 */

const W = 520;
const H = 300;

function ring(n: number, inner = 0): Array<[number, number]> {
  return Array.from({ length: n }, (_, v) => {
    const outer = v < n - inner;
    const count = outer ? n - inner : inner;
    const index = outer ? v : v - (n - inner);
    const angle = (2 * Math.PI * index) / count - Math.PI / 2;
    const r = outer ? 125 : 58;
    return [W / 2 + 1.5 * r * Math.cos(angle), H / 2 + r * Math.sin(angle)];
  });
}

const randomInstance = (seed: number) => randomGraph(8, 0.36, mulberry32(seed));

export function GapTspPanel() {
  const [graph, setGraph] = useState<Graph>(() => randomInstance(13));
  const [inner, setInner] = useState(0);
  const [seed, setSeed] = useState(13);
  const [selected, setSelected] = useState<number | null>(null);
  const [M, setM] = useState(20);
  const [ratio, setRatio] = useState(2);
  const n = graph.n;
  const layout = useMemo(() => ring(n, inner), [n, inner]);

  const cycle = useMemo(() => findHamiltonianPath(graph, true), [graph]);
  const optimal = useMemo(() => heldKarp(gapTspDistances(graph, M)), [graph, M]);
  const floor = gapTspFloor(n, M);
  const decides = gapTspDecides(n, M, ratio);
  const expensive = optimal.tour.filter((v, i) => !hasEdge(graph, v, optimal.tour[(i + 1) % n])).length;

  const tap = (v: number) => {
    if (selected === null) return setSelected(v);
    if (selected !== v) {
      const [a, b] = [Math.min(selected, v), Math.max(selected, v)];
      const exists = hasEdge(graph, a, b);
      setGraph({ n, edges: exists ? graph.edges.filter(([x, y]) => x !== a || y !== b) : [...graph.edges, [a, b]] });
    }
    setSelected(null);
  };

  // The number line: costs from 0 to a little past the larger of the two landmarks.
  const span = Math.max(floor, ratio * n) * 1.12;
  const lx = (cost: number) => 16 + (cost / span) * (W - 32);

  return (
    <>
      <div className="border-t px-4 pb-1 pt-4">
        <h3 className="text-sm font-semibold text-foreground">Arbitrary distances: why no ratio is possible</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Edges of the graph cost 1; every other pair of cities costs M. Raise M, or claim a ratio, and see whether an
          algorithm with that ratio would be forced to reveal if the graph has a Hamiltonian cycle.
        </p>
      </div>
      <div style={{ background: INK.background }}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="mx-auto block h-auto max-h-[380px] w-full max-w-[640px]"
          role="group"
          aria-label={`A graph on ${n} vertices with ${graph.edges.length} edges. It ${cycle ? 'has' : 'has no'} Hamiltonian cycle; the cheapest tour costs ${optimal.length}. Tap two vertices to add or remove an edge.`}
        >
          {graph.edges.map(([u, v]) => (
            <line key={`${u}-${v}`} x1={layout[u][0]} y1={layout[u][1]} x2={layout[v][0]} y2={layout[v][1]} stroke={INK.muted} strokeWidth={1.4} />
          ))}
          {optimal.tour.map((v, i) => {
            const w = optimal.tour[(i + 1) % n];
            const cheap = hasEdge(graph, v, w);
            const mx = (layout[v][0] + layout[w][0]) / 2;
            const my = (layout[v][1] + layout[w][1]) / 2;
            return (
              <g key={`t${v}-${w}`}>
                <line
                  x1={layout[v][0]}
                  y1={layout[v][1]}
                  x2={layout[w][0]}
                  y2={layout[w][1]}
                  stroke={cheap ? INK.yes : INK.hard}
                  strokeWidth={4}
                  strokeDasharray={cheap ? undefined : '7 6'}
                  strokeLinecap="round"
                />
                {!cheap && (
                  <text x={mx} y={my - 6} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK.hard} stroke={INK.background} strokeWidth={3} paintOrder="stroke">
                    M
                  </text>
                )}
              </g>
            );
          })}
          {layout.map(([x, y], v) => (
            <g
              key={v}
              role="button"
              tabIndex={0}
              aria-label={`Vertex ${v + 1}`}
              aria-pressed={selected === v}
              className="cursor-pointer outline-none"
              onClick={() => tap(v)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  tap(v);
                }
              }}
            >
              <circle cx={x} cy={y} r={21} fill="transparent" />
              {selected === v && <circle cx={x} cy={y} r={18} fill="none" stroke={INK.accent} strokeWidth={3} />}
              <circle cx={x} cy={y} r={11} fill="#1e293b" stroke={INK.text} strokeWidth={1.4} />
              <text x={x} y={y + 4} textAnchor="middle" fontSize={11} fontWeight={600} fill={INK.text} pointerEvents="none">
                {v + 1}
              </text>
            </g>
          ))}
        </svg>
        <svg
          viewBox={`0 0 ${W} 92`}
          className="mx-auto block h-auto w-full max-w-[640px]"
          role="img"
          aria-label={`Tour costs: ${n} if a Hamiltonian cycle exists, at least ${floor} if not. An algorithm with ratio ${ratio} returns at most ${grouped(ratio * n)} when a cycle exists.`}
        >
          <line x1={lx(0)} y1={52} x2={lx(span)} y2={52} stroke={INK.axis} strokeWidth={1} />
          {/* Where a ratio-α algorithm must land if a cycle exists. */}
          <rect x={lx(n)} y={44} width={Math.max(2, lx(ratio * n) - lx(n))} height={16} fill={INK.easySoft} stroke={INK.easy} strokeWidth={1} rx={3} />
          {/* Everything a cycle-free graph allows. */}
          <rect x={lx(floor)} y={44} width={lx(span) - lx(floor)} height={16} fill={INK.hardSoft} rx={3} />
          <line x1={lx(n)} y1={36} x2={lx(n)} y2={68} stroke={INK.yes} strokeWidth={2.5} />
          <line x1={lx(floor)} y1={36} x2={lx(floor)} y2={68} stroke={INK.hard} strokeWidth={2.5} />
          <text x={lx(n)} y={28} fontSize={11} fill={INK.yes} textAnchor="start">
            n = {n}: a cycle exists
          </text>
          <text x={lx(floor)} y={84} fontSize={11} fill={INK.hard} textAnchor={lx(floor) > W * 0.6 ? 'end' : 'start'}>
            n − 1 + M = {floor}: no cycle
          </text>
          <text x={lx(ratio * n)} y={14} fontSize={11} fill={INK.easy} textAnchor={lx(ratio * n) > W * 0.6 ? 'end' : 'start'}>
            ratio × n = {grouped(ratio * n)}
          </text>
          <line x1={lx(ratio * n)} y1={18} x2={lx(ratio * n)} y2={60} stroke={INK.easy} strokeWidth={1.5} strokeDasharray="3 3" />
        </svg>
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="M: the cost of a pair that is not an edge" value={M} min={2} max={200} onValueChange={setM} tone="rose" />
          <LabeledSlider
            label="Ratio the imagined algorithm guarantees"
            value={ratio}
            displayValue={`${ratio} ×`}
            min={1}
            max={20}
            step={0.5}
            onValueChange={setRatio}
            tone="cyan"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            onClick={() => {
              setSeed(seed + 1);
              setInner(0);
              setSelected(null);
              setGraph(randomInstance(seed + 1));
            }}
          >
            New instance
          </ActionButton>
          <ActionButton
            onClick={() => {
              setInner(5);
              setSelected(null);
              setGraph(PETERSEN);
            }}
          >
            Petersen graph (no cycle)
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={cycle ? 'yes' : 'no'} label="Hamiltonian cycle? (exponential search)" tone={cycle ? 'emerald' : 'rose'} />
          <DemoStat value={grouped(optimal.length)} label={`cheapest tour: ${n - expensive} edges at 1, ${expensive} at M`} tone={cycle ? 'emerald' : 'rose'} />
          <DemoStat value={grouped(floor)} label="least possible cost without a cycle: n − 1 + M" tone="rose" />
          <DemoStat value={grouped(ratio * n)} label="most a ratio-bound algorithm may return if a cycle exists" tone="cyan" />
        </div>
        <DemoCallout tone={decides ? 'rose' : 'cyan'}>
          {decides ? (
            <>
              The sky band stops short of the rose one. An algorithm with ratio {ratio} would return a tour costing at
              most {grouped(ratio * n)} when a cycle exists, and cannot return less than {floor} when none does. Reading
              its answer would decide Hamiltonian cycle, an NP-complete problem, in polynomial time. So no such algorithm
              exists unless P = NP.
            </>
          ) : (
            <>
              The bands overlap: with M = {M}, a tour costing up to {grouped(ratio * n)} tells you nothing. But the
              reduction chooses M, not the algorithm. Raise M above {grouped(ratio * n - n + 1)} and ratio {ratio} is
              caught too. Whatever constant is claimed, some M defeats it.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Tap two vertices to add or remove the edge between them. Emerald: legs of the cheapest tour along edges of
          the graph (cost 1). Dashed rose: legs that jump between non-adjacent vertices (cost M). The cheapest tour is
          found by Held–Karp, which is why the graphs stay at 8 or 10 vertices. Distances like these break the triangle
          inequality, which is exactly what the 2 × and 1.5 × algorithms of the first demo rely on.
        </DemoNote>
      </DemoControls>
    </>
  );
}
