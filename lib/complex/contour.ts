/**
 * Contour integrals along any path, by adaptive Gauss–Kronrod quadrature with an error estimate,
 * and winding numbers from angles alone. Residues come from elsewhere (series.ts), so the two
 * sides of the residue theorem are computed by unrelated means.
 */
import { abs, add, angleStep, cx, div, isFinite2, mul, scale, sub, TAU, ZERO, type Complex } from './arithmetic';
import type { At } from './find';

// Nodes and weights of the 7-point Gauss, 15-point Kronrod pair (QUADPACK's qk15).
const XK = [0.991455371120812639206854697526329, 0.949107912342758524526189684047851, 0.864864423359769072789712788640926, 0.741531185599394439863864773280788, 0.58608723546769113029414483825873, 0.405845151377397166906606412076961, 0.207784955007898467600689403773245, 0];
const WK = [0.022935322010529224963732008058970, 0.063092092629978553290700663189204, 0.104790010322250183839876322541518, 0.140653259715525918745189590510238, 0.16900472663926790282829543337929, 0.190350578064785409913256402421014, 0.204432940075298892414161999234649, 0.209482141084727828012999174891714];
const WG = [0, 0.129484966168869693270611432679082, 0, 0.27970539148927666790146777142378, 0, 0.381830050505118944950369775488975, 0, 0.417959183673469387755102040816327];

export interface Integral {
  value: Complex;
  /** Estimated absolute error. */
  error: number;
  /** False when the integrand could not be tamed: the path runs into a singularity, or oscillates too fast. */
  ok: boolean;
  evaluations: number;
}

/** ∫ g(t) dt over [a, b] for a complex-valued g of a real variable. */
export function integrateReal(g: (t: number) => Complex, a: number, b: number, tol = 1e-10, maxPieces = 400): Integral {
  let evaluations = 0;
  const rule = (lo: number, hi: number) => {
    const c = (lo + hi) / 2;
    const h = (hi - lo) / 2;
    let kr = 0;
    let ki = 0;
    let gr = 0;
    let gi = 0;
    let size = 0;
    for (let k = 0; k < 8; k++)
      for (const s of k === 7 ? [0] : [-1, 1]) {
        const v = g(c + s * h * XK[k]);
        evaluations++;
        kr += WK[k] * v.re;
        ki += WK[k] * v.im;
        gr += WG[k] * v.re;
        gi += WG[k] * v.im;
        size += WK[k] * abs(v);
      }
    const e = Math.hypot(kr - gr, ki - gi) * h;
    // QUADPACK's heuristic: the Kronrod value is far better than the difference suggests
    const scaled = size * h > 0 ? Math.min(e, size * h * (200 * (e / (size * h))) ** 1.5) : e;
    return { lo, hi, value: cx(kr * h, ki * h), error: Math.max(scaled, 5e-16 * size * h), finite: Number.isFinite(kr + ki) };
  };
  const pieces = [rule(a, b)];
  const total = () => pieces.reduce((s, p) => s + p.error, 0);
  while (pieces.length < maxPieces) {
    const sum = pieces.reduce((s, p) => add(s, p.value), ZERO);
    if (pieces.every((p) => p.finite) && total() <= Math.max(tol, 1e-13 * abs(sum))) break;
    let worst = 0;
    for (let k = 1; k < pieces.length; k++) if (!pieces[k].finite || (pieces[worst].finite && pieces[k].error > pieces[worst].error)) worst = k;
    const p = pieces[worst];
    if (p.hi - p.lo < 1e-12 * Math.max(1, Math.abs(p.lo))) break;
    const m = (p.lo + p.hi) / 2;
    pieces.splice(worst, 1, rule(p.lo, m), rule(m, p.hi));
  }
  const value = pieces.reduce((s, p) => add(s, p.value), ZERO);
  const error = total();
  return { value, error, ok: isFinite2(value) && Number.isFinite(error) && error <= Math.max(1e4 * tol, 1e-6 * abs(value)), evaluations };
}

