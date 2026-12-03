import { compile2, diff, type Expr } from './expr';
import type { Fn2 } from './numeric';

/**
 * Critical points of a function of two variables: solve ∇f = 0 by Newton's
 * method from a grid of seeds, merge the duplicates, and classify each one
 * by the second-derivative test on the Hessian determinant
 * D = f_xx f_yy − f_xy². When D = 0 the test says nothing, so a probe looks
 * at f on a small circle round the point to see what kind of point it is.
 */

export interface Derivatives {
  f: Fn2;
  fx: Fn2;
  fy: Fn2;
  fxx: Fn2;
  fxy: Fn2;
  fyy: Fn2;
}

/** f with its first and second partial derivatives, differentiated symbolically and compiled. */
export function derivativesOf(e: Expr): Derivatives {
  const ex = diff(e, 'x');
  const ey = diff(e, 'y');
  return {
    f: compile2(e),
    fx: compile2(ex),
    fy: compile2(ey),
    fxx: compile2(diff(ex, 'x')),
    fxy: compile2(diff(ex, 'y')),
    fyy: compile2(diff(ey, 'y')),
  };
}

export type CriticalKind = 'max' | 'min' | 'saddle' | 'degenerate';
export type ProbeShape = 'max' | 'min' | 'saddle' | 'flat';

export interface CriticalPoint {
  x: number;
  y: number;
  value: number;
  fxx: number;
  fxy: number;
  fyy: number;
  /** the Hessian determinant f_xx f_yy − f_xy² */
  D: number;
  kind: CriticalKind;
  /** what f actually does near the point, from sampling a small circle */
  probe: ProbeShape;
}

/** The second-derivative test. `tol` is how close to zero D must be to count as zero. */
export function classify(D: number, fxx: number, fyy: number, tol = 1e-7): CriticalKind {
  if (Math.abs(D) <= tol) return 'degenerate';
  if (D < 0) return 'saddle';
  // D > 0 forces f_xx and f_yy to share a sign; use whichever is larger for robustness
  return (Math.abs(fxx) >= Math.abs(fyy) ? fxx : fyy) > 0 ? 'min' : 'max';
}

/**
 * Compare f on a circle of radius r round (x, y) with f(x, y): all higher
 * means a minimum, all lower a maximum, both a saddle.
 */
export function probeShape(f: Fn2, x: number, y: number, r: number, n = 96): ProbeShape {
  const f0 = f(x, y);
  let above = 0;
  let below = 0;
  const eps = 1e-14 * Math.max(1, Math.abs(f0));
  for (let i = 0; i < n; i++) {
    const t = (2 * Math.PI * (i + 0.5)) / n;
    const d = f(x + r * Math.cos(t), y + r * Math.sin(t)) - f0;
    if (d > eps) above++;
    else if (d < -eps) below++;
  }
  if (above && below) return 'saddle';
  if (above) return 'min';
  if (below) return 'max';
  return 'flat';
}

export interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/**
 * One Newton run on ∇f = 0. It stops when the steps become negligible (at a
 * degenerate critical point Newton only converges linearly, so a test on |∇f|
 * alone, which is then quadratically small, would stop it far too early).
 * Returns null if it fails to converge or wanders off.
 */
