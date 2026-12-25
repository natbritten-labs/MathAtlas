'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { indexOfEdge, makeGraph, withEdge, withoutEdge, type Graph } from '@/lib/graph-theory/graph';
import { adjacencyMatrix, eigen } from '@/lib/graph-theory/spectral';
import { laplacian } from '@/lib/graph-theory/trees';
import * as P from '@/lib/graph-theory/presets';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { GraphBoard } from '../shared/GraphBoard';
import { DemoCallout, INK, clamp, cssPoint, letter, useCanvas } from '../shared/kit';

type Kind = 'groups' | 'sides' | 'ring' | 'cube';

function build(kind: Kind): Graph {
  const rand = makeRandom(3);
  const pairs = (n: number, p: (a: number, b: number) => number) => makeGraph(n, Array.from({ length: n * n }, (_, k) => [Math.floor(k / n), k % n]).filter(([a, b]) => a < b && rand() < p(a, b)));
  if (kind === 'groups') return pairs(15, (a, b) => (a % 3 === b % 3 ? 0.95 : 0.04));
  if (kind === 'sides') return pairs(14, (a, b) => ((a + b) % 2 ? 0.75 : 0));
  if (kind === 'ring') return makeGraph(14, Array.from({ length: 14 }, (_, i) => [[(i * 5) % 14, ((i + 1) * 5) % 14], [(i * 5) % 14, ((i + 2) * 5) % 14]]).flat());
  return P.hypercube(4).graph;
}

/** An order of the rows that brings linked vertices together: along the second eigenvector of the Laplacian, pieces apart. */
const sorted = (g: Graph) => {
  const { vectors, values } = eigen(laplacian(g));
  const k = values.findIndex((v) => v > 1e-6);
  return [...Array(g.n).keys()].sort((a, b) => (vectors[Math.max(0, k)][a] - vectors[Math.max(0, k)][b]) || a - b);
};
const bySides = (g: Graph) => {
  // The last eigenvector of the Laplacian changes sign across every edge when there are two sides.
  const v = eigen(laplacian(g)).vectors.at(-1)!;
  return [...Array(g.n).keys()].sort((a, b) => Math.sign(v[a]) - Math.sign(v[b]) || a - b);
};

