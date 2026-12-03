/**
 * Hodge loci for products of elliptic curves: where an integer class stays of type (1, 1).
 *
 * On E₁ × E₂ (lattices ℤ + ℤτ₁ and ℤ + ℤτ₂) the integer class with coefficients n = (n₀₀, n₀₁, n₁₀, n₁₁)
 * is a Hodge class exactly when n₀₀ + n₀₁τ₂ + n₁₀τ₁ + n₁₁τ₁τ₂ = 0 (`pairing` in `lattice.ts`). Its
 * residual |pairing| / |n| measures how far it is from being one. This file follows that residual as
 * the lattices move:
 *
 *  - along a path of τ for E_τ × E_τ (both factors the same curve). There the diagonal class
 *    (0, 1, −1, 0) is a Hodge class for every τ, and the classes independent of it depend only on
 *    A = n₀₀, B = n₀₁ + n₁₀, C = n₁₁: they vanish where Cτ² + Bτ + A = 0, at the CM points. A sampled
 *    scan of the smallest residual over small classes (not multiples of the diagonal), refined by a
 *    golden-section search, finds the dips where the path crosses such a point.
 *  - on the slice τ₁ = i·y₁, τ₂ = i·y₂ (y₁, y₂ > 0). The pairing becomes (n₀₀ − n₁₁y₁y₂) +
 *    i(n₀₁y₂ + n₁₀y₁), so its vanishing splits into n₀₀ = n₁₁·y₁y₂ and n₀₁y₂ = −n₁₀y₁. The Hodge locus
 *    in the slice is the hyperbolas y₁y₂ = r and the rays y₂ = q·y₁ for positive rationals r, q, meeting
 *    at the CM points where both hold. Rationals are exact pairs of integers.
 */
import {
  cabs,
  cx,
  exactHomRank,
  gcd,
  neronSeveriRank,
  normaliseQuadratic,
  pairing,
  quadraticToComplex,
  type Complex,
  type Quadratic,
} from './lattice';

export type ClassVector = [number, number, number, number];

/** The diagonal Δ ⊂ E × E: relation τ₂ − τ₁ = 0. */
export const DIAGONAL: ClassVector = [0, 1, -1, 0];
/** The graph of multiplication by i on E_i: relation 1 + τ₁τ₂ = 0. */
export const GRAPH_OF_I: ClassVector = [1, 0, 0, 1];

/** |pairing(n, τ₁, τ₂)| / |n|: zero exactly when n is a Hodge class; null for the zero vector. */
export function classResidual(n: ClassVector, tau1: Complex, tau2: Complex): number | null {
  const size = Math.hypot(...n);
  if (!(size > 0)) return null;
  return cabs(pairing(n, tau1, tau2)) / size;
}

// ---------------------------------------------------------------- paths of τ

/** A path of τ in the upper half-plane: a straight segment, or an arc of the unit circle (angles in radians). */
export type TauPath = { kind: 'segment'; from: Complex; to: Complex } | { kind: 'arc'; from: number; to: number };

export const PRESET_PATHS = {
  /** Re τ = 0 from 0.6i to 2.4i */
  vertical: { kind: 'segment', from: cx(0, 0.6), to: cx(0, 2.4) } as TauPath,
  /** the unit circle from i to e^{2πi/3} */
  arc: { kind: 'arc', from: Math.PI / 2, to: (2 * Math.PI) / 3 } as TauPath,
};

/** The point of the path at parameter t ∈ [0, 1] (clamped). */
export function pathPoint(path: TauPath, t: number): Complex {
  const s = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
  if (path.kind === 'segment') return cx(path.from.re + s * (path.to.re - path.from.re), path.from.im + s * (path.to.im - path.from.im));
  const a = path.from + s * (path.to - path.from);
  return cx(Math.cos(a), Math.sin(a));
}

