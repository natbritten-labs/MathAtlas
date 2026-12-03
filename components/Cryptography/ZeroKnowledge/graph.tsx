'use client';

import React from 'react';
import type { Graph } from '@/lib/crypto/zero-knowledge';
import { INK, label, pointerPos, useCanvas } from '../shared/canvas';

/**
 * The node-link drawing used by "Three Colours": each vertex either sealed in its envelope (grey
 * with a violet lock) or opened to show its colour. Edges can be clicked to challenge them.
 */

/** The puzzle's three colours (their own palette, distinct from the module's colour code). */
export const GRAPH_COLOURS = ['#38bdf8', '#fbbf24', '#f472b6'];
export const COLOUR_NAMES = ['blue', 'gold', 'pink'];

function layout(graph: Graph, width: number, height: number) {
  const scale = Math.max(30, Math.min(width, height) / 2 - 24);
  const cx = width / 2;
  const cy = height / 2;
  const points = graph.positions.map(([x, y]) => [cx + x * scale, cy + y * scale] as [number, number]);
  const radius = Math.max(9, Math.min(15, scale * 0.11));
  return { points, radius };
}

function drawLock(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.strokeStyle = INK.hash;
  ctx.fillStyle = INK.hash;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(x, y - s * 0.2, s * 0.32, Math.PI, 0);
  ctx.stroke();
  ctx.fillRect(x - s * 0.45, y - s * 0.2, s * 0.9, s * 0.65);
  ctx.restore();
}

export function GraphCanvas({
  graph,
  shown,
  peek = null,
  selectedEdge,
  onEdgeClick,
  height,
  caption,
  ariaLabel,
}: {
  graph: Graph;
  /** The colour shown at each vertex, or null where it is still sealed. */
  shown: readonly (number | null)[];
  /** Colours faintly visible through the seals (the prover's own view). */
  peek?: readonly number[] | null;
  selectedEdge: number | null;
  onEdgeClick?: (edge: number) => void;
  height: number;
  caption?: string;
  ariaLabel: string;
}) {
  const ref = useCanvas(
    (ctx, width, h) => {
      const { points, radius } = layout(graph, width, h);
      graph.edges.forEach(([u, v], e) => {
        const [x1, y1] = points[u];
        const [x2, y2] = points[v];
        const selected = e === selectedEdge;
        const bad = peek !== null && peek[u] === peek[v];
        ctx.save();
        if (selected) {
          const cu = shown[u];
          const cv = shown[v];
          ctx.strokeStyle = cu !== null && cv !== null && cu === cv ? INK.attack : INK.accent;
          ctx.lineWidth = 5;
        } else if (bad) {
          ctx.strokeStyle = INK.attack;
          ctx.setLineDash([5, 4]);
          ctx.lineWidth = 2;
        } else {
          ctx.strokeStyle = INK.axis;
          ctx.lineWidth = 1.6;
        }
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.restore();
      });
      points.forEach(([x, y], i) => {
        const c = shown[i];
        ctx.save();
        if (c !== null && c !== undefined) {
          ctx.fillStyle = GRAPH_COLOURS[c];
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y, radius + 1, 0, 2 * Math.PI);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = '#1f2937';
          ctx.strokeStyle = INK.hash;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, 2 * Math.PI);
          ctx.fill();
          if (peek) {
            ctx.globalAlpha = 0.45;
            ctx.fillStyle = GRAPH_COLOURS[peek[i]];
            ctx.fill();
            ctx.globalAlpha = 1;
          }
          ctx.stroke();
          drawLock(ctx, x, y, radius * 0.9);
        }
        ctx.restore();
      });
      if (caption) label(ctx, caption, 8, h - 12, INK.dim, 'left', '11px ui-sans-serif, system-ui, sans-serif');
    },
    [graph, shown, peek, selectedEdge, caption],
  );

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!onEdgeClick) return;
    const [px, py] = pointerPos(e);
    const rect = e.currentTarget.getBoundingClientRect();
    const { points } = layout(graph, rect.width, rect.height);
    let best = -1;
    let bestD = 16;
    graph.edges.forEach(([u, v], k) => {
      const [x1, y1] = points[u];
      const [x2, y2] = points[v];
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len2 = dx * dx + dy * dy || 1;
      const s = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
      const d = Math.hypot(px - (x1 + s * dx), py - (y1 + s * dy));
      if (d < bestD) {
        bestD = d;
        best = k;
      }
    });
    if (best >= 0) onEdgeClick(best);
  };

  return (
    <canvas
      ref={ref}
      onPointerUp={onPointerUp}
      className={`w-full bg-background ${onEdgeClick ? 'cursor-pointer' : ''}`}
      style={{ height }}
      role="img"
      aria-label={ariaLabel}
    />
  );
}
