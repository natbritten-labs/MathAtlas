'use client';

import React, { useRef } from 'react';
import { DELTAS, cellXY, type GridSpec } from '@/lib/rl/gridworld';
import { INK, disc, pointerPos, useCanvas, valueColor } from './canvas';

/**
 * Shared renderer for gridworlds, so every lesson draws them the same way.
 *
 * Layers, bottom to top: floor / wall / pit / goal tiles; an optional value
 * heatmap (`values`) or per-action Q triangles (`qValues`); optional numbers;
 * greedy policy arrows (`policy`); a fading trail; highlighted cells; the agent.
 * Pointer events report the cell under the pointer, for editors.
 */
export interface GridworldCanvasProps {
  spec: GridSpec;
  /** State values to colour cells by (diverging map, saturating at `valueScale`). */
  values?: ArrayLike<number>;
  /** Q-values per state, drawn as four triangles per cell (overrides `values` colouring). */
  qValues?: ArrayLike<ArrayLike<number>>;
  valueScale?: number;
  /** Print values in cells (when cells are big enough). */
  showNumbers?: boolean;
  /** Action per state (−1 or undefined to skip); or several best actions per state. */
  policy?: ArrayLike<number> | number[][];
  /** Cells to outline (e.g. states updated this step), with optional colour. */
  highlight?: { cells: number[]; color?: string };
  /** Opacity per state (0..1) of an extra glow overlay, e.g. eligibility traces. */
  glow?: { amounts: ArrayLike<number>; color?: string };
  /** Recent states visited, oldest first; drawn as a fading polyline. */
  trail?: number[];
  /** Agent state, or a fractional [x, y] cell position for smooth animation. */
  agent?: number | [number, number];
  /** Extra agents (e.g. a swarm of rollouts), as fractional positions. */
  ghosts?: [number, number][];
  /** CSS height in pixels; width fills the container and cells stay square. */
  height?: number;
  className?: string;
  onCellDown?: (s: number, e: React.PointerEvent<HTMLCanvasElement>) => void;
  onCellMove?: (s: number, e: React.PointerEvent<HTMLCanvasElement>) => void;
  onCellUp?: () => void;
  onCellHover?: (s: number | null) => void;
  /** Called after the grid is drawn, with the layout, for demo-specific overlays. */
  overlay?: (ctx: CanvasRenderingContext2D, layout: GridLayout) => void;
  /** Redraw dependencies beyond the props above (e.g. an animation tick). */
  deps?: unknown[];
}

export interface GridLayout {
  ox: number;
  oy: number;
  cell: number;
  /** Centre of a state in pixels. */
  center: (s: number) => [number, number];
  /** Pixel position of a fractional cell coordinate (cell centres at integers). */
  at: (x: number, y: number) => [number, number];
}

function gridLayout(spec: GridSpec, width: number, height: number, pad = 8): GridLayout {
  const cell = Math.max(4, Math.floor(Math.min((width - 2 * pad) / spec.width, (height - 2 * pad) / spec.height)));
  const ox = Math.floor((width - cell * spec.width) / 2);
  const oy = Math.floor((height - cell * spec.height) / 2);
  const at = (x: number, y: number): [number, number] => [ox + (x + 0.5) * cell, oy + (y + 0.5) * cell];
  return {
    ox,
    oy,
    cell,
    at,
    center: (s) => {
      const [x, y] = cellXY(spec, s);
      return at(x, y);
    },
  };
}

function drawArrow(ctx: CanvasRenderingContext2D, cx: number, cy: number, a: number, len: number, color: string) {
  const [dx, dy] = DELTAS[a];
  const tipX = cx + dx * len;
  const tipY = cy + dy * len;
  const tailX = cx - dx * len * 0.6;
  const tailY = cy - dy * len * 0.6;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.5, len * 0.18);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tailX, tailY);
  ctx.lineTo(tipX - dx * len * 0.3, tipY - dy * len * 0.3);
  ctx.stroke();
  const h = len * 0.45;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(tipX - dx * h - dy * h * 0.7, tipY - dy * h - dx * h * 0.7);
  ctx.lineTo(tipX - dx * h + dy * h * 0.7, tipY - dy * h + dx * h * 0.7);
  ctx.closePath();
  ctx.fill();
}