/** The parameter of the point of the path nearest to z (by sampling, then refining). */
export function nearestPathParameter(path: TauPath, z: Complex): number {
  const d = (t: number) => {
    const p = pathPoint(path, t);
    return Math.hypot(p.re - z.re, p.im - z.im);
  };
  let best = 0;
  for (let k = 0; k <= 200; k++) if (d(k / 200) < d(best)) best = k / 200;
  return goldenMinimum(d, Math.max(0, best - 0.005), Math.min(1, best + 0.005)).t;
}

/** Golden-section search for a minimum of f on [lo, hi]. */
function goldenMinimum(f: (t: number) => number, lo: number, hi: number, iterations = 90): { t: number; value: number } {
  const g = (Math.sqrt(5) - 1) / 2;
  let a = lo;
  let b = hi;
  let c = b - g * (b - a);
  let d = a + g * (b - a);
  let fc = f(c);
  let fd = f(d);
  for (let i = 0; i < iterations && b - a > 1e-17; i++) {
    if (fc < fd) {
      b = d;
      d = c;
      fd = fc;
      c = b - g * (b - a);
      fc = f(c);
    } else {
      a = c;
      c = d;
      fc = fd;
      d = a + g * (b - a);
      fd = f(d);
    }
  }
  const candidates = [a, b, c, d, lo, hi];
  let t = candidates[0];
  for (const x of candidates) if (f(x) < f(t)) t = x;
  return { t, value: f(t) };
}

// ---------------------------------------------------------------- E_τ × E_τ

export interface ExtraRelation {
  coefficients: ClassVector;
  residual: number;
}

/**
 * The smallest residual on E_τ × E_τ over the classes not in the span of the diagonal (which is always a
 * Hodge class there). Modulo the diagonal a class only matters through A = n₀₀, B = n₀₁ + n₁₀,
 * C = n₁₁, so the search runs over the representatives (A, B, 0, C) with |A|, |B|, |C| ≤ `bound`, and
 * the residual is |A + Bτ + Cτ²| / |(A, B, C)|. It dips to rounding level exactly where τ is a CM point
 * with a small equation. A numerical search: it cannot show that no relation with larger coefficients
 * exists.
 */
export function nearestExtraRelation(tau: Complex, bound = 4): ExtraRelation {
  let best: ExtraRelation = { coefficients: GRAPH_OF_I, residual: Infinity };
  const b = Math.max(1, Math.floor(bound));
  const re2 = tau.re * tau.re - tau.im * tau.im;
  const im2 = 2 * tau.re * tau.im;
  for (let A = -b; A <= b; A++)
    for (let B = -b; B <= b; B++)
      for (let C = -b; C <= b; C++) {
        if (A === 0 && B === 0 && C === 0) continue;
        const first = A !== 0 ? A : B !== 0 ? B : C;
        if (first < 0) continue;
        const re = A + B * tau.re + C * re2;
        const im = B * tau.im + C * im2;
        const residual = Math.hypot(re, im) / Math.hypot(A, B, C);
        if (residual < best.residual) best = { coefficients: [A, B, 0, C], residual };
      }
  return best;
}

/**
 * The CM point that a class n describes on E_τ × E_τ: the root in the upper half-plane of
 * Cτ² + Bτ + A = 0 with A = n₀₀, B = n₀₁ + n₁₀, C = n₁₁, as an exact quadratic number, or null when
 * there is no such root (C = 0, or a non-negative discriminant).
 */
export function cmPointOf(n: ClassVector): Quadratic | null {
  let A = n[0];
  let B = n[1] + n[2];
  let C = n[3];
  if (C === 0) return null;
  if (C < 0) {
    A = -A;
    B = -B;
    C = -C;
  }
  const D = 4 * A * C - B * B;
  if (D <= 0) return null;
  // τ = (−B + √−D) / (2C), with the common factor of a, b, c removed.
  const q = normaliseQuadratic({ a: -B, b: 1, c: 2 * C, D });
  const g = gcd(gcd(q.a, q.b), q.c) || 1;
  return { a: q.a / g || 0, b: q.b / g, c: q.c / g, D: q.D };
}

