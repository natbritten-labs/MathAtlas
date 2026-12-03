'use client';

import React from 'react';
import type { Graph } from '@/lib/pnp/graphs';
import { INK } from '../shared/canvas';

/** Helpers shared by the reduction demos. */

export const MONO_FAMILY = 'ui-monospace, SFMono-Regular, Menlo, monospace';

/** A whole number with thousands separators. */
export function count(n: number | bigint): string {
  return n.toLocaleString('en-GB');
}

export interface Point {
  x: number;
  y: number;
}

/** n points evenly round a circle, starting at the top. */
function ring(n: number, cx: number, cy: number, radius: number): Point[] {
  return Array.from({ length: n }, (_, i) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
    return { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) };
  });
}

export interface VertexStyle {
  fill?: string;
  stroke?: string;
  /** Faded: deleted from the graph, or not part of the answer. */
  faded?: boolean;
  ring?: boolean;
}

export interface EdgeStyle {
  stroke?: string;
  width?: number;
  faded?: boolean;
}

/**
 * A small graph drawn with its vertices round a circle. The caller decides
 * what each vertex and edge looks like; everything else is shared.
 */
export function RingGraph({
  graph,
  size = 220,
  vertexStyle,
  edgeStyle,
  ariaLabel,
  className,
}: {
  graph: Graph;
  size?: number;
  vertexStyle: (v: number) => VertexStyle;
  edgeStyle: (u: number, v: number, index: number) => EdgeStyle;
  ariaLabel: string;
  className?: string;
}) {
  const points = ring(graph.n, size / 2, size / 2, size / 2 - 22);
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className={className ?? 'block w-full'} style={{ maxWidth: size * 1.5 }} role="img" aria-label={ariaLabel}>
      {graph.edges.map(([u, v], i) => {
        const style = edgeStyle(u, v, i);
        return (
          <line
            key={i}
            x1={points[u].x}
            y1={points[u].y}
            x2={points[v].x}
            y2={points[v].y}
            stroke={style.stroke ?? INK.muted}
            strokeWidth={style.width ?? 1.6}
            strokeOpacity={style.faded ? 0.18 : 1}
            strokeLinecap="round"
          />
        );
      })}
      {points.map((p, v) => {
        const style = vertexStyle(v);
        return (
          <g key={v} opacity={style.faded ? 0.28 : 1}>
            {style.ring && <circle cx={p.x} cy={p.y} r={16} fill="none" stroke={INK.accent} strokeWidth={2} />}
            <circle cx={p.x} cy={p.y} r={11} fill={style.fill ?? '#1e293b'} stroke={style.stroke ?? INK.muted} strokeWidth={1.5} />
            <text x={p.x} y={p.y + 3.5} textAnchor="middle" fontSize={10} fontWeight={700} fill={style.fill ? '#0a0a1a' : INK.text}>
              {v + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