export function AdjacencyMatrixDemo() {
  const [kind, setKind] = useState<Kind>('groups');
  const [graph, setGraph] = useState(() => build('groups'));
  const [order, setOrder] = useState(() => [...Array(15).keys()]);
  const [power, setPower] = useState(1);
  const [cell, setCell] = useState<[number, number]>([0, 3]);
  const [held, setHeld] = useState(-1);
  const at = useMemo(() => {
    const ring = P.ring(graph.n, 0.88);
    const out = [...ring];
    order.forEach((v, i) => (out[v] = ring[i]));
    return out;
  }, [graph.n, order]);
  const matrix = useMemo(() => {
    const A = adjacencyMatrix(graph);
    let M = A;
    for (let k = 1; k < power; k++) M = M.map((r) => A[0].map((_, j) => r.reduce((s, x, i) => s + x * A[i][j], 0)));
    return M;
  }, [graph, power]);
  const most = Math.max(1, ...matrix.flat());

  const reset = (k: Kind) => {
    const g = build(k);
    setKind(k);
    setGraph(g);
    setOrder([...Array(g.n).keys()]);
    setCell([0, Math.min(3, g.n - 1)]);
  };
  const toggle = (a: number, b: number) => {
    if (a === b) return;
    const k = indexOfEdge(graph, a, b);
    setGraph(k >= 0 ? withoutEdge(graph, k) : withEdge(graph, a, b));
  };

  const size = useRef({ left: 0, top: 0, s: 1 });
  const canvas = useCanvas((ctx, w, h) => {
    const n = graph.n;
    const s = Math.floor(Math.min((w - 40) / n, (h - 40) / n));
    const [left, top] = [Math.round((w - s * n) / 2 + 10), Math.round((h - s * n) / 2 + 10)];
    size.current = { left, top, s };
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    order.forEach((a, i) => {
      ctx.font = `600 ${Math.min(13, Math.max(10, s * 0.6))}px ui-sans-serif, system-ui, sans-serif`;
      ctx.fillStyle = held === i ? INK.pick : INK.dim;
      ctx.fillText(letter(a), left + (i + 0.5) * s, top - 11);
      ctx.fillText(letter(a), left - 11, top + (i + 0.5) * s);
      order.forEach((b, j) => {
        const v = matrix[a][b];
        ctx.globalAlpha = v ? 0.25 + (0.75 * Math.log1p(v)) / Math.log1p(most) : 1;
        ctx.fillStyle = v ? INK.node : 'rgba(148, 163, 184, 0.09)';
        ctx.fillRect(left + j * s + 1, top + i * s + 1, s - 2, s - 2);
        ctx.globalAlpha = 1;
        if (power > 1 && v && s >= (v > 99 ? 19 : 18)) {
          ctx.font = `600 ${v > 99 ? 10 : 11}px ui-sans-serif, system-ui, sans-serif`;
          ctx.fillStyle = '#ffffff';
          ctx.fillText(String(v), left + (j + 0.5) * s, top + (i + 0.5) * s + 0.5);
        }
      });
    });
    const [i, j] = [order.indexOf(cell[0]), order.indexOf(cell[1])];
    ctx.strokeStyle = INK.pick;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(left + j * s, top + i * s, s, s);
  }, [graph, order, matrix, cell, held, power, most]);

  const find = (e: { clientX: number; clientY: number; currentTarget: Element }) => {
    const [x, y] = cssPoint(e);
    const { left, top, s } = size.current;
    return [Math.floor((y - top) / s), Math.floor((x - left) / s)];
  };
  const drag = useSinglePointerDrag<{ i: number }>({
    onStart: (e) => {
      const [i, j] = find(e);
      const n = graph.n;
      if (i >= 0 && j >= 0 && i < n && j < n) {
        const [a, b] = [order[i], order[j]];
        setCell([a, b]);
        if (power === 1) toggle(a, b);
        return null;
      }
      const row = i < 0 && j >= 0 && j < n ? j : j < 0 && i >= 0 && i < n ? i : -1;
      if (row < 0) return null;
      setHeld(row);
      return { i: row };
    },
    onMove: (e, s) => {
      const [i, j] = find(e);
      const to = clamp(Math.abs(i - s.i) > Math.abs(j - s.i) ? i : j, 0, graph.n - 1);
      if (to === s.i) return;
      setOrder((o) => {
        const next = [...o];
        next.splice(to, 0, ...next.splice(s.i, 1));
        return next;
      });
      s.i = to;
      setHeld(to);
    },
    onEnd: () => setHeld(-1),
    onCancel: () => setHeld(-1),
  });
  const walk = matrix[cell[0]]?.[cell[1]] ?? 0;
  const band = Math.max(0, ...graph.edges.map(([a, b]) => Math.abs(order.indexOf(a) - order.indexOf(b))));
  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2">
        <GraphBoard
          graph={graph}
          at={at}
          square
          node={(v) => ({ label: letter(v), fill: cell.includes(v) ? INK.pick : INK.node })}
          edge={(k) => (graph.edges[k].includes(cell[0]) && graph.edges[k].includes(cell[1]) ? { colour: INK.pick, width: 4 } : { width: 1.6 })}
          onVertex={(v) => setCell(([, b]) => [b, v])}
          className="h-[340px] sm:h-[420px]"
          label="The graph, its vertices in the order of the table."
        />
        <canvas
          ref={canvas}
          {...drag}
          tabIndex={0}
          data-keyboard-scope
          role="application"
          aria-label="Table of the graph. Arrow keys choose a cell, Enter fills or empties it, Shift with left or right moves the row."
          onKeyDown={(e) => {
            const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
            const [i, j] = [order.indexOf(cell[0]), order.indexOf(cell[1])];
            if (d && e.shiftKey) {
              const to = clamp(i + d[0] + d[1], 0, graph.n - 1);
              const next = [...order];
              next.splice(to, 0, ...next.splice(i, 1));
              setOrder(next);
            } else if (d) setCell([order[clamp(i + d[0], 0, graph.n - 1)], order[clamp(j + d[1], 0, graph.n - 1)]]);
            else if (e.key === 'Enter' && power === 1) toggle(...cell);
            else return;
            e.preventDefault();
          }}
          className="block h-[360px] w-full cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 sm:h-[420px]"
          style={{ background: INK.background, touchAction: 'pinch-zoom' }}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Graph" value={kind} onValueChange={reset} options={[{ value: 'groups', label: 'Three circles of friends' }, { value: 'sides', label: 'Two sides' }, { value: 'ring', label: 'A thick ring' }, { value: 'cube', label: 'Four-dimensional cube' }]} />
          <ActionButton primary onClick={() => setOrder(kind === 'sides' || kind === 'cube' ? bySides(graph) : sorted(graph))}>Sort the rows</ActionButton>
          <ActionButton onClick={() => setOrder([...Array(graph.n).keys()])}>Back to A, B, C</ActionButton>
        </div>
        <OptionGroup aria-label="Walks" value={power} onValueChange={setPower} options={[1, 2, 3, 4].map((k) => ({ value: k, label: k === 1 ? 'Edges' : `Walks of ${k} steps` }))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={graph.edges.length} label="edges" />
          <DemoStat value={band} label="furthest that an edge lies from the diagonal" />
          <DemoStat value={walk} label={power === 1 ? `edge between ${letter(cell[0])} and ${letter(cell[1])}` : `walks of ${power} steps from ${letter(cell[0])} to ${letter(cell[1])}`} />
        </div>
        <DemoCallout>
          {power > 1
            ? `Multiply the table by itself and it counts walks: ${letter(cell[0])} to ${letter(cell[1])} in ${power} steps can be done in ${walk} ${walk === 1 ? 'way' : 'ways'}, going back and forth included.${power === 2 && cell[0] === cell[1] ? ' On the diagonal, a walk of two steps goes out and comes back, so the number is the degree.' : ''}`
            : 'Both pictures hold the same facts. Tap a square to add or remove an edge. Drag a letter at the edge of the table to move its row and column together, and look for blocks: a good order shows what a poor one hides, and nothing about the graph has changed.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
