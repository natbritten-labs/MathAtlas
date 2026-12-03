/**
 * Rational functions given by their zeros and poles,
 *
 *   f(z) = c · Π (z − aᵢ)^mᵢ / Π (z − bⱼ)^nⱼ,
 *
 * and the contour tools that go with them: the winding number of a closed
 * polygon about a point, the winding number of the image curve f(γ) about 0
 * (found by tracking arg f along the curve), residues at poles of any order,
 * and numerical contour integration of f along a closed polygon.
 *
 * Paths are closed polygons: the last vertex joins back to the first. Cauchy's
 * theorem and the residue theorem hold for polygons exactly as for smooth
 * curves, so a polygon is a genuine contour, not an approximation of one.
 */

import type { Complex } from './arithmetic';

interface RationalRoot {
  re: number;
  im: number;
  /** Multiplicity (order), a positive integer. */
  order: number;
}

export interface RationalFunction {
  gain: Complex;
  zeros: RationalRoot[];
  poles: RationalRoot[];
}

const TAU = 2 * Math.PI;

function mul(a: Complex, b: Complex): Complex {
  return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
}

function inv(a: Complex): Complex {
  const d = a.re * a.re + a.im * a.im;
  return { re: a.re / d, im: -a.im / d };
}

/** f(z), evaluated in log-polar form so large products do not overflow. Returns ∞ at a pole. */
export function evaluateRational(f: RationalFunction, z: Complex): Complex {
  let logMod = Math.log(Math.hypot(f.gain.re, f.gain.im));
  let phase = Math.atan2(f.gain.im, f.gain.re);
  let zeroHits = 0;
  let poleHits = 0;
  for (const a of f.zeros) {
    const dx = z.re - a.re;
    const dy = z.im - a.im;
    const r = Math.hypot(dx, dy);
    if (r === 0) {
      zeroHits += a.order;
      continue;
    }
    logMod += a.order * Math.log(r);
    phase += a.order * Math.atan2(dy, dx);
  }
  for (const b of f.poles) {
    const dx = z.re - b.re;
    const dy = z.im - b.im;
    const r = Math.hypot(dx, dy);
    if (r === 0) {
      poleHits += b.order;
      continue;
    }
    logMod -= b.order * Math.log(r);
    phase -= b.order * Math.atan2(dy, dx);
  }
  if (zeroHits > poleHits) return { re: 0, im: 0 };
  if (poleHits > zeroHits) return { re: Infinity, im: Infinity };
  const mod = Math.exp(logMod);
  return { re: mod * Math.cos(phase), im: mod * Math.sin(phase) };
}

/** Distance from p to the segment ab. */
function distanceToSegment(p: Complex, a: Complex, b: Complex): number {
  const vx = b.re - a.re;
  const vy = b.im - a.im;
  const len2 = vx * vx + vy * vy;
  let t = len2 === 0 ? 0 : ((p.re - a.re) * vx + (p.im - a.im) * vy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.re - (a.re + t * vx), p.im - (a.im + t * vy));
}

/** Smallest distance from p to the closed polygon. */
export function distanceToPath(path: Complex[], p: Complex): number {
  let best = Infinity;
  for (let k = 0; k < path.length; k++) {
    best = Math.min(best, distanceToSegment(p, path[k], path[(k + 1) % path.length]));
  }
  return best;
}

/**
 * Winding number of the closed polygon about p: the total angle the polygon
 * sweeps out as seen from p, divided by 2π. Returns null when p lies within
 * `tolerance` of the polygon, where the winding number is undefined.
 */
export function pathWindingNumber(path: Complex[], p: Complex, tolerance = 1e-9): number | null {
  if (path.length < 3 || distanceToPath(path, p) <= tolerance) return null;
  let total = 0;
  for (let k = 0; k < path.length; k++) {
    const a = path[k];
    const b = path[(k + 1) % path.length];
    const ax = a.re - p.re;
    const ay = a.im - p.im;
    const bx = b.re - p.re;
    const by = b.im - p.im;
    total += Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
  }
  return Math.round(total / TAU);
}

export interface ImageWinding {
  /** Total change of arg f along the curve, divided by 2π. Null if the curve hits a zero or pole. */
  winding: number | null;
  /** The refined sample points on γ (closed: the first point is not repeated). */
  points: Complex[];
  /** f at each sample point. */
  values: Complex[];
}