/** The Néron–Severi rank of E_τ × E_τ at a CM point, computed exactly in the quadratic field (always 4). */
export function exactRankAtCM(q: Quadratic): number {
  return neronSeveriRank(exactHomRank(q, q));
}

export interface PathSample {
  t: number;
  tau: Complex;
  /** residual of each tracked class, in the order given */
  classes: number[];
  /** the nearest extra relation's residual */
  nearest: number;
}

/** Residuals of the tracked classes and of the nearest extra relation at `samples` + 1 even steps along the path. */
export function samplePath(path: TauPath, tracked: ClassVector[], samples = 240, bound = 4): PathSample[] {
  const out: PathSample[] = [];
  const count = Math.max(2, Math.floor(samples));
  for (let k = 0; k <= count; k++) {
    const t = k / count;
    const tau = pathPoint(path, t);
    const classes = tracked.map((n) => classResidual(n, tau, tau) ?? NaN);
    out.push({ t, tau, classes, nearest: nearestExtraRelation(tau, bound).residual });
  }
  return out;
}

export interface Dip {
  t: number;
  tau: Complex;
  coefficients: ClassVector;
  /** residual at the refined point: rounding level when the path really crosses the CM point */
  residual: number;
  /** the CM point as an exact quadratic number */
  exact: Quadratic;
}

/** Below this the refined residual counts as zero: the path crosses the CM point. */
const DIP_TOLERANCE = 1e-12;

/**
 * The points where the path crosses a CM point with a small equation: local minima of the sampled
 * nearest-relation residual, refined by golden section on the class found there. Only minima whose
 * refined residual falls below DIP_TOLERANCE are kept, sorted by t.
 */
export function findDips(path: TauPath, samples: PathSample[], bound = 4): Dip[] {
  const dips: Dip[] = [];
  for (let k = 0; k < samples.length; k++) {
    const here = samples[k].nearest;
    const prev = k > 0 ? samples[k - 1].nearest : Infinity;
    const next = k < samples.length - 1 ? samples[k + 1].nearest : Infinity;
    if (!(here <= prev && here <= next && here < 0.05)) continue;
    const lo = samples[Math.max(0, k - 1)].t;
    const hi = samples[Math.min(samples.length - 1, k + 1)].t;
    // The class at the sample may differ from the one vanishing nearby; try those at the neighbours too.
    const tried = new Set<string>();
    for (const j of [k - 1, k, k + 1]) {
      if (j < 0 || j >= samples.length) continue;
      const n = nearestExtraRelation(samples[j].tau, bound).coefficients;
      if (tried.has(n.join())) continue;
      tried.add(n.join());
      const f = (t: number) => {
        const tau = pathPoint(path, t);
        return classResidual(n, tau, tau) ?? Infinity;
      };
      const { t, value } = goldenMinimum(f, lo, hi);
      const reduced = primitive(n);
      const exact = cmPointOf(reduced);
      if (value < DIP_TOLERANCE && exact) {
        if (!dips.some((d) => Math.abs(d.t - t) < 1e-6 || Math.hypot(d.tau.re - pathPoint(path, t).re, d.tau.im - pathPoint(path, t).im) < 1e-9)) dips.push({ t, tau: pathPoint(path, t), coefficients: reduced, residual: value, exact });
      }
    }
  }
  return dips.sort((a, b) => a.t - b.t);
}

/** Divide an integer vector by the gcd of its entries. */
function primitive(n: ClassVector): ClassVector {
  const g = n.reduce((acc, x) => gcd(acc, x), 0) || 1;
  return n.map((x) => x / g || 0) as ClassVector;
}

/**
 * The CM points with equations Cτ² + Bτ + A = 0 and |A|, |B|, |C| ≤ bound (the ones
 * `nearestExtraRelation` can find), inside the box |Re τ| ≤ xMax, 0 < Im τ ≤ yMax, without repeats.
 */
