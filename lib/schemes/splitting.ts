/**
 * Fibres of Spec Z[x]/(f) → Spec Z.
 *
 * The fibre over the prime p is Spec F_p[x]/(f mod p), so it is read off from
 * the factorisation of f mod p: one point per irreducible factor, with a
 * non-reduced (fat) point wherever a factor is repeated. For Z[i] = Z[x]/(x²+1):
 * p = 2 ramifies, p ≡ 1 mod 4 splits into two points, p ≡ 3 mod 4 stays one
 * point with residue field F_{p²}.
 */

import { fibreIntersection } from './spec-zx';
import { formatPoly, type PolyP } from './poly-mod-p';
import { discriminant, type IntPoly } from './int-poly';

export type SplitType = 'split' | 'inert' | 'ramified' | 'partial';

export interface Fibre {
  p: number;
  type: SplitType;
  points: { g: PolyP; multiplicity: number; residueDegree: number }[];
  /** The fibre ring, e.g. "F₅[x]/(x − 2) × F₅[x]/(x + 2)". */
  ring: string;
}

const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sub = (n: number) =>
  String(n)
    .split('')
    .map((c) => SUB[Number(c)])
    .join('');

/** The fibre of Spec Z[x]/(f) over p. f should be monic so no roots escape to infinity. */
export function fibreOver(f: IntPoly, p: number): Fibre {
  const { points, ramified } = fibreIntersection(f, p);
  const n = f.length - 1;
  const pts = points.map((x) => ({ ...x, residueDegree: x.g.length - 1 }));
  let type: SplitType;
  if (ramified) type = 'ramified';
  else if (pts.length === n) type = 'split';
  else if (pts.length === 1) type = 'inert';
  else type = 'partial';
  const ring = pts
    .map(({ g, multiplicity }) => {
      const gs = formatPoly(g, { signed: true, p });
      const factor = multiplicity > 1 ? `(${gs})${'⁰¹²³⁴⁵⁶⁷⁸⁹'[multiplicity]}` : gs;
      return `F${sub(p)}[x]/(${factor})`;
    })
    .join(' × ');
  return { p, type, points: pts, ring };
}

/**
 * Split type of p in Z[x]/(f) for monic f of degree 2 or 3, without factoring:
 * p ramifies exactly when it divides disc(f) (f mod p has a repeated factor),
 * and otherwise the type follows from the number of roots of f mod p. It
 * allocates nothing, so a tally over thousands of primes stays cheap.
 */
export function splitTypeFast(f: IntPoly, p: number): SplitType {
  const n = f.length - 1;
  if (n < 2 || n > 3) throw new Error('splitTypeFast handles degree 2 and 3');
  if (discriminant(f) % p === 0) return 'ramified';
  let roots = 0;
  for (let x = 0; x < p; x++) {
    let v = 0;
    for (let i = n; i >= 0; i--) v = (v * x + f[i]) % p;
    if (v === 0) roots++;
  }
  if (roots === n) return 'split';
  return roots === 0 ? 'inert' : 'partial';
}

/** Write p as a² + b² with 0 < a ≤ b, or null if impossible. */
export function sumOfTwoSquares(p: number): [number, number] | null {
  for (let a = 1; 2 * a * a <= p; a++) {
    const b = Math.round(Math.sqrt(p - a * a));
    if (b * b + a * a === p) return [a, b];
  }
  return null;
}

/** The classical answer for Z[i]. */
export function gaussianSplitType(p: number): SplitType {
  if (p === 2) return 'ramified';
  return p % 4 === 1 ? 'split' : 'inert';
}

export interface Ring {
  id: string;
  label: string;
  f: IntPoly;
  /** How the classical rule reads, for the readout. */
  rule: string;
}

export const MONOGENIC_RINGS: Ring[] = [
  { id: 'zi', label: 'Z[i]', f: [1, 0, 1], rule: '2 ramifies; p ≡ 1 mod 4 splits; p ≡ 3 mod 4 is inert.' },
  { id: 'zs2', label: 'Z[√2]', f: [-2, 0, 1], rule: '2 ramifies; p ≡ ±1 mod 8 splits; p ≡ ±3 mod 8 is inert.' },
  { id: 'zw', label: 'Z[ω]', f: [1, 1, 1], rule: '3 ramifies; p ≡ 1 mod 3 splits; p ≡ 2 mod 3 is inert.' },
  { id: 'zs-5', label: 'Z[√−5]', f: [5, 0, 1], rule: '2 and 5 ramify; p splits when −5 is a square mod p.' },
  { id: 'cubic', label: 'Z[∛2]', f: [-2, 0, 0, 1], rule: '2 and 3 ramify; for other p, x³ − 2 splits completely, partly, or not at all.' },
];
