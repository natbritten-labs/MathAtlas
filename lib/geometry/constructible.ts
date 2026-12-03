/**
 * What straightedge and compass can and cannot reach.
 *
 *  - Arithmetic on lengths: given a unit and lengths a and b, the figures that
 *    construct a + b, a − b, a × b, a ÷ b (similar triangles on two rays) and
 *    √a (the height of a right triangle in a semicircle), each returning its
 *    points and the length measured off the figure.
 *  - Trisection: the near miss by repeated bisection (1/3 = 1/4 + 1/16 + …),
 *    and Archimedes' exact trisection with a marked ruler (a neusis), solved
 *    numerically.
 *  - Regular polygons: the Gauss–Wantzel theorem, and Gauss's expression
 *    for cos(2π/17) in square roots.
 */
import { type Vec, DEG, angleAt, dist, intersectLineCircle, intersectLines, polar, sub, add, vec } from './core';

/* ------------------------------------------------------------------ */
/* Arithmetic with a compass                                           */
/* ------------------------------------------------------------------ */

export type Operation = 'add' | 'subtract' | 'multiply' | 'divide' | 'sqrt';

export interface LengthFigure {
  op: Operation;
  /** Named points of the figure (the unit is from O to U where a figure uses one). */
  points: Record<string, Vec>;
  /** The constructed length, measured between two points of the figure; negative for a − b when b > a. */
  measured: number | null;
  /** The arithmetic answer. */
  answer: number;
}

/** The angle between the two rays used by × and ÷. */
export const RAY_ANGLE = 38 * DEG;

/**
 * The figure that constructs `op` from lengths a and b (both positive).
 *  - add, subtract: lay a along a line from O to A, then swing a circle of radius b about A.
 *  - multiply: U at 1 and A at a on the first ray, B at b on the second; the line through A
 *    parallel to UB meets the second ray at P, and OP = ab because OP/OB = OA/OU.
 *  - divide: U at 1 and B at b on the first ray, A at a on the second; the line through U
 *    parallel to BA meets the second ray at Q, and OQ = a/b because OQ/OA = OU/OB.
 *  - sqrt: X at −1 and Y at a on a line through C = O; the semicircle on XY meets the
 *    perpendicular at C in D, and CD² = CX · CY = a (the geometric mean).
 */
export function lengthFigure(op: Operation, a: number, b: number): LengthFigure {
  const O = vec(0, 0);
  const e1 = vec(1, 0);
  const e2 = polar(1, RAY_ANGLE);
  const scaleBy = (v: Vec, k: number) => vec(v.x * k, v.y * k);
  if (op === 'add' || op === 'subtract') {
    const A = vec(a, 0);
    const hits = intersectLineCircle(O, A, { c: A, r: b });
    // Ordered along O → A: the first is towards O (a − b), the second beyond A (a + b).
    const S = hits.length === 2 ? hits[op === 'add' ? 1 : 0] : null;
    return {
      op,
      points: S ? { O, A, S } : { O, A },
      measured: S ? Math.sign(S.x - O.x || 1) * dist(O, S) : null,
      answer: op === 'add' ? a + b : a - b,
    };
  }
  if (op === 'multiply') {
    const U = e1;
    const A = scaleBy(e1, a);
    const B = scaleBy(e2, b);
    const Pp = intersectLines(A, add(A, sub(B, U)), O, e2);
    return { op, points: Pp ? { O, U, A, B, P: Pp } : { O, U, A, B }, measured: Pp ? dist(O, Pp) : null, answer: a * b };
  }
  if (op === 'divide') {
    const U = e1;
    const B = scaleBy(e1, b);
    const A = scaleBy(e2, a);
    const Q = intersectLines(U, add(U, sub(A, B)), O, e2);
    return { op, points: Q ? { O, U, B, A, Q } : { O, U, B, A }, measured: Q ? dist(O, Q) : null, answer: a / b };
  }
  const X = vec(-1, 0);
  const Y = vec(a, 0);
  const centre = vec((a - 1) / 2, 0);
  const hits = intersectLineCircle(O, vec(0, 1), { c: centre, r: (a + 1) / 2 });
  const D = hits.length === 2 ? hits[1] : null;
  return { op, points: D ? { O, X, Y, M: centre, D } : { O, X, Y, M: centre }, measured: D ? dist(O, D) : null, answer: Math.sqrt(a) };
}

