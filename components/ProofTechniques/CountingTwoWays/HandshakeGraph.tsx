'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { completeGraph, degrees, randomGraph, restrictEdges, toggleEdge, type Edge } from '@/lib/proofs/doubleCounting';
import { INK } from '../shared/palette';

/**
 * The handshake lemma on a graph the reader draws. Each edge has two ends; counting the ends
 * vertex by vertex gives the sum of the degrees, counting them edge by edge gives twice the
 * number of edges. Odd-degree vertices are ringed in rose: there is always an even number.
 */

const S = 300;
const C = S / 2;
const RAD = 112;

export function HandshakeGraph() {
  const [n, setN] = useState(7);
  const [edges, setEdges] = useState<Edge[]>(() => randomGraph(7, 0.35, 2));
  const [selected, setSelected] = useState<number | null>(null);
  const [seed, setSeed] = useState(3);
  const [last, setLast] = useState<{ a: number; b: number; added: boolean } | null>(null);

  const deg = degrees(n, edges);
  const sum = deg.reduce((a, b) => a + b, 0);
  const odd = deg.map((d, v) => (d % 2 ? v : -1)).filter((v) => v >= 0);
  const pos = (v: number) => {
    const t = -Math.PI / 2 + (2 * Math.PI * v) / n;
    return [C + RAD * Math.cos(t), C + RAD * Math.sin(t)] as const;
  };

  const clickVertex = (v: number) => {
    if (selected === null) setSelected(v);
    else if (selected === v) setSelected(null);
    else {
      const next = toggleEdge(edges, selected, v);
      setLast({ a: selected, b: v, added: next.length > edges.length });
      setEdges(next);
      setSelected(null);
    }
  };
  const replace = (next: Edge[]) => {
    setEdges(next);
    setSelected(null);
    setLast(null);
  };

  return (
    <DemoFrame>
      <div className="flex justify-center p-2" style={{ background: INK.background }}>
        <svg viewBox={`0 0 ${S} ${S}`} width="100%" style={{ maxWidth: 380 }} role="img" aria-label={`A graph with ${n} vertices and ${edges.length} edges.`}>
          {edges.map(([a, b]) => {
            const [x1, y1] = pos(a);
            const [x2, y2] = pos(b);
            const fresh = last && last.added && ((last.a === a && last.b === b) || (last.a === b && last.b === a));
            // The two ends of the edge, each counted once in the degree of its vertex.
            const end = (x: number, y: number, ox: number, oy: number) => [x + (ox - x) * 0.14, y + (oy - y) * 0.14] as const;
            const [ex1, ey1] = end(x1, y1, x2, y2);
            const [ex2, ey2] = end(x2, y2, x1, y1);
            return (
              <g key={`${a}-${b}`}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={fresh ? INK.highlight : INK.step} strokeWidth={fresh ? 2.5 : 1.6} strokeOpacity={0.8} />
                <circle cx={ex1} cy={ey1} r={2.6} fill={INK.second} />
                <circle cx={ex2} cy={ey2} r={2.6} fill={INK.second} />
              </g>
            );
          })}
          {deg.map((d, v) => {
            const [x, y] = pos(v);
            const [lx, ly] = [C + (RAD + 24) * Math.cos(-Math.PI / 2 + (2 * Math.PI * v) / n), C + (RAD + 24) * Math.sin(-Math.PI / 2 + (2 * Math.PI * v) / n)];
            return (
              <g key={v}>
                <circle
                  cx={x}
                  cy={y}
                  r={13}
                  fill={v === selected ? INK.highlight : INK.panel}
                  stroke={d % 2 ? INK.fails : INK.object}
                  strokeWidth={d % 2 ? 3 : 2}
                  onClick={() => clickVertex(v)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      clickVertex(v);
                    }
                  }}
                  tabIndex={0}
                  style={{ cursor: 'pointer' }}
                  role="button"
                  aria-label={`Vertex ${v + 1}, degree ${d}`}
                />
                <text x={x} y={y + 4} textAnchor="middle" fontSize={11} fill={v === selected ? INK.background : INK.text} pointerEvents="none">
                  {d}
                </text>
                <text x={lx} y={ly + 3} textAnchor="middle" fontSize={9} fill={INK.muted} pointerEvents="none">
                  v{v + 1}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <DemoControls>
        <LabeledSlider
          label="Vertices"
          value={n}
          min={2}
          max={12}
          onValueChange={(v) => {
            setN(v);
            replace(restrictEdges(edges, v));
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              replace(randomGraph(n, 0.35, seed));
              setSeed(seed + 1);
            }}
          >
            Random graph
          </ActionButton>
          <ActionButton onClick={() => replace(completeGraph(n))}>Every edge</ActionButton>
          <ActionButton onClick={() => replace([])} disabled={edges.length === 0}>
            No edges
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={sum} label="Ends counted by vertex: sum of degrees" />
          <DemoStat value={`2 × ${edges.length} = ${2 * edges.length}`} label="Ends counted by edge: 2 × edges" />
          <DemoStat value={odd.length} label="Odd-degree vertices (rose rings)" alarming={odd.length % 2 === 1} />
        </div>
        <p className="break-words font-mono text-xs text-muted-foreground">
          {deg.join(' + ')} = {sum} = 2 × {edges.length}
        </p>
        <DemoCallout tone="emerald">
          {selected !== null ? (
            <>Vertex v{selected + 1} is selected. Click another vertex to add the edge between them, or remove it if it is there; click v{selected + 1} again to cancel.</>
          ) : last ? (
            <>
              You {last.added ? 'added' : 'removed'} the edge v{last.a + 1}v{last.b + 1}. That changed two degrees by one each, so the sum of degrees moved by 2 and the number
              of odd vertices moved by −2, 0 or +2. It is {odd.length}: still even, as it always will be.
            </>
          ) : (
            <>
              Each edge has two ends (amber dots). Counting the ends at each vertex gives the sum of the degrees, {sum}; counting two per edge gives 2 × {edges.length}. Same
              set, two counts. Click two vertices to join them and try to make the number of rose (odd) vertices odd.
            </>
          )}
        </DemoCallout>
        <DemoNote>Degrees are shown inside the vertices. Loops and repeated edges are not allowed here; with them the lemma still holds if a loop counts 2 towards its vertex.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
