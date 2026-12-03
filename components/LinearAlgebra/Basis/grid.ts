'use client';

/**
 * Drawing helpers for the change-of-basis demos: the grid a basis b₁, b₂ draws on the plane (lines
 * parallel to b₁ through the multiples of b₂, and the other way round), its image under a matrix,
 * and a few shared constants. Lines are clipped by the board, so only the count of lines matters.
 */
import type { Board, View } from '@/components/Geometry/shared/board';
import type { Vec as Pt } from '@/lib/geometry/core';
import type { Matrix } from '@/lib/linear-algebra/dense';
import { INK } from '../shared/canvas';

/** Tints of the basis colours for the grid lines a basis draws. */
export const TINT = {
  e1: 'rgba(56, 189, 248, 0.32)',
  e2: 'rgba(251, 191, 36, 0.32)',
  e1Soft: 'rgba(56, 189, 248, 0.12)',
  e2Soft: 'rgba(251, 191, 36, 0.12)',
  image: 'rgba(163, 230, 53, 0.2)',
};

export const ORIGIN: Pt = { x: 0, y: 0 };

export const apply = (m: Matrix, p: Pt): Pt => ({ x: m[0][0] * p.x + m[0][1] * p.y, y: m[1][0] * p.x + m[1][1] * p.y });

export const combo = (c1: number, b1: Pt, c2: number, b2: Pt): Pt => ({ x: c1 * b1.x + c2 * b2.x, y: c1 * b1.y + c2 * b2.y });

/** Snap a coordinate to tenths inside [−limit, limit]. */
export const snapTenth = (v: number, limit: number) => Math.round(Math.max(-limit, Math.min(limit, v)) * 10) / 10;

/**
 * The range of coordinates (in the basis b₁, b₂) that the visible rectangle covers, so that every
 * grid line crossing the canvas is drawn. Capped, so a nearly flat basis does not draw thousands.
 */
function coordinateRange(b1: Pt, b2: Pt, visible: View, cap = 40): { lo1: number; hi1: number; lo2: number; hi2: number } {
  const d = b1.x * b2.y - b1.y * b2.x;
  const corners: Pt[] = [
    { x: visible.xMin, y: visible.yMin },
    { x: visible.xMax, y: visible.yMin },
    { x: visible.xMin, y: visible.yMax },
    { x: visible.xMax, y: visible.yMax },
  ];
  let lo1 = Infinity;
  let hi1 = -Infinity;
  let lo2 = Infinity;
  let hi2 = -Infinity;
  for (const q of corners) {
    const c1 = (q.x * b2.y - q.y * b2.x) / d;
    const c2 = (b1.x * q.y - b1.y * q.x) / d;
    lo1 = Math.min(lo1, c1);
    hi1 = Math.max(hi1, c1);
    lo2 = Math.min(lo2, c2);
    hi2 = Math.max(hi2, c2);
  }
  const clampRange = (lo: number, hi: number): [number, number] => {
    const a = Math.max(-cap, Math.floor(lo));
    const b = Math.min(cap, Math.ceil(hi));
    return a <= b ? [a, b] : [0, 0];
  };
  const [l1, h1] = clampRange(lo1, hi1);
  const [l2, h2] = clampRange(lo2, hi2);
  return { lo1: l1, hi1: h1, lo2: l2, hi2: h2 };
}

/**
 * The grid of the basis b₁, b₂, optionally carried through the matrix m: lines parallel to b₁
 * (tinted with `c1`) and lines parallel to b₂ (tinted with `c2`). Draws nothing when b₁ and b₂ are
 * parallel; the caller says so instead.
 */
export function drawBasisGrid(b: Board, b1: Pt, b2: Pt, options: { c1?: string; c2?: string; m?: Matrix; width?: number } = {}) {
  const d = b1.x * b2.y - b1.y * b2.x;
  const scale = Math.hypot(b1.x, b1.y) * Math.hypot(b2.x, b2.y);
  if (!(Math.abs(d) > 1e-9 * scale) || !Number.isFinite(d)) return;
  const { c1 = TINT.e1, c2 = TINT.e2, m, width = 1 } = options;
  const map = (p: Pt) => (m ? apply(m, p) : p);
  // For an image grid, the range must cover what lands on screen, so fall back to a generous window.
  const r = m ? { lo1: -14, hi1: 14, lo2: -14, hi2: 14 } : coordinateRange(b1, b2, b.visible);
  for (let k = r.lo2; k <= r.hi2; k++) {
    // the line through k·b₂ along b₁
    b.line(map(combo(0, b1, k, b2)), map(combo(1, b1, k, b2)), { colour: c1, width });
  }
  for (let k = r.lo1; k <= r.hi1; k++) {
    b.line(map(combo(k, b1, 0, b2)), map(combo(k, b1, 1, b2)), { colour: c2, width });
  }
}

/** A vector's route along a basis: c₁b₁ from the origin, then c₂b₂ to the tip. */
export function drawRoute(b: Board, c1: number, b1: Pt, c2: number, b2: Pt, width = 2.5) {
  const first = combo(c1, b1, 0, b2);
  const tip = combo(c1, b1, c2, b2);
  if (Math.hypot(first.x, first.y) > 1e-9) b.arrow(ORIGIN, first, INK.e1, width);
  if (Math.hypot(tip.x - first.x, tip.y - first.y) > 1e-9) b.arrow(first, tip, INK.e2, width);
  b.point(first, INK.text, 2.5);
}

/** A square view, centred on the origin, that holds every point given (with a margin), between `min` and `max` half-widths. */
export function fitPoints(points: readonly Pt[], min = 2.5, max = 10): View {
  let reach = 0;
  for (const p of points) if (Number.isFinite(p.x) && Number.isFinite(p.y)) reach = Math.max(reach, Math.abs(p.x), Math.abs(p.y));
  const half = Math.min(max, Math.max(min, reach * 1.2 + 0.4));
  return { xMin: -half, xMax: half, yMin: -half, yMax: half };
}