/* ------------------------------------------------------------------ */
/* Trisection by repeated bisection                                    */
/* ------------------------------------------------------------------ */

export interface BisectionApproximation {
  /** θ/4 + θ/16 + … with `terms` terms, each found by bisecting the last piece twice. */
  angle: number;
  /** The pieces added, largest first. */
  pieces: number[];
  /** Bisections used: two per term. */
  bisections: number;
  /** θ/3 minus the approximation. */
  error: number;
}

/**
 * Approximate θ/3 with straightedge and compass by repeated bisection:
 * 1/3 = 1/4 + 1/16 + 1/64 + …, so halve θ twice to get θ/4, twice more for
 * θ/16, and so on, adding the pieces. After k terms the error is exactly
 * (θ/3)·4^(−k); it shrinks fourfold with every two bisections but never
 * reaches zero.
 */
export function bisectionTrisection(theta: number, terms: number): BisectionApproximation {
  const k = Math.max(0, Math.floor(terms));
  const pieces: number[] = [];
  let piece = theta;
  let sum = 0;
  for (let j = 0; j < k; j++) {
    piece /= 2;
    piece /= 2;
    pieces.push(piece);
    sum += piece;
  }
  return { angle: sum, pieces, bisections: 2 * k, error: theta / 3 - sum };
}

/* ------------------------------------------------------------------ */
/* Archimedes' trisection with a marked ruler                          */
/* ------------------------------------------------------------------ */

export interface RulerPosition {
  /** The pivot end of the ruler, on the line through the centre (the negative x-axis). */
  P: Vec;
  /** The point on the circle the ruler passes through, at angle θ. */
  B: Vec;
  /** The ruler's other crossing with the circle (B itself where the ruler only touches the circle). */
  Q: Vec | null;
  /** The ruler's second mark, a radius from P along the ruler. */
  mark: Vec;
  /** |PQ| − r: zero when the second mark sits on the circle. */
  gap: number | null;
  /** The angle the ruler makes with the line at P (∠BPO), in radians. */
  angleAtP: number;
}

/**
 * The marked ruler of Archimedes' trisection. A circle of radius r has its
 * centre O at the origin; the angle to trisect is ∠AOB with A = (r, 0) and
 * B at angle θ. The ruler passes through B, one mark P slides along the
 * line through O and A (on the far side, P = (−p, 0)), and the other mark is
 * a distance r from P. When that mark lies on the circle, ∠BPO = θ/3.
 */
export function rulerAt(p: number, theta: number, r = 1): RulerPosition {
  const Pp = vec(-p, 0);
  const B = polar(r, theta);
  const d = dist(Pp, B);
  const mark = d > 0 ? add(Pp, vec(((B.x - Pp.x) / d) * r, ((B.y - Pp.y) / d) * r)) : Pp;
  const hits = d > 0 ? intersectLineCircle(Pp, B, { c: vec(0, 0), r }) : [];
  // Q is the ruler's other crossing with the circle (before B for most angles, beyond it for angles over 135°).
  // At θ = 135° the ruler is tangent at the solution, and Q is B itself.
  const Q = hits.length === 2 ? (dist(hits[0], B) > dist(hits[1], B) ? hits[0] : hits[1]) : (hits[0] ?? null);
  return {
    P: Pp,
    B,
    Q,
    mark,
    gap: Q ? dist(Pp, Q) - r : null,
    angleAtP: d > 0 ? angleAt(B, Pp, vec(0, 0)) : 0,
  };
}

/**
 * Where the pivot must sit for the neusis to close (|PQ| = r). Starting with
 * P on the circle (Q = P, so |PQ| = 0) and sliding it outwards, the gap
 * |PQ| − r rises through zero; the first crossing is bracketed by a scan and
 * refined by bisection. Returns p, or null for θ outside (0°, 180°).
 */
