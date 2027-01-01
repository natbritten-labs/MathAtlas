/**
 * The treasure map as a sea chart: a column of islands for every prime number.
 *
 * The islands of column p are the monic irreducible polynomials mod p. Those of
 * degree one are the numbers 0 to p − 1, at the height of the number, as in
 * `layoutHeight`. Here the equations are x² + b and x³ + b, whose roots are
 * found by trying every number, so a chart of hundreds of primes stays cheap.
 */

import { sieveOfEratosthenes } from '@/lib/number-theory/primes';
import type { IntPoly } from './int-poly';
import { monicIrreducibles, type PolyP } from './poly-mod-p';
import { layoutHeight } from './spec-zx';

/** How many primes the chart carries, and the last of them */
export const COLUMNS = 300;
export const PRIMES = sieveOfEratosthenes(1987);

/** One island that the curve f = 0 touches */
export interface Landing {
  g: PolyP;
  degree: number;
  /** Times that f vanishes there: above one where strands pinch together */
  times: number;
  /** In (−p/2, p/2], the average of the roots of g */
  height: number;
  /** Among the islands of degree two at the same height, which one, and of how many */
  place: number;
  places: number;
}

const evaluate = (f: IntPoly, x: number, p: number) => {
  let v = 0;
  for (let i = f.length - 1; i >= 0; i--) v = (((v * x + f[i]) % p) + p) % p;
  return v;
};

/** f ÷ (x − r) mod p, when r is a root */
function strip(f: PolyP, r: number, p: number): PolyP {
  const out: number[] = new Array(f.length - 1).fill(0);
  let carry = 0;
  for (let i = f.length - 1; i > 0; i--) out[i - 1] = carry = (f[i] + carry * r) % p;
  return out;
}

/** x² + ax + b among the irreducible x² + ax + …, in order of the last number */
function rank([b, a]: PolyP, p: number): [number, number] {
  if (p === 2) return [0, 1];
  const square = new Uint8Array(p);
  for (let x = 0; x < p; x++) square[(x * x) % p] = 1;
  let before = 0;
  for (let c = 0; c < b; c++) if (!square[(((a * a - 4 * c) % p) + p) % p]) before++;
  return [before, (p - 1) / 2];
}

/** Where a monic f of degree two or three meets column p, from the lowest island up */
export function landings(f: IntPoly, p: number): Landing[] {
  let rest: PolyP = f.map((c) => ((c % p) + p) % p);
  const found: Landing[] = [];
  const add = (g: PolyP, times: number) => {
    const degree = g.length - 1, [place, places] = degree === 2 ? rank(g, p) : [0, 1];
    found.push({ g, degree, times, height: layoutHeight(g, p), place, places });
  };
  for (let x = 0; x < p && rest.length > 1; x++) {
    let times = 0;
    while (rest.length > 1 && evaluate(rest, x, p) === 0) { rest = strip(rest, x, p); times++; }
    if (times) add([(p - x) % p, 1], times);
  }
  // With no root left, what remains of degree two or three has no factors
  if (rest.length > 1) add(rest, 1);
  return found.sort((a, b) => a.height - b.height);
}

/** parts: a separate number for every strand. closes: one larger island. pinches: strands meet at a number. some: a number and a larger island. */
export type Crossing = 'parts' | 'closes' | 'pinches' | 'some';

export function crossing(found: Landing[]): Crossing {
  if (found.some((l) => l.times > 1)) return 'pinches';
  if (found.every((l) => l.degree === 1)) return 'parts';
  return found.length === 1 ? 'closes' : 'some';
}

/** Every island of degree two in column p, for the small p where the chart has room */
export function largerIslands(p: number): Landing[] {
  return monicIrreducibles(p, 2).map((g) => {
    const [place, places] = rank(g, p);
    return { g, degree: 2, times: 1, height: layoutHeight(g, p), place, places };
  });
}

/** The number in [0, p) that stands on a small island */
export const numberOf = (l: Landing, p: number) => (p - l.g[0]) % p;
