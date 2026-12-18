'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { adjacencyLists, hasEdgeCost, adjacencyMatrix, randomGraph, type Graph } from '@/lib/data-structures/graphs';
import { INK } from '../shared/palette';

const NAMES = 'ABCDEFGHIJ';
const START: [number, number][] = [
  [0, 1],
  [0, 2],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [3, 6],
];

/** Edit a small graph and see its adjacency matrix and adjacency lists change with it. */
export function EditGraphDemo() {
  const [n, setN] = useState(7);
  const [edges, setEdges] = useState(START);
  const [u, setU] = useState(2);
  const [v, setV] = useState(3);
  const [tapped, setTapped] = useState(0);
  const [seed, setSeed] = useState(1);
  const graph: Graph = useMemo(() => ({ n, edges: edges.filter(([a, b]) => a < n && b < n) }), [n, edges]);
  const adj = useMemo(() => adjacencyLists(graph).map((l) => l.sort((a, b) => a - b)), [graph]);
  const matrix = useMemo(() => adjacencyMatrix(graph), [graph]);
  const look = hasEdgeCost('lists', { adj, n }, u, v);
  const m = graph.edges.length;
  const toggle = (a: number, b: number) => {
    if (a === b) return;
    const [x, y] = a < b ? [a, b] : [b, a];
    setEdges((es) => (es.some(([p, q]) => p === x && q === y) ? es.filter(([p, q]) => !(p === x && q === y)) : [...es, [x, y]]));
    setU(a);
    setV(b);
  };
  const tapVertex = (i: number) => {
    if (tapped % 2 === 0) setU(i);
    else setV(i);
    setTapped((t) => t + 1);
  };
  const changeN = (next: number) => {
    setN(next);
    setU((x) => Math.min(x, next - 1));
    setV((x) => Math.min(x, next - 1));
  };
  return (
    <DemoFrame>
      <div className="grid gap-2 p-2 sm:grid-cols-2" style={{ background: INK.background }}>
        <PixelSvg height={(w) => Math.min(240, w)} label={`A graph with ${n} vertices and ${m} edges`}>
          {(w, h) => {
            const R = Math.min(w, h) / 2 - 22;
            const P = (i: number) => ({ x: w / 2 + R * Math.sin((2 * Math.PI * i) / n), y: h / 2 - R * Math.cos((2 * Math.PI * i) / n) });
            return (
              <g>
                {graph.edges.map(([a, b]) => {
                  const on = (a === u && b === v) || (a === v && b === u);
                  return <line key={`${a}-${b}`} x1={P(a).x} y1={P(a).y} x2={P(b).x} y2={P(b).y} stroke={on ? INK.done : INK.axis} strokeWidth={on ? 3.5 : 1.6} />;
                })}
                {Array.from({ length: n }, (_, i) => (
                  <g key={i} onClick={() => tapVertex(i)} style={{ cursor: 'pointer' }}>
                    <circle cx={P(i).x} cy={P(i).y} r={15} fill={i === u ? INK.current : i === v ? INK.pointer : INK.item} />
                    <text x={P(i).x} y={P(i).y + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK.background}>
                      {NAMES[i]}
                    </text>
                  </g>
                ))}
              </g>
            );
          }}
        </PixelSvg>
        <PixelSvg height={(w) => Math.min(260, w)} label="The adjacency matrix">
          {(w, h) => {
            const c = (Math.min(w, h) - 8) / (n + 1);
            const left = (w - c * (n + 1)) / 2;
            return (
              <g>
                {Array.from({ length: n }, (_, i) => (
                  <g key={i} fontSize={11} fill={INK.dim} textAnchor="middle">
                    <text x={left + (i + 1.5) * c} y={4 + c * 0.68}>
                      {NAMES[i]}
                    </text>
                    <text x={left + c * 0.5} y={4 + (i + 1.68) * c}>
                      {NAMES[i]}
                    </text>
                  </g>
                ))}
                {Array.from(matrix, (bit, k) => {
                  const a = Math.floor(k / n);
                  const b = k % n;
                  const now = a === u && b === v;
                  return (
                    <g key={k} onClick={() => toggle(a, b)} style={{ cursor: a === b ? undefined : 'pointer' }}>
                      <rect x={left + (b + 1) * c + 0.5} y={4 + (a + 1) * c + 0.5} width={c - 1} height={c - 1} rx={2} fill={now ? (bit ? INK.done : INK.wrong) : bit ? INK.item : a === u ? 'rgba(253, 224, 71, 0.18)' : INK.empty} />
                      <text x={left + (b + 1.5) * c} y={4 + (a + 1.68) * c} textAnchor="middle" fontSize={11} fontWeight={600} fill={bit || now ? INK.background : INK.faint} pointerEvents="none">
                        {bit}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          }}
        </PixelSvg>
        <div className="space-y-1 font-mono text-xs sm:col-span-2" aria-label="The adjacency lists">
          {adj.map((list, i) => (
            <div key={i} className="flex items-center gap-1">
              <span className="w-5 text-center font-bold" style={{ color: i === u ? INK.current : INK.dim }}>
                {NAMES[i]}
              </span>
              <span style={{ color: INK.faint }}>→</span>
              {list.map((x, j) => {
                const read = i === u && j < look.reads;
                return (
                  <span key={x} className="rounded px-1.5 py-0.5 font-semibold" style={{ background: read ? (look.has && j === look.reads - 1 ? INK.done : INK.current) : INK.item, color: INK.background }}>
                    {NAMES[x]}
                  </span>
                );
              })}
              {!list.length && <span style={{ color: INK.faint }}>empty</span>}
            </div>
          ))}
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Vertices" value={n} min={3} max={10} onValueChange={changeN} />
        <div className="grid grid-cols-2 gap-3">
          <LabeledSlider label="From (yellow)" value={u} min={0} max={n - 1} displayValue={NAMES[u]} onValueChange={setU} />
          <LabeledSlider label="To (pink)" value={v} min={0} max={n - 1} displayValue={NAMES[v]} onValueChange={setV} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => toggle(u, v)} disabled={u === v}>
            {matrix[u * n + v] ? 'Remove' : 'Add'} edge {NAMES[u]}–{NAMES[v]}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setEdges(randomGraph(n, 0.35, seed).edges);
              setSeed((s) => s + 1);
            }}
          >
            Random edges
          </ActionButton>
          <ActionButton onClick={() => setEdges([])}>Clear</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={m} label="edges" />
          <DemoStat value={n * n} label="matrix cells, mostly zeros when edges are few" />
          <DemoStat value={2 * m} label="list entries, two for each edge" />
        </div>
        <DemoCallout>
          {u === v
            ? 'Choose two different vertices to ask about an edge.'
            : `Is ${NAMES[u]} joined to ${NAMES[v]}? The matrix answers from one cell: ${matrix[u * n + v] ? 'yes' : 'no'}. The lists read ${adj[u].length ? `${look.reads} entr${look.reads === 1 ? 'y' : 'ies'} of ${NAMES[u]}’s list` : `${NAMES[u]}’s empty list`}. To visit all the neighbours of ${NAMES[u]}, the matrix reads ${n} cells and the list only ${adj[u].length}.`}
        </DemoCallout>
        <DemoNote>Tap a matrix cell to add or remove that edge, or tap two vertices to ask about them. The matrix is symmetric because the edges have no direction.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