/**
 * Winding number of f(γ) about 0, found by walking along γ and adding up the
 * small changes in arg f between consecutive samples. Each segment is
 * subdivided until arg f provably turns by less than one radian across every
 * piece (the turn of each factor (z − r)^m is at most m·L/d for a piece of
 * length L at distance d from r), so no full turn can hide between samples.
 */
export function imageWinding(
  f: RationalFunction,
  path: Complex[],
  options: { tolerance?: number; maxSamples?: number } = {},
): ImageWinding {
  const tolerance = options.tolerance ?? 1e-9;
  const maxSamples = options.maxSamples ?? 50000;
  const roots = [...f.zeros, ...f.poles];
  const points: Complex[] = [];
  const values: Complex[] = [];
  if (path.length < 3) return { winding: null, points, values };

  let failed = false;
  const needsSplit = (a: Complex, b: Complex) => {
    const len = Math.hypot(b.re - a.re, b.im - a.im);
    let turn = 0;
    for (const r of roots) {
      const d = distanceToSegment(r, a, b);
      if (d <= tolerance) {
        failed = true;
        return false;
      }
      turn += (r.order * len) / d;
    }
    return turn > 1;
  };

  const walk = (a: Complex, b: Complex, depth: number) => {
    if (failed) return;
    if (depth < 48 && needsSplit(a, b) && points.length < maxSamples) {
      const m = { re: (a.re + b.re) / 2, im: (a.im + b.im) / 2 };
      walk(a, m, depth + 1);
      walk(m, b, depth + 1);
      return;
    }
    points.push(a);
    values.push(evaluateRational(f, a));
  };

  for (let k = 0; k < path.length && !failed; k++) {
    walk(path[k], path[(k + 1) % path.length], 0);
  }
  if (failed || points.length >= maxSamples) return { winding: null, points, values };

  let total = 0;
  for (let k = 0; k < values.length; k++) {
    const u = values[k];
    const v = values[(k + 1) % values.length];
    // arg(v / u) = atan2(Im(v·ū), Re(v·ū))
    total += Math.atan2(v.im * u.re - v.re * u.im, v.re * u.re + v.im * u.im);
  }
  return { winding: total / TAU, points, values };
}

/** Merge coincident roots and cancel zeros against poles at the same point. */
function normalized(f: RationalFunction, tolerance = 1e-12): RationalFunction {
  const merge = (roots: RationalRoot[]) => {
    const out: RationalRoot[] = [];
    for (const r of roots) {
      const same = out.find((o) => Math.hypot(o.re - r.re, o.im - r.im) <= tolerance);
      if (same) same.order += r.order;
      else out.push({ ...r });
    }
    return out;
  };
  const zeros = merge(f.zeros);
  const poles = merge(f.poles);
  for (const p of poles) {
    const z = zeros.find((o) => Math.hypot(o.re - p.re, o.im - p.im) <= tolerance);
    if (!z) continue;
    const cancel = Math.min(z.order, p.order);
    z.order -= cancel;
    p.order -= cancel;
  }
  return {
    gain: f.gain,
    zeros: zeros.filter((r) => r.order > 0),
    poles: poles.filter((r) => r.order > 0),
  };
}

/** Product of two power series in h, truncated after `terms` coefficients. */
function seriesMul(a: Complex[], b: Complex[], terms: number): Complex[] {
  const out: Complex[] = Array.from({ length: terms }, () => ({ re: 0, im: 0 }));
  for (let i = 0; i < terms; i++) {
    for (let j = 0; j + i < terms; j++) {
      const p = mul(a[i], b[j]);
      out[i + j].re += p.re;
      out[i + j].im += p.im;
    }
  }
  return out;
}

/**
 * Residue of f at the point b, which should be one of f's poles; returns 0
 * if f is analytic there. For a pole of order n, write f(z) = g(z)/(z − b)ⁿ
 * with g analytic at b; the residue is the coefficient of hⁿ⁻¹ in the Taylor
 * series of g(b + h). Each factor of g has a closed-form series:
 * (d + h)^k = Σ C(k, j) d^(k−j) h^j, and (d + h)^(−k) = Σ C(−k, j) d^(−k−j) h^j.
 */
