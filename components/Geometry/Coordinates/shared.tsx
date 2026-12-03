'use client';

import React, { useEffect } from 'react';
import { type Vec, vec } from '@/lib/geometry/core';
import { type LineEq, footOnLine, formatNumber } from '@/lib/geometry/coordinates';
import type { Board } from '../shared/board';
import { INK } from '../shared/canvas';
import { clamp } from '../shared/ui';

/** Pieces shared by the three Coordinates and Vectors demos: the plane, the grid, number formatting. */

/** The world rectangle every board in this lesson shows (it is always visible, at any canvas shape). */
export const VIEW = { xMin: -6.7, xMax: 6.7, yMin: -4.7, yMax: 4.7 };
/** Handles stay inside this, well clear of the edge, so their labels fit. */
const LIMIT = { x: 6, y: 4 };

/** Keep a dragged point on the board, and on the whole-number grid if `snap`. */
export function keepOnBoard(p: Vec, snap: boolean): Vec {
  const q = vec(clamp(p.x, -LIMIT.x, LIMIT.x), clamp(p.y, -LIMIT.y, LIMIT.y));
  return snap ? vec(Math.round(q.x) + 0, Math.round(q.y) + 0) : q;
}

/** When snapping is switched on, move every point to the nearest grid point. */
export function useSnapAll<K extends string>(snap: boolean, setPoints: (f: (old: Record<K, Vec>) => Record<K, Vec>) => void) {
  useEffect(() => {
    if (!snap) return;
    setPoints((old) => {
      const next = { ...old };
      for (const id of Object.keys(next) as K[]) next[id] = keepOnBoard(next[id], true);
      return next;
    });
  }, [snap, setPoints]);
}

/** Grid, axes and a few numbers along them. */
export function drawPlane(b: Board) {
  b.grid(1);
  b.axes(1);
  const { visible } = b;
  for (let x = Math.ceil(visible.xMin); x <= visible.xMax - 0.5; x++) {
    if (x !== 0 && x % 2 === 0) b.text(vec(x, 0), formatNumber(x), { colour: INK.muted, align: 'center', dy: 14 });
  }
  for (let y = Math.ceil(visible.yMin); y <= visible.yMax - 0.5; y++) {
    if (y !== 0 && y % 2 === 0) b.text(vec(0, y), formatNumber(y), { colour: INK.muted, align: 'right', dx: -5, dy: 4 });
  }
  b.text(vec(visible.xMax, 0), 'x', { colour: INK.muted, align: 'right', dx: -6, dy: -6 });
  b.text(vec(0, visible.yMax), 'y', { colour: INK.muted, align: 'left', dx: 6, dy: 14 });
}

/** Two points on a line given by its equation, for drawing it. */
export function twoPointsOn(line: LineEq): [Vec, Vec] {
  const p = footOnLine(vec(0, 0), line);
  return [p, vec(p.x - line.b, p.y + line.a)];
}

/** A number as the demos print it: up to two decimals, trailing zeros dropped. */
export const num = (x: number) => formatNumber(x, 2);
/** A number ready to be substituted into a formula: negative numbers in brackets. */
export const paren = (x: number) => (formatNumber(x, 2).startsWith('−') ? `(${num(x)})` : num(x));
export const pointText = (p: Vec) => `(${num(p.x)}, ${num(p.y)})`;

/** A block of algebra: a symbolic line, then the same line with the reader's numbers in it. */
export function Algebra({ children }: { children: React.ReactNode }) {
  return <div className="relative space-y-2 overflow-x-auto rounded-lg border bg-muted/30 p-3 text-sm">{children}</div>;
}

/** One step: the general statement, and below it the numbers on screen. */
export function Step({ general, numbers }: { general: React.ReactNode; numbers?: React.ReactNode }) {
  return (
    <div className="whitespace-nowrap">
      <div className="text-foreground">{general}</div>
      {numbers && <div className="font-mono text-xs text-muted-foreground">{numbers}</div>}
    </div>
  );
}