export function GridworldCanvas({
  spec,
  values,
  qValues,
  valueScale = 1,
  showNumbers = false,
  policy,
  highlight,
  glow,
  trail,
  agent,
  ghosts,
  height = 320,
  className,
  onCellDown,
  onCellMove,
  onCellUp,
  onCellHover,
  overlay,
  deps = [],
}: GridworldCanvasProps) {
  const layoutRef = useRef<GridLayout | null>(null);

  const ref = useCanvas(
    (ctx, w, h) => {
      const L = gridLayout(spec, w, h);
      layoutRef.current = L;
      const { ox, oy, cell } = L;
      const n = spec.width * spec.height;
      for (let s = 0; s < n; s++) {
        const [x, y] = cellXY(spec, s);
        const px = ox + x * cell;
        const py = oy + y * cell;
        const c = spec.cells[s];
        let fill = INK.floor;
        if (c === 'wall') fill = INK.wall;
        else if (c === 'goal') fill = INK.rewardSoft;
        else if (c === 'pit') fill = INK.penaltySoft;
        else if (values && !qValues) fill = valueColor(values[s], valueScale);
        ctx.fillStyle = fill;
        ctx.fillRect(px, py, cell, cell);
        if (qValues && (c === 'floor' || c === 'start')) {
          const q = qValues[s];
          const cx = px + cell / 2;
          const cy = py + cell / 2;
          const corners: [number, number][] = [
            [px, py],
            [px + cell, py],
            [px + cell, py + cell],
            [px, py + cell],
          ];
          for (let a = 0; a < 4; a++) {
            // up: top edge (corners 0,1); right: (1,2); down: (2,3); left: (3,0)
            const [p0, p1] = [corners[a], corners[(a + 1) % 4]];
            ctx.fillStyle = valueColor(q[a], valueScale);
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(p0[0], p0[1]);
            ctx.lineTo(p1[0], p1[1]);
            ctx.closePath();
            ctx.fill();
          }
        }
        if (c === 'goal' || c === 'pit') {
          ctx.strokeStyle = c === 'goal' ? INK.reward : INK.penalty;
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 2, py + 2, cell - 4, cell - 4);
        }
        if (c === 'start') {
          ctx.strokeStyle = INK.agentSoft;
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 3]);
          ctx.strokeRect(px + 3, py + 3, cell - 6, cell - 6);
          ctx.setLineDash([]);
        }
      }
      // grid lines
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= spec.width; x++) {
        ctx.moveTo(ox + x * cell + 0.5, oy);
        ctx.lineTo(ox + x * cell + 0.5, oy + spec.height * cell);
      }
      for (let y = 0; y <= spec.height; y++) {
        ctx.moveTo(ox, oy + y * cell + 0.5);
        ctx.lineTo(ox + spec.width * cell, oy + y * cell + 0.5);
      }
      ctx.stroke();

      if (glow) {
        for (let s = 0; s < n; s++) {
          const a = Math.max(0, Math.min(1, glow.amounts[s]));
          if (a < 0.01) continue;
          const [x, y] = cellXY(spec, s);
          ctx.globalAlpha = a * 0.75;
          ctx.fillStyle = glow.color ?? INK.agent;
          ctx.fillRect(ox + x * cell + 1, oy + y * cell + 1, cell - 2, cell - 2);
        }
        ctx.globalAlpha = 1;
      }

      if (showNumbers && cell >= 30) {
        ctx.font = `${Math.max(9, Math.min(13, cell / 4.2))}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let s = 0; s < n; s++) {
          const c = spec.cells[s];
          if (c === 'wall') continue;
          const [cx, cy] = L.center(s);
          let v: number | undefined;
          if (qValues) {
            const q = qValues[s];
            v = Math.max(q[0], q[1], q[2], q[3]);
          } else if (values) v = values[s];
          if (c === 'goal' || c === 'pit') {
            ctx.fillStyle = c === 'goal' ? INK.reward : INK.penalty;
            ctx.fillText(c === 'goal' ? 'goal' : 'pit', cx, cy);
            continue;
          }
          if (v === undefined) continue;
          ctx.fillStyle = INK.text;
          ctx.fillText(Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(2), cx, cy + (policy ? cell * 0.3 : 0));
        }
      }

      if (policy) {
        for (let s = 0; s < n; s++) {
          const c = spec.cells[s];
          if (c !== 'floor' && c !== 'start') continue;
          const p = policy[s] as number | number[] | undefined;
          const acts = Array.isArray(p) ? p : p === undefined || p < 0 ? [] : [p];
          const [cx, cy] = L.center(s);
          for (const a of acts) drawArrow(ctx, cx, cy - (showNumbers && cell >= 30 ? cell * 0.08 : 0), a, cell * 0.26, INK.policy);
        }
      }

      if (highlight) {
        ctx.strokeStyle = highlight.color ?? INK.agent;
        ctx.lineWidth = 2.5;
        for (const s of highlight.cells) {
          const [x, y] = cellXY(spec, s);
          ctx.strokeRect(ox + x * cell + 1.5, oy + y * cell + 1.5, cell - 3, cell - 3);
        }
      }

      if (trail && trail.length > 1) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < trail.length; i++) {
          const [x0, y0] = L.center(trail[i - 1]);
          const [x1, y1] = L.center(trail[i]);
          ctx.strokeStyle = INK.agent;
          ctx.globalAlpha = 0.15 + (0.75 * i) / trail.length;
          ctx.lineWidth = Math.max(2, cell * 0.08);
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      if (ghosts) {
        ctx.globalAlpha = 0.35;
        for (const [gx, gy] of ghosts) {
          const [px, py] = L.at(gx, gy);
          disc(ctx, px, py, Math.max(1.5, cell * 0.07), INK.agent);
        }
        ctx.globalAlpha = 1;
      }

      if (agent !== undefined) {
        const [px, py] = typeof agent === 'number' ? L.center(agent) : L.at(agent[0], agent[1]);
        disc(ctx, px, py, cell * 0.3, INK.agentSoft);
        disc(ctx, px, py, cell * 0.2, INK.agent);
      }

      overlay?.(ctx, L);
    },
    [spec, values, qValues, valueScale, showNumbers, policy, highlight, glow, trail, agent, ghosts, overlay, ...deps]
  );

  const cellAt = (e: React.PointerEvent<HTMLCanvasElement>): number | null => {
    const L = layoutRef.current;
    if (!L) return null;
    const [px, py] = pointerPos(e);
    const x = Math.floor((px - L.ox) / L.cell);
    const y = Math.floor((py - L.oy) / L.cell);
    if (x < 0 || y < 0 || x >= spec.width || y >= spec.height) return null;
    return y * spec.width + x;
  };

  const interactive = Boolean(onCellDown || onCellMove);

  return (
    <canvas
      ref={ref}
      className={`block w-full ${interactive ? 'touch-none cursor-pointer' : ''} ${className ?? ''}`}
      style={{ height }}
      onPointerDown={(e) => {
        const s = cellAt(e);
        if (s === null) return;
        if (onCellMove) e.currentTarget.setPointerCapture(e.pointerId);
        onCellDown?.(s, e);
      }}
      onPointerMove={(e) => {
        const s = cellAt(e);
        onCellHover?.(s);
        if (s !== null && e.buttons) onCellMove?.(s, e);
      }}
      onPointerUp={() => onCellUp?.()}
      onPointerLeave={() => onCellHover?.(null)}
      aria-label="Gridworld"
      role="img"
    />
  );
}

