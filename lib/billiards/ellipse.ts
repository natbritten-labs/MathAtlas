/**
 * Billiards in an ellipse x²/a² + y²/b² = 1 (a ≥ b), the one table everyone
 * agrees is completely orderly.
 *
 * Every chord of a trajectory is tangent to the same confocal conic
 *   x²/(a² − λ) + y²/(b² − λ) = 1,
 * its caustic. For 0 < λ < b² the caustic is a smaller ellipse and the ball
 * circles round it; for b² < λ < a² it is a hyperbola and the ball crosses the
 * segment between the foci on every pass. λ is conserved, which is why the
 * phase portrait is made of curves rather than spray.
 *
 * Poncelet's porism falls out: if a trajectory tangent to a caustic closes
 * after q bounces, every trajectory tangent to that caustic closes after q
 * bounces, wherever it starts.
 */

import type { Vec } from './table';

/** The confocal parameter λ of the line through p in direction d. */
export function causticParameter(a: number, b: number, p: Vec, d: Vec): number {
  const l = Math.hypot(d.x, d.y);
  // unit normal n and offset c of the line n·x = c
  const nx = -d.y / l;
  const ny = d.x / l;
  const c = nx * p.x + ny * p.y;
  return a * a * nx * nx + b * b * ny * ny - c * c;
}

export type CausticKind = 'ellipse' | 'hyperbola' | 'focal';

export function causticKind(a: number, b: number, lambda: number): CausticKind {
  const tol = 1e-9 * a * a;
  if (Math.abs(lambda - b * b) < tol) return 'focal';
  return lambda < b * b ? 'ellipse' : 'hyperbola';
}

/** Semi-axes of the confocal conic with parameter λ (the second is imaginary for a hyperbola, returned as its magnitude). */
export function causticAxes(a: number, b: number, lambda: number): { ax: number; ay: number } {
  return { ax: Math.sqrt(Math.max(0, a * a - lambda)), ay: Math.sqrt(Math.abs(b * b - lambda)) };
}

export function foci(a: number, b: number): [Vec, Vec] {
  const c = Math.sqrt(Math.max(0, a * a - b * b));
  return [
    { x: -c, y: 0 },
    { x: c, y: 0 },
  ];
}

/**
 * The anticlockwise direction leaving the boundary point at parameter φ along
 * a chord tangent to the elliptical caustic λ (0 < λ < b²).
 */
function tangentDirection(a: number, b: number, lambda: number, phi: number): Vec {
  const P = { x: a * Math.cos(phi), y: b * Math.sin(phi) };
  const A = a * a - lambda;
  const B = b * b - lambda;
  // Normals n = (cos α, sin α) with (n·P)² = A cos²α + B sin²α; in t = tan α:
  // (Py² − B) t² + 2 Px Py t + (Px² − A) = 0.
  const qa = P.y * P.y - B;
  const qb = 2 * P.x * P.y;
  const qc = P.x * P.x - A;
  const normals: Vec[] = [];
  if (Math.abs(qa) < 1e-14) {
    normals.push({ x: 0, y: 1 });
    if (Math.abs(qb) > 1e-14) {
      const t = -qc / qb;
      normals.push({ x: 1, y: t });
    }
  } else {
    const disc = Math.max(0, qb * qb - 4 * qa * qc);
    for (const t of [(-qb - Math.sqrt(disc)) / (2 * qa), (-qb + Math.sqrt(disc)) / (2 * qa)])
      normals.push({ x: 1, y: t });
  }
  const inward = { x: -P.x / (a * a), y: -P.y / (b * b) };
  for (const n of normals) {
    let d = { x: -n.y, y: n.x };
    if (d.x * inward.x + d.y * inward.y < 0) d = { x: -d.x, y: -d.y };
    if (P.x * d.y - P.y * d.x > 0) {
      const l = Math.hypot(d.x, d.y);
      return { x: d.x / l, y: d.y / l };
    }
  }
  // Degenerate: fall back to the tangent of the table.
  const t = { x: -a * Math.sin(phi), y: b * Math.cos(phi) };
  const l = Math.hypot(t.x, t.y);
  return { x: t.x / l, y: t.y / l };
}

/** Next boundary point along a chord from P in direction d, and the reflected direction. */
function ellipseBounce(a: number, b: number, P: Vec, d: Vec): { point: Vec; dir: Vec } {
  // P is on the ellipse, so the quadratic has a root at t = 0; the other is the far end.
  const A = (d.x * d.x) / (a * a) + (d.y * d.y) / (b * b);
  const B = 2 * ((P.x * d.x) / (a * a) + (P.y * d.y) / (b * b));
  const t = -B / A;
  const Q = { x: P.x + t * d.x, y: P.y + t * d.y };
  const n = { x: Q.x / (a * a), y: Q.y / (b * b) };
  const k = (2 * (d.x * n.x + d.y * n.y)) / (n.x * n.x + n.y * n.y);
  const r = { x: d.x - k * n.x, y: d.y - k * n.y };
  const l = Math.hypot(r.x, r.y);
  return { point: Q, dir: { x: r.x / l, y: r.y / l } };
}

/** The q bounce points of the trajectory from φ tangent to caustic λ, starting point included. */
export function causticOrbit(a: number, b: number, lambda: number, phi: number, q: number): Vec[] {
  let P = { x: a * Math.cos(phi), y: b * Math.sin(phi) };
  let d = tangentDirection(a, b, lambda, phi);
  const pts = [P];
  for (let i = 0; i < q; i++) {
    const next = ellipseBounce(a, b, P, d);
    P = next.point;
    d = next.dir;
    pts.push(P);
  }
  return pts;
}

/** Total anticlockwise angle swept about the centre by q chords. */
function sweptAngle(pts: Vec[]): number {
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    let step = Math.atan2(pts[i].y, pts[i].x) - Math.atan2(pts[i - 1].y, pts[i - 1].x);
    while (step < 0) step += 2 * Math.PI;
    while (step >= 2 * Math.PI) step -= 2 * Math.PI;
    total += step;
  }
  return total;
}

/**
 * The elliptical caustic whose trajectories close after q bounces while
 * winding p times round the centre (0 < p/q < 1/2). Found by bisection: the
 * winding grows steadily as the caustic shrinks from the table toward the
 * segment between the foci.
 */
export function periodicCaustic(a: number, b: number, p: number, q: number): number {
  let lo = 0;
  let hi = b * b;
  const target = 2 * Math.PI * p;
  for (let k = 0; k < 80; k++) {
    const mid = (lo + hi) / 2;
    if (sweptAngle(causticOrbit(a, b, mid, 0, q)) < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Rotation number of the caustic λ: average fraction of a turn per bounce. */
export function rotationNumber(a: number, b: number, lambda: number, bounces = 400): number {
  return sweptAngle(causticOrbit(a, b, lambda, 0.1, bounces)) / (2 * Math.PI * bounces);
}
