/**
 * Parametric families of knots: torus knots T(p, q), with formulas for their invariants and the
 * braid whose closure they are (the Alexander polynomial is torusAlexander in ./satellite); pretzel
 * knots P(a₁, …, a_k) built as curves in space; and twist knots, the pretzel knots P(n, 1, 1). The
 * tests project the curves to diagrams and identify them in the KnotInfo table.
 */
import type { Vec3 } from './project';
import { fitCurves } from './curves';

const gcd = (a: number, b: number): number => {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
};

// ---------------------------------------------------------------------------
// Torus knots
// ---------------------------------------------------------------------------

/** Number of components of T(p, q). */
export const torusComponents = (p: number, q: number) => gcd(p, q) || 1;

/** Crossing number of the torus knot T(p, q), p, q ≥ 1 coprime: min(p(q − 1), q(p − 1)) (Murasugi). */
export const torusCrossingNumber = (p: number, q: number) => (Math.min(p, q) <= 1 ? 0 : Math.min(p * (q - 1), q * (p - 1)));

/** Genus of T(p, q), coprime: (p − 1)(q − 1)/2. */
export const torusGenus = (p: number, q: number) => ((p - 1) * (q - 1)) / 2;

/** T(p, q) is the closure of the braid (σ₁σ₂…σ_(p−1))^q on p strands. */
export function torusBraid(p: number, q: number): number[] {
  const out: number[] = [];
  for (let k = 0; k < q; k++) for (let i = 1; i < p; i++) out.push(i);
  return out;
}

// ---------------------------------------------------------------------------
// Pretzel knots
// ---------------------------------------------------------------------------

/**
 * The pretzel knot or link P(a₁, …, a_k): k columns of two strands, column i twisted through aᵢ half
 * turns (positive and negative twists turn opposite ways), joined in neighbouring pairs at the top
 * and bottom, with the outer strands of the first and last columns joined round the outside.
 */
export function pretzelCurve(a: readonly number[], samples = 18): Vec3[][] {
  const k = a.length;
  const w = 1.25;
  const delta = 0.36;
  const h = Math.max(0.9, 0.42 * Math.max(...a.map(Math.abs), 1));
  type End = string;
  const key = (top: boolean, i: number, side: 'L' | 'R'): End => `${top ? 't' : 'b'}${i}${side}`;
  const pieces = new Map<string, { a: End; b: End; pts: Vec3[] }>();
  const at = new Map<End, string[]>();
  const addPiece = (id: string, e1: End, e2: End, pts: Vec3[]) => {
    pieces.set(id, { a: e1, b: e2, pts });
    for (const e of [e1, e2]) at.set(e, [...(at.get(e) ?? []), id]);
  };
  a.forEach((ai, i) => {
    const x0 = (i - (k - 1) / 2) * w;
    const n = Math.max(2, samples * Math.max(1, Math.abs(ai)));
    for (const start of [Math.PI, 0]) {
      const pts: Vec3[] = [];
      for (let j = 0; j <= n; j++) {
        const u = j / n;
        const th = start + Math.PI * ai * u;
        pts.push([x0 + delta * Math.cos(th), -h + 2 * h * u, delta * Math.sin(th)]);
      }
      const endSide: 'L' | 'R' = Math.abs(Math.cos(start + Math.PI * ai) - -1) < 1e-9 ? 'L' : 'R';
      addPiece(`c${i}${start ? 'L' : 'R'}`, key(false, i, start ? 'L' : 'R'), key(true, i, endSide), pts);
    }
  });
  const arc = (from: Vec3, to: Vec3, lift: number, up: boolean): Vec3[] => {
    const m = 14;
    return Array.from({ length: m - 1 }, (_, j) => {
      const u = (j + 1) / m;
      const x = from[0] + (to[0] - from[0]) * u;
      const y = from[1] + (up ? 1 : -1) * lift * Math.sin(Math.PI * u);
      return [x, y, 0] as Vec3;
    });
  };
  const endPoint = (e: End): Vec3 => {
    for (const p of pieces.values()) {
      if (p.a === e) return p.pts[0];
      if (p.b === e) return p.pts[p.pts.length - 1];
    }
    throw new Error('missing end');
  };
  for (const top of [true, false]) {
    for (let i = 0; i + 1 < k; i++) {
      const e1 = key(top, i, 'R'), e2 = key(top, i + 1, 'L');
      addPiece(`${top ? 't' : 'b'}${i}`, e1, e2, arc(endPoint(e1), endPoint(e2), 0.45, top));
    }
    const e1 = key(top, 0, 'L'), e2 = key(top, k - 1, 'R');
    const p1 = endPoint(e1), p2 = endPoint(e2);
    // Round the outside: up (or down), across, and back.
    const lift = 0.9 + 0.1 * k;
    const outer: Vec3[] = [];
    const m = 24;
    for (let j = 1; j < m; j++) {
      const u = j / m;
      const ang = Math.PI * u;
      const cx = (p1[0] + p2[0]) / 2, rx = (p2[0] - p1[0]) / 2 + 0.5;
      outer.push([cx - rx * Math.cos(ang), p1[1] + (top ? 1 : -1) * lift * Math.sin(ang), 0]);
    }
    addPiece(`${top ? 't' : 'b'}o`, e1, e2, outer);
  }
  // Trace the closed curves.
  const used = new Set<string>();
  const curves: Vec3[][] = [];
  for (const id0 of pieces.keys()) {
    if (used.has(id0)) continue;
    const curve: Vec3[] = [];
    let id = id0;
    let from = pieces.get(id)!.a;
    while (!used.has(id)) {
      used.add(id);
      const p = pieces.get(id)!;
      const forward = p.a === from;
      const pts = forward ? p.pts : [...p.pts].reverse();
      curve.push(...pts.slice(0, -1));
      const to = forward ? p.b : p.a;
      const next = at.get(to)!.find((x) => x !== id);
      if (!next) break;
      id = next;
      from = to;
    }
    curves.push(curve);
  }
  return fitCurves(curves);
}

/** The twist knot with n half twists, as the pretzel knot P(n, 1, 1). */
export const twistKnotCurve = (n: number) => pretzelCurve([n, 1, 1]);

/** Determinant of the pretzel knot P(p, q, r): |pq + qr + rp|. */
export const pretzelDeterminant = (p: number, q: number, r: number) => Math.abs(p * q + q * r + r * p);