export function smallCMPoints(bound: number, xMax: number, yMax: number): { tau: Complex; exact: Quadratic }[] {
  const out: { tau: Complex; exact: Quadratic }[] = [];
  for (let C = 1; C <= bound; C++)
    for (let A = 1; A <= bound; A++)
      for (let B = -bound; B <= bound; B++) {
        const exact = cmPointOf([A, B, 0, C]);
        if (!exact) continue;
        const tau = quadraticToComplex(exact);
        if (Math.abs(tau.re) > xMax || tau.im > yMax) continue;
        if (out.some((p) => Math.hypot(p.tau.re - tau.re, p.tau.im - tau.im) < 1e-9)) continue;
        out.push({ tau, exact });
      }
  return out;
}

// ---------------------------------------------------------------- the slice τ₁ = i·y₁, τ₂ = i·y₂

/** A positive rational p/q in lowest terms. */
export interface Rational {
  p: number;
  q: number;
}

export const ratValue = (r: Rational) => r.p / r.q;
/** The height of p/q in lowest terms: max(p, q). */
export const ratHeight = (r: Rational) => Math.max(Math.abs(r.p), Math.abs(r.q));

/** The positive rationals p/q in lowest terms of height at most H with value in [lo, hi], sorted by height then value. */
export function rationalsUpTo(H: number, lo: number, hi: number): Rational[] {
  const out: Rational[] = [];
  const h = Math.floor(H);
  for (let q = 1; q <= h; q++)
    for (let p = 1; p <= h; p++) {
      if (gcd(p, q) !== 1) continue;
      const v = p / q;
      if (v < lo - 1e-12 || v > hi + 1e-12) continue;
      out.push({ p, q });
    }
  return out.sort((a, b) => ratHeight(a) - ratHeight(b) || ratValue(a) - ratValue(b));
}

export interface SliceSquare {
  min: number;
  max: number;
}

export const SLICE: SliceSquare = { min: 0.5, max: 3 };

export interface SliceCurves {
  /** rays y₂ = q·y₁ meeting the square */
  rays: Rational[];
  /** hyperbolas y₁y₂ = r meeting the square */
  hyperbolas: Rational[];
}

/** The curves of the Hodge locus in the slice, of height at most H, that meet the square [min, max]². */
export function sliceCurves(H: number, square: SliceSquare = SLICE): SliceCurves {
  const { min, max } = square;
  return {
    rays: rationalsUpTo(H, min / max, max / min),
    hyperbolas: rationalsUpTo(H, min * min, max * max),
  };
}

/** The CM point where the ray y₂ = q·y₁ meets the hyperbola y₁y₂ = r: y₁² = r/q, y₂² = rq. */
export function cmPointInSlice(ray: Rational, hyperbola: Rational): [number, number] {
  const r = ratValue(hyperbola);
  const q = ratValue(ray);
  return [Math.sqrt(r / q), Math.sqrt(r * q)];
}

/** The integer relation of a hyperbola y₁y₂ = c/d: c + d·τ₁τ₂ = 0, that is (c, 0, 0, d). */
const hyperbolaRelation = (r: Rational): ClassVector => [r.p, 0, 0, r.q];
/** The integer relation of a ray y₂ = (a/b)·y₁: b·τ₂ − a·τ₁ = 0, that is (0, b, −a, 0). */
const rayRelation = (q: Rational): ClassVector => [0, q.q, -q.p, 0];

/** Distance from (y₁, y₂) to the whole line y₂ = q·y₁ through the origin. */
export function distanceToRay(y1: number, y2: number, q: number): number {
  return Math.abs(q * y1 - y2) / Math.hypot(1, q);
}

/** A nearest point on a curve, and the distance to it. */
export interface Foot {
  y1: number;
  y2: number;
  distance: number;
}

