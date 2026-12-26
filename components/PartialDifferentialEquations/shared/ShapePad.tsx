'use client';

import React, { useState } from 'react';
import { outline, type Mesh, type P2 } from '@/lib/pdes/mesh';
import { colourAt } from './colours';
import { INK, label, line, polyline, Stage } from './kit';

export interface Plan {
  w: number;
  h: number;
  /** Pixels for one unit. */
  unit: number;
  px: (x: number) => number;
  py: (y: number) => number;
  at: (px: number, py: number) => P2;
}
export function plan(w: number, h: number, reach: number): Plan {
  const unit = Math.min(w, h) / (2 * reach);
  return { w, h, unit, px: (x) => w / 2 + x * unit, py: (y) => h / 2 - y * unit, at: (a, b) => [(a - w / 2) / unit, (h / 2 - b) / unit] };
}
export function trace2(ctx: CanvasRenderingContext2D, p: Plan, shape: readonly P2[], closed = true) {
  ctx.beginPath();
  shape.forEach(([x, y], i) => (i ? ctx.lineTo(p.px(x), p.py(y)) : ctx.moveTo(p.px(x), p.py(y))));
  if (closed) ctx.closePath();
}
/** Paints values on the points of a mesh, triangle by triangle, −1 to 1 through the whole scale. */
export function paintMesh(ctx: CanvasRenderingContext2D, p: Plan, m: Mesh, value: (i: number) => number, scale: Uint8Array) {
  const v = Float64Array.from({ length: m.x.length }, (_, i) => value(i));
  ctx.lineWidth = 1;
  for (const [a, b, c] of m.triangles) {
    const [r, g, q] = colourAt(scale, 0.5 + (v[a] + v[b] + v[c]) / 6);
    ctx.fillStyle = ctx.strokeStyle = `rgb(${r},${g},${q})`;
    ctx.beginPath();
    ctx.moveTo(p.px(m.x[a]), p.py(m.y[a]));
    ctx.lineTo(p.px(m.x[b]), p.py(m.y[b]));
    ctx.lineTo(p.px(m.x[c]), p.py(m.y[c]));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

/** A board on which a new outline can be drawn with one stroke. */
export function ShapePad({ shape, onShape, reach = 1.7, spacing, draw, overlay, drawing = true, onTap, name, height = (w) => Math.min(w, 380) }: {
  shape: readonly P2[];
  onShape: (shape: P2[]) => void;
  reach?: number;
  spacing: number;
  /** Goes inside the outline. */
  draw?: (ctx: CanvasRenderingContext2D, p: Plan) => void;
  overlay?: (p: Plan) => React.ReactNode;
  /** Off: a stroke moves a point instead. */
  drawing?: boolean;
  onTap?: (x: number, y: number) => void;
  name: string;
  height?: (w: number) => number;
}) {
  const [stroke, setStroke] = useState<P2[]>([]);
  const [problem, setProblem] = useState('');
  return (
    <Stage<{ points: P2[] }>
      label={drawing ? `${name}. Draw a new outline with one stroke` : name}
      height={height}
      pointer={{
        start: (x, y, w, h) => {
          const q = plan(w, h, reach).at(x, y);
          if (!drawing) {
            onTap?.(...q);
            return { points: [] };
          }
          setProblem('');
          setStroke([q]);
          return { points: [q] };
        },
        move: (x, y, s, w, h) => {
          const q = plan(w, h, reach).at(x, y);
          if (!drawing) return onTap?.(...q);
          s.points.push(q);
          setStroke([...s.points]);
        },
        end: (s) => {
          if (!s.points.length) return;
          const made = outline(s.points, spacing);
          setStroke([]);
          if (typeof made === 'string') setProblem(made);
          else onShape(made);
        },
      }}
      draw={(ctx, w, h) => {
        const p = plan(w, h, reach);
        ctx.fillStyle = INK.background;
        ctx.fillRect(0, 0, w, h);
        if (!stroke.length) draw?.(ctx, p);
        trace2(ctx, p, shape);
        ctx.strokeStyle = stroke.length ? INK.grid : INK.start;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        if (stroke.length > 1) {
          polyline(ctx, stroke.map(([x, y]) => [p.px(x), p.py(y)] as [number, number]), INK.start, 3);
          const [a, b] = [stroke[0], stroke[stroke.length - 1]];
          line(ctx, p.px(b[0]), p.py(b[1]), p.px(a[0]), p.py(a[1]), INK.start, 1.4, [4, 5]);
        }
        if (problem) label(ctx, problem, w / 2, h - 14, INK.warn, 'center');
      }}
      overlay={overlay && ((w, h) => overlay(plan(w, h, reach)))}
    />
  );
}
