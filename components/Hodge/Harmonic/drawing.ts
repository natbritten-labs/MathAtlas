'use client';

/**
 * Small drawing helpers shared by this lesson's demos: a fixed arrow scale for `SurfaceView` (so arrows
 * shrink as a flow calms down instead of being rescaled every frame), face shading by how far a flow
 * is from its harmonic part, and evenly spaced axis ticks.
 */
import type { Mesh } from '@/lib/hodge/mesh';
import { SURFACE } from '../shared/canvas';

/**
 * The arrow length per unit of vector that makes the longest of these vectors about one triangle
 * across, as `SurfaceView` would choose for them (same sampling of faces). 0 if they are all zero.
 */
export function arrowScale(mesh: Mesh, vectors: Float64Array, maxArrows = 700): number {
  const p = mesh.positions;
  let edge = 0;
  for (let e = 0; e < mesh.edgeCount; e++) {
    const a = mesh.edges[2 * e];
    const b = mesh.edges[2 * e + 1];
    edge += Math.hypot(p[3 * a] - p[3 * b], p[3 * a + 1] - p[3 * b + 1], p[3 * a + 2] - p[3 * b + 2]);
  }
  edge /= Math.max(1, mesh.edgeCount);
  const stride = Math.max(1, Math.ceil(mesh.faceCount / maxArrows));
  let longest = 0;
  for (let f = 0; f < mesh.faceCount; f += stride) longest = Math.max(longest, Math.hypot(vectors[3 * f], vectors[3 * f + 1], vectors[3 * f + 2]));
  return longest > 0 ? (2.2 * edge * Math.sqrt(stride)) / longest : 0;
}

/** The length of each face's vector difference a − b (vectors from `faceVectors`). */
export function faceDifference(a: Float64Array, b: Float64Array): Float64Array {
  const n = Math.floor(a.length / 3);
  const out = new Float64Array(n);
  for (let f = 0; f < n; f++) out[f] = Math.hypot(a[3 * f] - b[3 * f], a[3 * f + 1] - b[3 * f + 1], a[3 * f + 2] - b[3 * f + 2]);
  return out;
}

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);

/** Face colours from the plain surface (value 0) to `colour` (value ≥ limit). */
export function shadeFaces(values: Float64Array, limit: number, colour: string): Float32Array {
  const base = hex(SURFACE);
  const target = hex(colour);
  const out = new Float32Array(3 * values.length);
  for (let f = 0; f < values.length; f++) {
    const t = limit > 0 && Number.isFinite(values[f]) ? Math.min(1, values[f] / limit) : 0;
    const u = 0.85 * Math.sqrt(t);
    for (let c = 0; c < 3; c++) out[3 * f + c] = base[c] + (target[c] - base[c]) * u;
  }
  return out;
}

/** About `count` round tick values covering [lo, hi]. */
export function ticks(lo: number, hi: number, count = 5): number[] {
  if (!(hi > lo) || !Number.isFinite(lo) || !Number.isFinite(hi)) return [lo];
  const raw = (hi - lo) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9 * step; v += step) out.push(Math.abs(v) < 1e-12 * step ? 0 : v);
  return out;
}

/** A tick label: up to two decimals, trailing zeros dropped, true minus sign. */
export function tickLabel(v: number): string {
  const s = Math.abs(v) >= 100 ? v.toFixed(0) : String(Number(v.toFixed(2)));
  return s.replace('-', '−');
}