function newtonCritical(d: Derivatives, x: number, y: number, maxIter = 160): [number, number] | null {
  for (let k = 0; k < maxIter; k++) {
    const gx = d.fx(x, y);
    const gy = d.fy(x, y);
    if (!Number.isFinite(gx) || !Number.isFinite(gy)) return null;
    if (gx === 0 && gy === 0) return [x, y];
    const a = d.fxx(x, y);
    const b = d.fxy(x, y);
    const c = d.fyy(x, y);
    let det = a * c - b * b;
    let dx: number;
    let dy: number;
    if (Math.abs(det) > 1e-14 * (a * a + b * b + c * c + 1e-300)) {
      // solve H δ = −∇f
      dx = (-gx * c + gy * b) / det;
      dy = (-gy * a + gx * b) / det;
    } else {
      // singular Hessian: a regularised Gauss–Newton step (HᵀH + μI) δ = −Hᵀ∇f
      const mu = 1e-10 + 1e-6 * (a * a + b * b + c * c);
      const p = a * a + b * b + mu;
      const q = a * b + b * c;
      const s = b * b + c * c + mu;
      const rx = -(a * gx + b * gy);
      const ry = -(b * gx + c * gy);
      det = p * s - q * q;
      if (!(Math.abs(det) > 0)) return null;
      dx = (rx * s - ry * q) / det;
      dy = (ry * p - rx * q) / det;
    }
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return null;
    x += dx;
    y += dy;
    if (Math.abs(x) > 1e6 || Math.abs(y) > 1e6) return null;
    if (Math.hypot(dx, dy) < 1e-13 * (1 + Math.hypot(x, y))) break;
  }
  const g = Math.hypot(d.fx(x, y), d.fy(x, y));
  return g < 1e-7 ? [x, y] : null;
}

/**
 * All the critical points of f in `box` that Newton's method finds from a
 * `seeds × seeds` grid of starting points, merged and classified.
 */
export function findCriticalPoints2(d: Derivatives, box: Box, { seeds = 14, maxIter = 160 } = {}): CriticalPoint[] {
  const span = Math.max(box.x1 - box.x0, box.y1 - box.y0);
  const margin = 1e-6 * span;
  const found: [number, number][] = [];
  for (let j = 0; j < seeds; j++)
    for (let i = 0; i < seeds; i++) {
      // the small irrational offset keeps seeds off lines of symmetry, where the Hessian is often singular
      const sx = box.x0 + ((box.x1 - box.x0) * (i + 0.5 + 0.1234)) / (seeds + 0.25);
      const sy = box.y0 + ((box.y1 - box.y0) * (j + 0.5 + 0.0731)) / (seeds + 0.15);
      const p = newtonCritical(d, sx, sy, maxIter);
      if (!p) continue;
      const [x, y] = p;
      if (x < box.x0 - margin || x > box.x1 + margin || y < box.y0 - margin || y > box.y1 + margin) continue;
      if (found.some(([u, v]) => Math.hypot(u - x, v - y) < 1e-4 * span)) continue;
      found.push([x, y]);
    }
  return found.map(([x, y]) => criticalPointAt(d, x, y, 0.02 * span));
}

/** Classify the critical point (x, y); `probeRadius` is the circle used when D = 0. */
function criticalPointAt(d: Derivatives, x: number, y: number, probeRadius: number): CriticalPoint {
  const fxx = d.fxx(x, y);
  const fxy = d.fxy(x, y);
  const fyy = d.fyy(x, y);
  const D = fxx * fyy - fxy * fxy;
  return {
    x,
    y,
    value: d.f(x, y),
    fxx,
    fxy,
    fyy,
    D,
    kind: classify(D, fxx, fyy),
    probe: probeShape(d.f, x, y, probeRadius),
  };
}

/**
 * The quadratic approximation at a critical point,
 * Q(x, y) = f(a, b) + ½ (f_xx Δx² + 2 f_xy Δx Δy + f_yy Δy²).
 */
export function quadraticAt(p: CriticalPoint): Fn2 {
  return (x, y) => {
    const dx = x - p.x;
    const dy = y - p.y;
    return p.value + 0.5 * (p.fxx * dx * dx + 2 * p.fxy * dx * dy + p.fyy * dy * dy);
  };
}

/** Eigenvalues of the Hessian, largest first: the principal curvatures of the quadric. */
export function hessianEigen(fxx: number, fxy: number, fyy: number): [number, number] {
  const m = (fxx + fyy) / 2;
  const r = Math.hypot((fxx - fyy) / 2, fxy);
  return [m + r, m - r];
}