export function residueAt(f: RationalFunction, b: Complex, tolerance = 1e-12): Complex {
  const g = normalized(f, tolerance);
  const pole = g.poles.find((p) => Math.hypot(p.re - b.re, p.im - b.im) <= tolerance);
  if (!pole) return { re: 0, im: 0 };
  const n = pole.order;
  let series: Complex[] = Array.from({ length: n }, (_, j) => (j === 0 ? g.gain : { re: 0, im: 0 }));

  const factorSeries = (root: Complex, power: number): Complex[] => {
    // Series in h of (b + h − root)^power = (d + h)^power, d = b − root.
    const d = { re: pole.re - root.re, im: pole.im - root.im };
    const coeffs: Complex[] = [];
    let binom = 1; // C(power, j)
    for (let j = 0; j < n; j++) {
      if (j > 0) binom = (binom * (power - (j - 1))) / j;
      if (binom === 0) {
        coeffs.push({ re: 0, im: 0 });
        continue;
      }
      // d^(power − j): d may be 0 only for zeros merged at the pole, which normalization removes.
      const exponent = power - j;
      let dp: Complex = { re: 1, im: 0 };
      const base = exponent >= 0 ? d : inv(d);
      for (let e = 0; e < Math.abs(exponent); e++) dp = mul(dp, base);
      coeffs.push({ re: binom * dp.re, im: binom * dp.im });
    }
    return coeffs;
  };

  for (const z of g.zeros) series = seriesMul(series, factorSeries(z, z.order), n);
  for (const p of g.poles) {
    if (p === pole) continue;
    series = seriesMul(series, factorSeries(p, -p.order), n);
  }
  return series[n - 1];
}

const GAUSS_NODES = [
  -0.9602898564975363, -0.7966664774136267, -0.525532409916329, -0.1834346424956498,
  0.1834346424956498, 0.525532409916329, 0.7966664774136267, 0.9602898564975363,
];
const GAUSS_WEIGHTS = [
  0.1012285362903763, 0.2223810344533745, 0.3137066458778873, 0.362683783378362,
  0.362683783378362, 0.3137066458778873, 0.2223810344533745, 0.1012285362903763,
];

/**
 * ∮ f(z) dz along the closed polygon, by 8-point Gauss–Legendre on each edge,
 * splitting edges near poles until every piece is shorter than half its
 * distance to the nearest pole. Returns null if the polygon passes through a pole.
 */
export function contourIntegral(
  f: RationalFunction,
  path: Complex[],
  tolerance = 1e-9,
): Complex | null {
  if (path.length < 3) return null;
  let re = 0;
  let im = 0;
  let failed = false;

  const piece = (a: Complex, b: Complex, depth: number) => {
    if (failed) return;
    const len = Math.hypot(b.re - a.re, b.im - a.im);
    let d = Infinity;
    for (const p of f.poles) d = Math.min(d, distanceToSegment(p, a, b));
    if (d <= tolerance) {
      failed = true;
      return;
    }
    if (len > d / 2 && depth < 60) {
      const m = { re: (a.re + b.re) / 2, im: (a.im + b.im) / 2 };
      piece(a, m, depth + 1);
      piece(m, b, depth + 1);
      return;
    }
    const half = { re: (b.re - a.re) / 2, im: (b.im - a.im) / 2 };
    const mid = { re: (a.re + b.re) / 2, im: (a.im + b.im) / 2 };
    let sre = 0;
    let sim = 0;
    for (let k = 0; k < GAUSS_NODES.length; k++) {
      const z = { re: mid.re + GAUSS_NODES[k] * half.re, im: mid.im + GAUSS_NODES[k] * half.im };
      const v = evaluateRational(f, z);
      sre += GAUSS_WEIGHTS[k] * v.re;
      sim += GAUSS_WEIGHTS[k] * v.im;
    }
    // ∫ f dz over the piece = (Σ wₖ f(zₖ)) · (b − a)/2
    re += sre * half.re - sim * half.im;
    im += sre * half.im + sim * half.re;
  };

  for (let k = 0; k < path.length && !failed; k++) piece(path[k], path[(k + 1) % path.length], 0);
  return failed ? null : { re, im };
}

/** A circle of radius r about c as a counterclockwise polygon with n vertices. */
export function circlePath(c: Complex, r: number, n = 256): Complex[] {
  return Array.from({ length: n }, (_, k) => ({
    re: c.re + r * Math.cos((TAU * k) / n),
    im: c.im + r * Math.sin((TAU * k) / n),
  }));
}