/** The nearest point to (y₁, y₂) of the part of the ray y₂ = q·y₁ inside the square; null if the ray misses it. */
function rayFoot(y1: number, y2: number, q: number, square: SliceSquare = SLICE): Foot | null {
  const lo = Math.max(square.min, square.min / q);
  const hi = Math.min(square.max, square.max / q);
  if (!(lo <= hi)) return null;
  const t = Math.max(lo, Math.min(hi, (y1 + q * y2) / (1 + q * q)));
  return { y1: t, y2: q * t, distance: Math.hypot(t - y1, q * t - y2) };
}

/**
 * The nearest point to (y₁, y₂) of the hyperbola y₁y₂ = r with y₁ in [xMin, xMax]: the distance is
 * sampled at log-spaced y₁ and the best sample refined by golden section. The foot lies exactly on the
 * curve (y₂ = r / y₁). Null if r ≤ 0 or the range is empty.
 */
function hyperbolaFoot(y1: number, y2: number, r: number, xMin: number, xMax: number): Foot | null {
  if (!(r > 0 && xMin > 0 && xMin <= xMax)) return null;
  const f = (u: number) => {
    const x = Math.exp(u);
    return Math.hypot(x - y1, r / x - y2);
  };
  const a = Math.log(xMin);
  const b = Math.log(xMax);
  const steps = 128;
  let best = a;
  for (let k = 0; k <= steps; k++) {
    const u = a + ((b - a) * k) / steps;
    if (f(u) < f(best)) best = u;
  }
  const h = (b - a) / steps;
  const { t: u, value } = goldenMinimum(f, Math.max(a, best - h), Math.min(b, best + h), 80);
  const x = Math.exp(u);
  return { y1: x, y2: r / x, distance: value };
}

/** Distance from (y₁, y₂) to the whole branch of y₁y₂ = r in the positive quadrant (NaN if r ≤ 0). */
export function distanceToHyperbola(y1: number, y2: number, r: number): number {
  return hyperbolaFoot(y1, y2, r, 1e-4, 1e4)?.distance ?? NaN;
}

/** The nearest point of the part of y₁y₂ = r inside the square; null if the hyperbola misses it. */
function hyperbolaFootInSquare(y1: number, y2: number, r: number, square: SliceSquare): Foot | null {
  return hyperbolaFoot(y1, y2, r, Math.max(square.min, r / square.max), Math.min(square.max, r / square.min));
}

export type SliceCurve = { kind: 'ray'; value: Rational } | { kind: 'hyperbola'; value: Rational };

/**
 * The curve of height at most H nearest to (y₁, y₂), measuring to the parts of the curves inside the
 * square, with the distance and the nearest point; null if there are no curves.
 */
export function nearestSliceCurve(y1: number, y2: number, curves: SliceCurves, square: SliceSquare = SLICE): { curve: SliceCurve; foot: Foot } | null {
  let best: { curve: SliceCurve; foot: Foot } | null = null;
  for (const q of curves.rays) {
    const foot = rayFoot(y1, y2, ratValue(q), square);
    if (foot && (!best || foot.distance < best.foot.distance)) best = { curve: { kind: 'ray', value: q }, foot };
  }
  for (const r of curves.hyperbolas) {
    // A cheap screen first: the first-order distance |y₁y₂ − r| / |∇| to the whole curve.
    const rough = Math.abs(y1 * y2 - ratValue(r)) / Math.hypot(y1, y2);
    if (best && rough > 3 * best.foot.distance + 0.1) continue;
    const foot = hyperbolaFootInSquare(y1, y2, ratValue(r), square);
    if (foot && (!best || foot.distance < best.foot.distance)) best = { curve: { kind: 'hyperbola', value: r }, foot };
  }
  return best;
}

/** A point of the slice on the locus, known exactly: on a ray, a hyperbola, or both (a CM point). */
export interface SnappedPoint {
  y1: number;
  y2: number;
  ray: Rational | null;
  hyperbola: Rational | null;
}

