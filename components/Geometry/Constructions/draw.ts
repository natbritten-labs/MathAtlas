'use client';

/**
 * Drawing a construction step by step on the board: lines grow along a
 * straightedge, circles sweep out from the compass point, and the shapes of
 * finished stages are drawn whole.
 */
import { type Vec, dist, heading } from '@/lib/geometry/core';
import { type Shape, type Step, pointAlong } from '@/lib/geometry/construction';
import type { Board, View } from '../shared/board';
import { INK } from '../shared/canvas';

export interface ShapeStyle {
  colour: string;
  width: number;
  dash?: number[];
}

/** Keep a dragged point inside the view, away from its outer 6%. */
export function keepInside(view: View) {
  const mx = 0.06 * (view.xMax - view.xMin);
  const my = 0.06 * (view.yMax - view.yMin);
  return (p: Vec): Vec => ({
    x: Math.min(view.xMax - mx, Math.max(view.xMin + mx, p.x)),
    y: Math.min(view.yMax - my, Math.max(view.yMin + my, p.y)),
  });
}

/** Where a circle step starts being drawn: at its "through" point, so the pencil starts where the compass was opened. */
function startAngle(step: Step | undefined, shape: Shape, points: (id: string) => Vec | null): number {
  if (shape.type !== 'circle') return 0;
  if (step?.kind === 'circle') {
    const p = points(step.through);
    if (p) return heading(shape.circle.c, p);
  }
  return Math.PI / 2;
}

/**
 * Draw a line, segment, ray or circle, a fraction `t` of the way (1 = whole).
 * While a circle is being drawn the compass arm is shown; while a line is
 * being drawn, the straightedge lies along it.
 */
export function drawShape(b: Board, shape: Shape, style: ShapeStyle, t = 1, step?: Step, points: (id: string) => Vec | null = () => null) {
  if (shape.type === 'point') return;
  const reach = Math.hypot(b.visible.xMax - b.visible.xMin, b.visible.yMax - b.visible.yMin);
  if (shape.type === 'circle') {
    const { c, r } = shape.circle;
    if (!(r > 1e-9)) {
      b.point(c, style.colour, 2.5);
      return;
    }
    if (t >= 1) {
      b.circle(c, r, style);
      return;
    }
    const a0 = startAngle(step, shape, points);
    b.arc(c, r, a0, a0 + 2 * Math.PI * t, style);
    const tip = pointAlong(shape, a0 / (2 * Math.PI) + t);
    if (tip) {
      b.segment(c, tip, { colour: 'rgba(226, 232, 240, 0.55)', width: 1.25, dash: [4, 4] });
      b.point(c, INK.text, 2.5);
      b.point(tip, INK.text, 3.5);
    }
    return;
  }
  const { a, b: q } = shape;
  const d = dist(a, q);
  if (d < 1e-12) return;
  const u = { x: (q.x - a.x) / d, y: (q.y - a.y) / d };
  if (shape.type === 'segment') {
    if (t < 1) b.segment(a, q, { colour: 'rgba(148, 163, 184, 0.14)', width: 12 });
    b.segment(a, t >= 1 ? q : pointAlong(shape, t) ?? q, style);
    return;
  }
  if (shape.type === 'ray') {
    if (t >= 1) {
      b.ray(a, q, style);
      return;
    }
    const end = { x: a.x + u.x * reach * t, y: a.y + u.y * reach * t };
    b.segment(a, { x: a.x + u.x * reach, y: a.y + u.y * reach }, { colour: 'rgba(148, 163, 184, 0.14)', width: 12 });
    b.segment(a, end, style);
    return;
  }
  if (t >= 1) {
    b.line(a, q, style);
    return;
  }
  const m = { x: (a.x + q.x) / 2, y: (a.y + q.y) / 2 };
  const span = reach * t;
  b.line(a, q, { colour: 'rgba(148, 163, 184, 0.14)', width: 12 });
  b.segment({ x: m.x - u.x * span, y: m.y - u.y * span }, { x: m.x + u.x * span, y: m.y + u.y * span }, style);
}
