'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { mulberry32 } from '@/lib/complexity/cnf';
import { isVertexCover, makeGraph, minVertexCover, randomGraph, type Graph } from '@/lib/pnp/graphs';
import { matchingVertexCover } from '@/lib/pnp/approximation';
import { INK } from '../shared/canvas';
import { times } from './shared';

/**
 * Vertex cover by maximal matching. The algorithm scans the edges in order;
 * the slider replays the scan. The matching is at once the algorithm's output
 * (take both ends) and its proof (any cover needs one end of each).
 */

const N = 10;
const W = 520;
const H = 340;

type Layout = Array<[number, number]>;

const CIRCLE: Layout = Array.from({ length: N }, (_, v) => {
  const angle = (2 * Math.PI * v) / N - Math.PI / 2;
  return [W / 2 + 190 * Math.cos(angle), H / 2 + 135 * Math.sin(angle)];
});

/** Two rows of five, for the complete bipartite worst case. */
const ROWS: Layout = Array.from({ length: N }, (_, v) => [70 + 95 * (v % 5), v < 5 ? 70 : 270]);

function bipartite(): Graph {
  const edges: Array<[number, number]> = [];
  // Listed so that the scan pairs vertex i above with vertex i below.
  for (let shift = 0; shift < 5; shift++) for (let i = 0; i < 5; i++) edges.push([i, 5 + ((i + shift) % 5)]);
  return makeGraph(N, edges);
}

const randomInstance = (seed: number) => randomGraph(N, 0.3, mulberry32(seed));

