'use client';

import React from 'react';
import { type Vec as P, vec } from '@/lib/geometry/core';
import { fmt } from '@/lib/linear-algebra/dense';
import type { Board, View } from '@/components/Geometry/shared/board';
import { MatrixView } from '../shared/MatrixView';
import { INK } from '../shared/canvas';

/** Small pieces shared by the three "Vectors and Space" demos. */

/** Display a number with up to two decimals (−0 shows as 0, minus as −). */
export const show = (x: number) => fmt(x, 2);

/** Board point → plain array, and back. */
export const arr = (p: P): [number, number] => [p.x, p.y];
export const pt = (a: readonly number[]): P => vec(a[0], a[1]);

/** Round to the nearest multiple of `step` (never −0). */
export function roundTo(x: number, step: number): number {
  const y = Math.round(x / step) * step;
  return y === 0 ? 0 : Number(y.toFixed(6));
}

/** Keep a point inside a box. */
export function clampBox(p: P, half: { x: number; y: number }): P {
  return vec(Math.max(-half.x, Math.min(half.x, p.x)), Math.max(-half.y, Math.min(half.y, p.y)));
}

/**
 * The smallest view centred on the origin, at least `base`, that holds every point with a margin. The
 * origin stays in the middle so the arrows always start from the same place on screen.
 */
export function fitAround(points: readonly P[], base: View, margin = 0.8): View {
  let hx = base.xMax;
  let hy = base.yMax;
  for (const p of points) {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
    hx = Math.max(hx, Math.abs(p.x) + margin);
    hy = Math.max(hy, Math.abs(p.y) + margin);
  }
  // Keep the aspect ratio of the base view so the zoom is uniform.
  const k = Math.max(hx / base.xMax, hy / base.yMax);
  return { xMin: base.xMin * k, xMax: base.xMax * k, yMin: base.yMin * k, yMax: base.yMax * k };
}

export function sameView(a: View, b: View): boolean {
  return Math.abs(a.xMin - b.xMin) + Math.abs(a.xMax - b.xMax) + Math.abs(a.yMin - b.yMin) + Math.abs(a.yMax - b.yMax) < 1e-6;
}

/** A grid step that gives roughly 8–20 lines across the visible width. */
export function gridStep(view: View): number {
  const w = view.xMax - view.xMin;
  return w > 24 ? 2 : 1;
}

/**
 * An arrow from `from` to `to` with a name at its tip, and optionally its coordinates in brackets just
 * beyond. Zero vectors are drawn as a dot (the board's arrow does that).
 */
export function namedVector(
  b: Board,
  from: P,
  to: P,
  colour: string,
  name: string,
  options: { width?: number; coords?: boolean; dash?: boolean } = {},
): void {
  const { width = 2.5, coords = false, dash = false } = options;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) * b.scale;
  if (dash) {
    b.segment(from, to, { colour, width: 1.6, dash: [5, 5] });
    if (len > 16) {
      const back = vec(to.x - (dx * 12) / len, to.y - (dy * 12) / len);
      b.arrow(back, to, colour, 1.6);
    } else b.point(to, colour, 2.5);
  } else {
    b.arrow(from, to, colour, width);
  }
  if (!name) return;
  // Put the name just past the tip, away from the shaft.
  const ux = len > 1e-6 ? (dx * b.scale) / len : 1;
  const uy = len > 1e-6 ? (-dy * b.scale) / len : 0;
  const align: CanvasTextAlign = ux > 0.35 ? 'left' : ux < -0.35 ? 'right' : 'center';
  const tx = ux * 10;
  const ty = uy * 12 + (Math.abs(uy) < 0.4 ? -8 : 4);
  const text = coords ? `${name} (${show(to.x - from.x)}, ${show(to.y - from.y)})` : name;
  b.text(to, text, { colour, align, dx: tx, dy: ty });
}

/** A vector written as a column of numbers, coloured like its arrow. */
export function Column({ v, colour, label }: { v: readonly number[]; colour: string; label?: React.ReactNode }) {
  return (
    <MatrixView
      entries={v.map((x) => [x])}
      columnColours={[colour]}
      label={label}
      ariaLabel={`Column vector with entries ${v.map(show).join(', ')}`}
    />
  );
}

/** A sign or operator between columns in an equation row. */
export function Op({ children }: { children: React.ReactNode }) {
  return <span className="px-1 font-mono text-base text-slate-300">{children}</span>;
}

/** The light strip under a canvas that holds an equation of columns. */
export function EquationRow({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div
      className="flex flex-wrap items-center justify-center gap-1 overflow-x-auto rounded-md border border-slate-700/60 px-3 py-2"
      style={{ background: INK.background }}
      role="group"
      aria-label={label}
    >
      {children}
    </div>
  );
}