/**
 * Move (y₁, y₂) to the nearest point of the locus of height at most H inside the square: a CM point if
 * one lies within `cmRadius`, otherwise the nearest point of the nearest curve. Null if there are no curves.
 */
export function snapToLocus(y1: number, y2: number, H: number, cmRadius = 0.06, square: SliceSquare = SLICE): SnappedPoint | null {
  const curves = sliceCurves(H, square);
  let bestCM: SnappedPoint | null = null;
  let bestD = cmRadius;
  for (const q of curves.rays)
    for (const r of curves.hyperbolas) {
      const [a, b] = cmPointInSlice(q, r);
      if (a < square.min || a > square.max || b < square.min || b > square.max) continue;
      const d = Math.hypot(a - y1, b - y2);
      if (d < bestD) {
        bestD = d;
        bestCM = { y1: a, y2: b, ray: q, hyperbola: r };
      }
    }
  if (bestCM) return bestCM;
  const near = nearestSliceCurve(y1, y2, curves, square);
  if (!near) return null;
  const { y1: a, y2: b } = near.foot;
  return near.curve.kind === 'ray' ? { y1: a, y2: b, ray: near.curve.value, hyperbola: null } : { y1: a, y2: b, ray: null, hyperbola: near.curve.value };
}

/**
 * The integer relations a snapped point carries, known exactly, and the curve-class count they give.
 * At a CM point that count, 4, is the most possible, so it is exact; on a single curve it is a lower
 * bound, 3, since the other coordinate is a floating-point number that might happen to be rational.
 */
export function snappedRelations(p: SnappedPoint): { relations: ClassVector[]; rank: number; exact: boolean } {
  const relations: ClassVector[] = [];
  if (p.hyperbola) relations.push(hyperbolaRelation(p.hyperbola));
  if (p.ray) relations.push(rayRelation(p.ray));
  return { relations, rank: neronSeveriRank(relations.length), exact: relations.length === 2 };
}

/**
 * The share of the square lying within each distance ε of some curve of height at most H (the parts
 * inside the square), estimated on a regular grid of `grid` × `grid` cell centres. Distances to
 * hyperbolas are only computed where a cheap screen says one may be close.
 */
export function nearLocusFraction(H: number, epsilons: number[], grid = 140, square: SliceSquare = SLICE): number[] {
  const curves = sliceCurves(H, square);
  const rays = curves.rays.map(ratValue);
  const hyps = curves.hyperbolas.map(ratValue);
  const eMax = Math.max(0, ...epsilons);
  const counts = epsilons.map(() => 0);
  const n = Math.max(2, Math.floor(grid));
  const span = square.max - square.min;
  for (let i = 0; i < n; i++) {
    const y1 = square.min + ((i + 0.5) / n) * span;
    for (let j = 0; j < n; j++) {
      const y2 = square.min + ((j + 0.5) / n) * span;
      let d = Infinity;
      for (const q of rays) {
        const foot = rayFoot(y1, y2, q, square);
        if (foot && foot.distance < d) d = foot.distance;
      }
      const norm = Math.hypot(y1, y2);
      for (const r of hyps) {
        // |y₁y₂ − r| / |(y₁, y₂)| is within a few per cent of the true distance this close to the curve.
        if (Math.abs(y1 * y2 - r) / norm > 2 * Math.min(d, eMax) + 1e-9) continue;
        const foot = hyperbolaFootInSquare(y1, y2, r, square);
        if (foot && foot.distance < d) d = foot.distance;
      }
      for (let k = 0; k < epsilons.length; k++) if (d <= epsilons[k]) counts[k]++;
    }
  }
  return counts.map((c) => c / (n * n));
}

/** The point τ₁ = i·y₁, τ₂ = i·y₂. */
export const slicePoint = (y1: number, y2: number): [Complex, Complex] => [cx(0, y1), cx(0, y2)];