export function VertexCoverPanel() {
  const [graph, setGraph] = useState<Graph>(() => randomInstance(2));
  const [layout, setLayout] = useState<Layout>(CIRCLE);
  const [seed, setSeed] = useState(2);
  const [selected, setSelected] = useState<number | null>(null);
  const [scanned, setScanned] = useState(Number.MAX_SAFE_INTEGER);
  const [showOptimum, setShowOptimum] = useState(true);

  const m = graph.edges.length;
  const upTo = Math.min(scanned, m);
  const partial = useMemo(() => matchingVertexCover({ n: N, edges: graph.edges.slice(0, upTo) }), [graph, upTo]);
  const full = useMemo(() => matchingVertexCover(graph), [graph]);
  const optimum = useMemo(() => minVertexCover(graph), [graph]);
  const inMatching = new Set(partial.matching.map(([u, v]) => `${u}-${v}`));
  const inCover = new Set(partial.cover);
  const inOptimum = new Set(optimum);
  const valid = isVertexCover(graph, full.cover);

  const load = (next: Graph, nextLayout: Layout) => {
    setGraph(next);
    setLayout(nextLayout);
    setSelected(null);
    setScanned(Number.MAX_SAFE_INTEGER);
  };

  const tap = (v: number) => {
    if (selected === null) return setSelected(v);
    if (selected !== v) {
      const [a, b] = [Math.min(selected, v), Math.max(selected, v)];
      const exists = graph.edges.some(([x, y]) => x === a && y === b);
      setGraph({ n: N, edges: exists ? graph.edges.filter(([x, y]) => x !== a || y !== b) : [...graph.edges, [a, b]] });
      setScanned(Number.MAX_SAFE_INTEGER);
    }
    setSelected(null);
  };

  return (
    <>
      <div style={{ background: INK.background }}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="mx-auto block h-auto max-h-[420px] w-full max-w-[640px]"
          role="group"
          aria-label={`A graph with ${N} vertices and ${m} edges. The matching has ${full.matching.length} edges, the cover ${full.cover.length} vertices, and the smallest cover ${optimum.length}. Tap two vertices to add or remove the edge between them.`}
        >
          {graph.edges.map(([u, v], i) => {
            const matched = inMatching.has(`${u}-${v}`);
            const seen = i < upTo;
            return (
              <line
                key={`${u}-${v}`}
                x1={layout[u][0]}
                y1={layout[u][1]}
                x2={layout[v][0]}
                y2={layout[v][1]}
                stroke={matched ? INK.witness : seen ? INK.muted : 'rgba(148, 163, 184, 0.22)'}
                strokeWidth={matched ? 5 : 1.6}
                strokeDasharray={seen ? undefined : '4 5'}
                strokeLinecap="round"
              />
            );
          })}
          {layout.map(([x, y], v) => (
            <g
              key={v}
              role="button"
              tabIndex={0}
              aria-label={`Vertex ${v + 1}${inCover.has(v) ? ', in the cover' : ''}${inOptimum.has(v) ? ', in the smallest cover' : ''}`}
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
              <circle cx={x} cy={y} r={22} fill="transparent" />
              {showOptimum && inOptimum.has(v) && (
                <circle cx={x} cy={y} r={18} fill="none" stroke={INK.hard} strokeWidth={2.5} strokeDasharray="3 4" />
              )}
              {selected === v && <circle cx={x} cy={y} r={21} fill="none" stroke={INK.accent} strokeWidth={3} />}
              <circle cx={x} cy={y} r={12} fill={inCover.has(v) ? INK.easy : '#1e293b'} stroke={INK.muted} strokeWidth={1.2} />
              <text x={x} y={y + 4} textAnchor="middle" fontSize={12} fontWeight={600} fill={inCover.has(v) ? '#0a0a1a' : INK.text} pointerEvents="none">
                {v + 1}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <DemoControls>
        <LabeledSlider
          label="Edges scanned so far"
          value={upTo}
          displayValue={`${upTo} of ${m}`}
          min={0}
          max={Math.max(1, m)}
          onValueChange={setScanned}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setScanned(upTo >= m ? 1 : upTo + 1)}>
            Step
          </ActionButton>
          <ActionButton onClick={() => setScanned(0)}>Reset</ActionButton>
          <ActionButton
            onClick={() => {
              setSeed(seed + 1);
              load(randomInstance(seed + 1), CIRCLE);
            }}
          >
            New instance
          </ActionButton>
          <ActionButton onClick={() => load(bipartite(), ROWS)}>Worst case</ActionButton>
          <ToggleButton pressed={showOptimum} onPressedChange={setShowOptimum} tone="rose">
            Show the smallest cover
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={partial.matching.length} label="matching edges: every cover needs at least this many vertices" tone="amber" />
          <DemoStat value={partial.cover.length} label="vertices the algorithm takes (two per matching edge)" tone="cyan" />
          <DemoStat value={optimum.length} label={`smallest cover, by search over ${(2 ** N).toLocaleString('en-US')} subsets`} tone="rose" />
          <DemoStat value={optimum.length ? times(full.cover.length / optimum.length) : '—'} label="algorithm ÷ optimum (guarantee 2 ×)" tone="cyan" />
        </div>
        <DemoCallout tone={upTo < m ? 'amber' : 'cyan'}>
          {upTo < m ? (
            <>
              The scan takes an edge into the matching whenever neither of its ends is already matched. {m - upTo} edge
              {m - upTo === 1 ? '' : 's'} still to look at (dashed).
            </>
          ) : m === 0 ? (
            <>No edges, so the empty set covers everything. Tap two vertices to join them.</>
          ) : (
            <>
              No two amber edges share a vertex, so a cover needs {full.matching.length} different vertices just for
              them: the optimum is at least {full.matching.length}. The algorithm took {full.cover.length}, which is
              {valid ? ' a cover and' : ''} at most twice that. The true optimum is {optimum.length}
              {full.cover.length === 2 * optimum.length ? ', so here the factor 2 is met exactly.' : '.'}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Tap one vertex and then another to add or remove the edge between them; new edges join the end of the scan
          order. Amber: the maximal matching. Sky: the algorithm’s cover. Dashed rose rings: a smallest cover, found by
          exhaustive search (the graph is fixed at {N} vertices so that this is instant). “Worst case” is the complete
          bipartite graph on 5 + 5 vertices: one side is a cover, but the algorithm takes both.
        </DemoNote>
      </DemoControls>
    </>
  );
}