export function solveNeusis(theta: number, r = 1): number | null {
  if (!(theta > 0 && theta < Math.PI)) return null;
  const gap = (p: number) => rulerAt(p, theta, r).gap;
  const N = 400;
  let lo = r;
  let hi = NaN;
  for (let i = 1; i <= N; i++) {
    const p = r + (2 * r * i) / N;
    const g = gap(p);
    if (g === null) break;
    if (g > 0) {
      hi = p;
      break;
    }
    lo = p;
  }
  if (!Number.isFinite(hi)) return null;
  for (let i = 0; i < 200 && hi - lo > 1e-15 * r; i++) {
    const mid = (lo + hi) / 2;
    const g = gap(mid);
    if (g !== null && g > 0) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

/* ------------------------------------------------------------------ */
/* Regular polygons                                                    */
/* ------------------------------------------------------------------ */

/** The five known Fermat primes, 2^(2^k) + 1 for k = 0 … 4. */
export const FERMAT_PRIMES = [3, 5, 17, 257, 65537] as const;

export interface PolygonVerdict {
  n: number;
  constructible: boolean;
  /** n = 2^power × (odd part). */
  power: number;
  odd: number;
  /** Prime factors of the odd part, with repeats. */
  oddPrimes: number[];
  /** A sentence saying why. */
  why: string;
}

function primeFactors(m: number): number[] {
  const out: number[] = [];
  let x = m;
  for (let p = 3; p * p <= x; p += 2)
    while (x % p === 0) {
      out.push(p);
      x /= p;
    }
  if (x > 1) out.push(x);
  return out;
}

/**
 * The Gauss–Wantzel theorem: a regular n-gon (n ≥ 3) can be constructed with
 * straightedge and compass exactly when n is a power of 2 times a product of
 * distinct Fermat primes.
 */
export function gaussWantzel(n: number): PolygonVerdict {
  let odd = n;
  let power = 0;
  while (odd % 2 === 0 && odd > 0) {
    odd /= 2;
    power++;
  }
  const oddPrimes = odd > 1 ? primeFactors(odd) : [];
  const nonFermat = oddPrimes.find((p) => !(FERMAT_PRIMES as readonly number[]).includes(p));
  const repeated = oddPrimes.find((p, i) => oddPrimes.indexOf(p) !== i);
  const constructible = n >= 3 && nonFermat === undefined && repeated === undefined;
  const factorised = [...(power > 0 ? [power === 1 ? '2' : `2^${power}`] : []), ...oddPrimes.map(String)].join(' × ');
  let why: string;
  if (n < 3) why = 'A polygon needs at least three sides.';
  else if (constructible)
    why =
      oddPrimes.length === 0
        ? `${n} = ${factorised} is a power of 2: bisect the angles of a square again and again.`
        : `${n} = ${factorised}: ${power > 0 ? 'a power of 2 times ' : ''}${oddPrimes.length === 1 ? 'the Fermat prime' : 'the distinct Fermat primes'} ${oddPrimes.join(' and ')}.`;
  else if (nonFermat !== undefined)
    why = `${n}${factorised.includes('×') ? ` = ${factorised}` : ''} has the prime factor ${nonFermat}, which is not a Fermat prime.`;
  else why = `${n} = ${factorised}: the Fermat prime ${repeated} appears more than once.`;
  return { n, constructible, power, odd, oddPrimes, why };
}

/**
 * Gauss's expression (1796) for cos(360°/17), using only rational numbers
 * and square roots:
 * 16 cos(2π/17) = −1 + √17 + √(34 − 2√17) + 2√(17 + 3√17 − √(34 − 2√17) − 2√(34 + 2√17)).
 */
export function gauss17Cosine(): number {
  const s17 = Math.sqrt(17);
  const a = Math.sqrt(34 - 2 * s17);
  const b = Math.sqrt(34 + 2 * s17);
  return (-1 + s17 + a + 2 * Math.sqrt(17 + 3 * s17 - a - 2 * b)) / 16;
}
