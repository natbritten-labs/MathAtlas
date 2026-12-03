'use client';

import React from 'react';
import type { Diagram } from '@/lib/qft/zero-dimensional';
import { INK } from '../shared/canvas';

/**
 * Draws one Feynman diagram of the zero-dimensional φ⁴ theory from its edge
 * list: four-legged vertices in rose, propagators as lines (several between
 * the same two vertices bow apart, a line from a vertex to itself is a
 * loop), external legs ending in open circles.
 */

const WIDTH = 120;
const HEIGHT = 96;
const CX = 60;
const CY = 44;
const RAD = Math.PI / 180;

const SLOTS: Record<number, [number, number][]> = {
  1: [[CX, CY]],
  2: [
    [38, CY],
    [82, CY],
  ],
  3: [-90, 30, 150].map((a) => [CX + 24 * Math.cos(a * RAD), CY + 4 + 24 * Math.sin(a * RAD)] as [number, number]),
  4: [-135, -45, 45, 135].map((a) => [CX + 26 * Math.cos(a * RAD), CY + 26 * Math.sin(a * RAD)] as [number, number]),
};

const SQUARE_ORDERS = [
  [0, 1, 2, 3],
  [0, 1, 3, 2],
  [0, 2, 1, 3],
];

/** Put four vertices round a square so that as few lines as possible run along its diagonals. */
function placeVertices(V: number, edges: [number, number][]): [number, number][] {
  if (V === 0) return [];
  if (V < 4) return SLOTS[V];
  let best = SQUARE_ORDERS[0];
  let bestCost = Infinity;
  for (const order of SQUARE_ORDERS) {
    const slot = new Array<number>(4);
    order.forEach((vertex, s) => (slot[vertex] = s));
    let cost = 0;
    for (const [a, b] of edges) if (a < V && b < V && Math.abs(slot[a] - slot[b]) === 2) cost++;
    if (cost < bestCost) {
      bestCost = cost;
      best = order;
    }
  }
  const out = new Array<[number, number]>(4);
  best.forEach((vertex, s) => (out[vertex] = SLOTS[4][s]));
  return out;
}

export function DiagramDrawing({ diagram, className }: { diagram: Diagram; className?: string }) {
  const V = diagram.vertices;
  const positions = placeVertices(V, diagram.edges);
  const shapes: React.ReactNode[] = [];
  const stroke = { stroke: INK.text, strokeWidth: 1.6, fill: 'none', strokeLinecap: 'round' as const };
  let key = 0;

  // Lines between different vertices, bowed apart when there are several.
  const between = new Map<string, number>();
  const loops = new Array<number>(V).fill(0);
  const stubs = new Array<number>(V).fill(0);
  let free = 0;
  for (const [a, b] of diagram.edges) {
    if (a >= V && b >= V) free++;
    else if (b >= V) stubs[a]++;
    else if (a === b) loops[a]++;
    else between.set(`${a}-${b}`, (between.get(`${a}-${b}`) ?? 0) + 1);
  }
  for (const [pair, count] of between) {
    const [a, b] = pair.split('-').map(Number);
    const [x1, y1] = positions[a];
    const [x2, y2] = positions[b];
    const length = Math.hypot(x2 - x1, y2 - y1);
    const nx = -(y2 - y1) / length;
    const ny = (x2 - x1) / length;
    for (let i = 0; i < count; i++) {
      const bow = (i - (count - 1) / 2) * 22;
      shapes.push(
        <path
          key={key++}
          d={`M ${x1} ${y1} Q ${(x1 + x2) / 2 + nx * bow} ${(y1 + y2) / 2 + ny * bow} ${x2} ${y2}`}
          {...stroke}
        />,
      );
    }
  }

  // Loops and external legs fan out from each vertex, away from the others.
  for (let v = 0; v < V; v++) {
    const [x, y] = positions[v];
    const k = loops[v] + stubs[v];
    if (k === 0) continue;
    const before = Math.floor(stubs[v] / 2);
    const kinds = [
      ...new Array<string>(before).fill('leg'),
      ...new Array<string>(loops[v]).fill('loop'),
      ...new Array<string>(stubs[v] - before).fill('leg'),
    ];
    let angles: number[];
    if (V === 1) {
      const start = k === 2 ? 0 : k === 4 ? 45 : -90;
      angles = kinds.map((_, i) => start + (360 * i) / k);
    } else {
      const outward = Math.atan2(y - (V === 3 ? CY + 4 : CY), x - CX) / RAD;
      const spread = k === 1 ? 0 : Math.min(70, 150 / (k - 1));
      angles = kinds.map((_, i) => outward + (i - (k - 1) / 2) * spread);
    }
    kinds.forEach((kind, i) => {
      const dx = Math.cos(angles[i] * RAD);
      const dy = Math.sin(angles[i] * RAD);
      if (kind === 'loop') {
        shapes.push(<circle key={key++} cx={x + 8 * dx} cy={y + 8 * dy} r={8} {...stroke} />);
      } else {
        shapes.push(<line key={key++} x1={x} y1={y} x2={x + 17 * dx} y2={y + 17 * dy} {...stroke} />);
        shapes.push(
          <circle key={key++} cx={x + 19 * dx} cy={y + 19 * dy} r={2.2} stroke={INK.text} strokeWidth={1.2} fill={INK.background} />,
        );
      }
    });
  }

  // Lines joining two external points directly: free propagators.
  for (let i = 0; i < free; i++) {
    const y = V === 0 ? CY + (free === 1 ? 0 : i === 0 ? -12 : 12) : 90;
    const x1 = free === 1 || V === 0 ? 42 : i === 0 ? 20 : 68;
    const x2 = x1 + (free === 1 || V === 0 ? 36 : 32);
    shapes.push(<line key={key++} x1={x1 + 2} y1={y} x2={x2 - 2} y2={y} {...stroke} />);
    for (const x of [x1, x2]) {
      shapes.push(<circle key={key++} cx={x} cy={y} r={2.2} stroke={INK.text} strokeWidth={1.2} fill={INK.background} />);
    }
  }

  positions.forEach(([x, y], v) => shapes.push(<circle key={`v${v}`} cx={x} cy={y} r={3.6} fill={INK.vertex} />));

  if (V === 0 && diagram.externals === 0) {
    shapes.push(
      <text key="one" x={CX} y={CY + 8} textAnchor="middle" fontSize={22} fill={INK.text} fontFamily="ui-serif, Georgia, serif">
        1
      </text>,
    );
  }

  const pieces = [
    `${V} ${V === 1 ? 'vertex' : 'vertices'}`,
    `${diagram.edges.length} ${diagram.edges.length === 1 ? 'line' : 'lines'}`,
    diagram.connected ? 'connected' : 'in more than one piece',
    `symmetry factor ${diagram.symmetryFactor}`,
  ];
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className={className} role="img" aria-label={`Feynman diagram: ${pieces.join(', ')}`}>
      {shapes}
    </svg>
  );
}
