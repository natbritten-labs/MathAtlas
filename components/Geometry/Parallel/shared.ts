'use client';

/** Number formatting and small drawing helpers for the "Parallel Postulate" demos. */
import { type Vec, dist, sub, unit } from '@/lib/geometry/core';
import type { Board, View } from '../shared/board';
import { label } from '../shared/canvas';

/** A number to `digits` decimal places with a typographic minus and no "−0", or "—" if it is missing or not finite. */
export function fmt(x: number | null | undefined, digits = 2): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return '—';
  const s = x.toFixed(digits);
  return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−');
}

/** A whole number with commas between groups of three digits. */
export function group(x: number | null | undefined): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return '—';
  const s = Math.round(Math.abs(x)).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (x < 0 && Math.round(x) !== 0 ? '−' : '') + s;
}

/** An angle in radians as degrees with the degree sign. */
export function deg(radians: number | null | undefined, digits = 1): string {
  if (radians === null || radians === undefined || !Number.isFinite(radians)) return '—';
  return `${fmt((radians * 180) / Math.PI, digits)}°`;
}

/** A view shrunk by `fraction` of its size on each side: where handles may go. */
export function inset(view: View, fraction = 0.06): View {
  const dx = (view.xMax - view.xMin) * fraction;
  const dy = (view.yMax - view.yMin) * fraction;
  return { xMin: view.xMin + dx, xMax: view.xMax - dx, yMin: view.yMin + dy, yMax: view.yMax - dy };
}

/** A point clamped into a rectangle. */
function clampTo(p: Vec, r: View): Vec {
  return { x: Math.max(r.xMin, Math.min(r.xMax, p.x)), y: Math.max(r.yMin, Math.min(r.yMax, p.y)) };
}

/** Push p out of a disc of radius `gap` round each of `others`, then back into `box`. */
export function keepApart(p: Vec, others: readonly Vec[], gap: number, box: View): Vec {
  let q = clampTo(p, box);
  for (let pass = 0; pass < 3; pass++) {
    for (const o of others) {
      const d = dist(q, o);
      if (d >= gap) continue;
      const u = unit(sub(q, o)) ?? { x: 1, y: 0 };
      q = clampTo({ x: o.x + u.x * gap, y: o.y + u.y * gap }, box);
    }
  }
  return q;
}

/**
 * A filled sector at a world point: from world angle `start` (radians,
 * anticlockwise) through `sweep` (signed), `radiusPx` pixels across, with
 * optional text just outside the arc.
 */
export function wedge(b: Board, centre: Vec, start: number, sweep: number, radiusPx: number, colour: string, fill: string, text?: string): void {
  if (!Number.isFinite(centre.x) || !Number.isFinite(centre.y) || !Number.isFinite(start) || !Number.isFinite(sweep)) return;
  const ctx = b.ctx;
  const [x, y] = b.toScreen(centre);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y);
  // screen angles are world angles with the sign flipped (y points down)
  ctx.arc(x, y, radiusPx, -start, -(start + sweep), sweep > 0);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
  if (text) {
    const mid = start + sweep / 2;
    const r = radiusPx + 14;
    label(ctx, text, x + r * Math.cos(mid), y - r * Math.sin(mid), colour, 'center');
  }
}

/**
 * Where the ray from `from` towards `to` leaves the rectangle `r` (shrunk by
 * `marginPx` screen pixels), in world coordinates; null if `from` is outside it.
 */
export function exitPoint(b: Board, from: Vec, to: Vec, marginPx: number): Vec | null {
  const m = marginPx / b.scale;
  const r = { xMin: b.visible.xMin + m, xMax: b.visible.xMax - m, yMin: b.visible.yMin + m, yMax: b.visible.yMax - m };
  if (from.x < r.xMin || from.x > r.xMax || from.y < r.yMin || from.y > r.yMax) return null;
  const d = sub(to, from);
  let t = Infinity;
  if (d.x > 1e-12) t = Math.min(t, (r.xMax - from.x) / d.x);
  if (d.x < -1e-12) t = Math.min(t, (r.xMin - from.x) / d.x);
  if (d.y > 1e-12) t = Math.min(t, (r.yMax - from.y) / d.y);
  if (d.y < -1e-12) t = Math.min(t, (r.yMin - from.y) / d.y);
  if (!Number.isFinite(t)) return null;
  return { x: from.x + d.x * t, y: from.y + d.y * t };
}

/** Whether a world point is inside the visible board, `marginPx` pixels in from the edge. */
export function onBoard(b: Board, p: Vec, marginPx = 0): boolean {
  const m = marginPx / b.scale;
  return p.x >= b.visible.xMin + m && p.x <= b.visible.xMax - m && p.y >= b.visible.yMin + m && p.y <= b.visible.yMax - m;
}

/** Colours for the three angles of a triangle when they need telling apart (violet, fuchsia, amber). */
export const ANGLES = ['#a78bfa', '#e879f9', '#f59e0b'] as const;
export const ANGLES_SOFT = ['rgba(167, 139, 250, 0.3)', 'rgba(232, 121, 249, 0.3)', 'rgba(245, 158, 11, 0.3)'] as const;
