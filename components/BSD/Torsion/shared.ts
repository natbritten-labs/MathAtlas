'use client';

/**
 * Shared pieces for the three "Points of Finite Order" demos: a window that fits a curve and its
 * torsion points (x and y at their own scales, since torsion points can sit far apart), and small
 * formatting helpers.
 */
import { realRoots, toFloat, yValues, type Curve, type RPoint } from '@/lib/bsd/curve';
import type { Window } from '../Generators/plot';

export const pointKey = (P: RPoint) => (P === null ? 'O' : `${P.x.num}/${P.x.den},${P.y.num}/${P.y.den}`);

/** A tick step of 1, 2 or 5 × 10ᵏ giving about `target` ticks over `span`. */
function niceStep(span: number, target = 6): number {
  const raw = Math.max(1e-9, span / target);
  const k = Math.pow(10, Math.floor(Math.log10(raw)));
  const m = raw / k;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * k;
}

function ticks(lo: number, hi: number): number[] {
  const step = niceStep(hi - lo);
  const out: number[] = [];
  for (let t = Math.ceil(lo / step) * step; t <= hi + 1e-9; t += step) out.push(Math.round(t / step) * step);
  return out;
}

/**
 * A window showing the egg and the start of the branch, and every given point that has
 * moderate coordinates, with a margin. The y-range comes from the curve over the x-range.
 */
export function fitWindow(E: Curve, points: readonly RPoint[]): Window {
  const roots = realRoots(E);
  const xs = [...roots];
  for (const P of points) {
    const f = toFloat(P);
    if (f && Number.isFinite(f.x) && Math.abs(f.x) < 1e7) xs.push(f.x);
  }
  let x0 = Math.min(...xs);
  let x1 = Math.max(...xs);
  // At least some width beyond the last root, so the branch is visible.
  const width = Math.max(x1 - x0, 4, Math.abs(roots[roots.length - 1]) * 0.6);
  x1 = Math.max(x1, roots[roots.length - 1] + width * 0.25);
  const pad = (x1 - x0) * 0.1 + 0.5;
  x0 -= pad;
  x1 += pad;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (let i = 0; i <= 200; i++) {
    const x = x0 + ((x1 - x0) * i) / 200;
    for (const y of yValues(E, x)) {
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  }
  for (const P of points) {
    const f = toFloat(P);
    if (f && Math.abs(f.y) < 1e9) {
      y0 = Math.min(y0, f.y);
      y1 = Math.max(y1, f.y);
    }
  }
  if (!Number.isFinite(y0) || !Number.isFinite(y1)) {
    y0 = -1;
    y1 = 1;
  }
  const ypad = (y1 - y0) * 0.08 + 0.5;
  y0 -= ypad;
  y1 += ypad;
  return { x: [x0, x1], y: [y0, y1], xTicks: ticks(x0, x1), yTicks: ticks(y0, y1) };
}

/** 1234567 → “1,234,567”, with the minus sign as −. */
export function grouped(n: bigint | number): string {
  const s = String(n);
  const neg = s.startsWith('-');
  const body = (neg ? s.slice(1) : s).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (neg ? '−' : '') + body;
}

const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
const superscript = (n: number) =>
  String(n)
    .split('')
    .map((c) => SUP[c] ?? c)
    .join('');

/** “2⁸ · 3¹² · 11⁵”. */
export function factorString(f: readonly { p: number; k: number }[]): string {
  if (f.length === 0) return '1';
  return f.map(({ p, k }) => (k === 1 ? String(p) : `${p}${superscript(k)}`)).join(' · ');
}