/** ∫ f(z) dz along the straight segments joining the points in order (joined up at the end if `closed`). */
export function integratePath(f: At, path: readonly Complex[], { closed = false, tol = 1e-9 }: { closed?: boolean; tol?: number } = {}): Integral {
  let value = ZERO;
  let error = 0;
  let ok = true;
  let evaluations = 0;
  const n = closed ? path.length : path.length - 1;
  for (let k = 0; k < n; k++) {
    const a = path[k];
    const d = sub(path[(k + 1) % path.length], a);
    if (d.re === 0 && d.im === 0) continue;
    const part = integrateReal((t) => mul(f(a.re + t * d.re, a.im + t * d.im), d), 0, 1, tol / Math.max(1, n), 60);
    value = add(value, part.value);
    error += part.error;
    evaluations += part.evaluations;
    ok = ok && part.ok;
    if (evaluations > 200_000) return { value, error: Infinity, ok: false, evaluations };
  }
  // Huge pieces that cancel can each look accurate while their sum is not.
  return { value, error, ok: ok && isFinite2(value) && error <= 1e-4 * Math.max(1, abs(value)), evaluations };
}

/** How many times a closed polygon goes round p, anticlockwise positive; null when p is on it. */
export function windingNumber(path: readonly Complex[], p: Complex): number | null {
  let total = 0;
  for (let k = 0; k < path.length; k++) {
    const a = sub(path[k], p);
    const b = sub(path[(k + 1) % path.length], p);
    if (distanceToSegment(p, path[k], path[(k + 1) % path.length]) < 1e-12 * (1 + abs(p))) return null;
    total += angleStep(Math.atan2(a.im, a.re), Math.atan2(b.im, b.re));
  }
  return Math.round(total / TAU);
}

export function distanceToSegment(p: Complex, a: Complex, b: Complex): number {
  const d = sub(b, a);
  const l2 = d.re * d.re + d.im * d.im;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((p.re - a.re) * d.re + (p.im - a.im) * d.im) / l2)) : 0;
  return Math.hypot(p.re - a.re - t * d.re, p.im - a.im - t * d.im);
}

export function distanceToPath(p: Complex, path: readonly Complex[], closed = true): number {
  let best = Infinity;
  for (let k = 0; k < (closed ? path.length : path.length - 1); k++) best = Math.min(best, distanceToSegment(p, path[k], path[(k + 1) % path.length]));
  return best;
}

/** Total length of a path. */
function pathLength(path: readonly Complex[], closed = false): number {
  let s = 0;
  for (let k = 0; k < path.length - (closed ? 0 : 1); k++) s += abs(sub(path[(k + 1) % path.length], path[k]));
  return s;
}

/** n points evenly spaced by arc length along a path. */
export function resample(path: readonly Complex[], n: number, closed = false): Complex[] {
  const total = pathLength(path, closed);
  if (path.length < 2 || !(total > 0)) return path.slice();
  const out: Complex[] = [];
  const gap = total / (closed ? n : n - 1);
  let k = 0;
  let start = 0;
  let len = abs(sub(path[1], path[0]));
  for (let i = 0; i < n; i++) {
    const s = Math.min(i * gap, total);
    while (s > start + len + 1e-12 && k < path.length - (closed ? 1 : 2)) {
      start += len;
      k++;
      len = abs(sub(path[(k + 1) % path.length], path[k]));
    }
    const t = len > 0 ? Math.min(1, (s - start) / len) : 0;
    const a = path[k];
    const b = path[(k + 1) % path.length];
    out.push(cx(a.re + t * (b.re - a.re), a.im + t * (b.im - a.im)));
  }
  return out;
}

/** The integral divided by 2πi, which the residue theorem says is Σ winding × residue. */
export const overTwoPiI = (v: Complex): Complex => div(v, cx(0, TAU));
export const timesTwoPiI = (v: Complex): Complex => scale(cx(-v.im, v.re), TAU);
