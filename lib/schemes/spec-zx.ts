/**
 * The points of Spec Z[x], after Mumford's drawing.
 *
 * Every prime ideal of Z[x] is one of:
 *   (0)            the generic point of the whole surface;
 *   (p)            the generic point of the fibre over p, a copy of Spec F_p[x];
 *   (f)            f irreducible and primitive of positive degree: the generic
 *                  point of the "horizontal" curve V(f), which is also a closed
 *                  point of the generic fibre Spec Q[x];
 *   (p, g)         a closed point: g a monic irreducible polynomial mod p.
 * Closure is containment of ideals: q lies in the closure of {P} iff P ⊆ q.
 */

import {
  degP,
  divmodP,
  equalP,
  factorP,
  formatPoly,
  monicIrreducibles,
  type PolyP,
} from './poly-mod-p';
import { mod, modInverse } from '@/lib/number-theory/modular';
import { degZ, dividesQ, primitivePart, reduceModP, type IntPoly } from './int-poly';

export type SpecPoint =
  | { kind: 'generic' }
  | { kind: 'fibre'; p: number }
  | { kind: 'curve'; f: IntPoly }
  | { kind: 'closed'; p: number; g: PolyP };

/** Residue r in [0, p) written in (−p/2, p/2]. */
function centered(r: number, p: number): number {
  const x = mod(r, p);
  return x > p / 2 ? x - p : x;
}

/**
 * A layout height for a closed point (p, g): the average of the roots of g,
 * trace/deg, as a residue mod p written in (−p/2, p/2]. Degree-one points
 * x − a sit at height a, so a horizontal line x = a is straight. When p
 * divides the degree the average is undefined and the trace is used instead.
 */
export function layoutHeight(g: PolyP, p: number): number {
  const d = degP(g);
  const trace = mod(-(g[d - 1] ?? 0), p);
  if (d % p === 0) return centered(trace, p);
  const dInv = modInverse(d % p, p)!;
  return centered(trace * dInv, p);
}

/** Height of the generic-fibre point (f): the complex average of the roots of f. */
export function genericHeight(f: IntPoly): number {
  const n = degZ(f);
  return -f[n - 1] / (n * f[n]);
}

export function samePoly(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((c, i) => c === b[i]);
}

function divides(g: PolyP, h: PolyP, p: number): boolean {
  if (h.length === 0) return true;
  return divmodP(h, g, p).r.length === 0;
}

/** Whether `q` lies in the closure of `P`, i.e. P ⊆ q as prime ideals of Z[x]. */
export function inClosure(P: SpecPoint, q: SpecPoint): boolean {
  switch (P.kind) {
    case 'generic':
      return true;
    case 'fibre':
      return (q.kind === 'fibre' || q.kind === 'closed') && q.p === P.p;
    case 'curve':
      if (q.kind === 'curve') return samePoly(primitivePart(P.f), primitivePart(q.f));
      if (q.kind === 'closed') return divides(q.g, reduceModP(P.f, q.p), q.p);
      return false;
    case 'closed':
      return q.kind === 'closed' && q.p === P.p && equalP(q.g, P.g);
  }
}

/** Whether `q` lies in V(h), i.e. h ∈ q. */
export function inV(h: IntPoly, q: SpecPoint): boolean {
  switch (q.kind) {
    case 'generic':
      return h.length === 0;
    case 'fibre':
      return reduceModP(h, q.p).length === 0;
    case 'curve':
      return dividesQ(q.f, h);
    case 'closed':
      return divides(q.g, reduceModP(h, q.p), q.p);
  }
}

export function inD(h: IntPoly, q: SpecPoint): boolean {
  return !inV(h, q);
}

export interface FibreIntersection {
  /** Irreducible factors of f mod p: the closed points where V(f) meets the fibre. */
  points: { g: PolyP; multiplicity: number }[];
  /** deg f − deg(f mod p): roots that have gone off to x = ∞. */
  degreeDrop: number;
  /** f ≡ 0 mod p: V(f) contains the whole fibre. */
  containsFibre: boolean;
  /** Some point has multiplicity above one. */
  ramified: boolean;
}

/** Where the curve V(f) meets the fibre over p: the factorisation of f mod p. */
export function fibreIntersection(f: IntPoly, p: number): FibreIntersection {
  const fp = reduceModP(f, p);
  if (fp.length === 0) return { points: [], degreeDrop: 0, containsFibre: true, ramified: false };
  if (degP(fp) === 0) return { points: [], degreeDrop: degZ(f), containsFibre: false, ramified: false };
  const { factors } = factorP(fp, p);
  return {
    points: factors.map((x) => ({ g: x.g, multiplicity: x.multiplicity })),
    degreeDrop: degZ(f) - degP(fp),
    containsFibre: false,
    ramified: factors.some((x) => x.multiplicity > 1),
  };
}

/**
 * A pair of basic open sets that try to separate two distinct closed points
 * A and B: f ∈ m_B \ m_A and g ∈ m_A \ m_B, so A ∈ D(f) and B ∈ D(g).
 * They always meet, since D(f) ∩ D(g) = D(fg) contains the generic point.
 */
export function separatingAttempt(
  A: { p: number; g: PolyP },
  B: { p: number; g: PolyP }
): { f: IntPoly; g: IntPoly } {
  if (A.p !== B.p) return { f: [B.p], g: [A.p] };
  return { f: liftCentered(B.g, B.p), g: liftCentered(A.g, A.p) };
}

/** Lift a polynomial mod p to Z[x] with coefficients in (−p/2, p/2]. */
function liftCentered(g: PolyP, p: number): IntPoly {
  return g.map((c) => centered(c, p));
}

/** Label for a closed point: "x = a" in degree one, otherwise the polynomial. */
export function closedLabel(g: PolyP, p: number): string {
  if (degP(g) === 1) return `x = ${String(centered(-g[0], p)).replace('-', '−')}`;
  return formatPoly(g, { signed: true, p });
}

export function pointLabel(P: SpecPoint): string {
  switch (P.kind) {
    case 'generic':
      return '(0)';
    case 'fibre':
      return `(${P.p})`;
    case 'curve':
      return `(${formatPoly(P.f)})`;
    case 'closed':
      return `(${P.p}, ${formatPoly(P.g, { signed: true, p: P.p })})`;
  }
}

export interface LaidOutPoint {
  p: number;
  g: PolyP;
  degree: number;
  height: number;
  /** Index among points of the same fibre, degree and height (for spreading in depth). */
  sibling: number;
}

/** Most closed points drawn per degree on one fibre before it is thinned out. */
const MAX_POINTS_PER_DEGREE = 120;

/**
 * Closed points of the fibre over p of degree ≤ maxDegree (skipping a degree
 * whose count exceeds MAX_POINTS_PER_DEGREE), plus any `extra` points, with
 * layout heights and sibling indices.
 */
export function fibreLayout(p: number, maxDegree: number, extra: PolyP[] = []): LaidOutPoint[] {
  const polys: PolyP[] = [];
  for (let d = 1; d <= maxDegree; d++) {
    if (p ** d > 250_000) break;
    const irr = monicIrreducibles(p, d);
    if (irr.length > MAX_POINTS_PER_DEGREE) continue;
    polys.push(...irr);
  }
  for (const g of extra) if (!polys.some((h) => equalP(h, g))) polys.push(g);
  const seen = new Map<string, number>();
  return polys.map((g) => {
    const degree = degP(g);
    const height = layoutHeight(g, p);
    const key = `${degree}:${height}`;
    const sibling = seen.get(key) ?? 0;
    seen.set(key, sibling + 1);
    return { p, g, degree, height, sibling };
  });
}
