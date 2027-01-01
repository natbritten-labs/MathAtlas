/**
 * Two lists of numbers, one for each prime, worked out in two ways that share nothing.
 *
 *  - Counting: the solutions of an equation in x and y on a clock with p hours. There are always about p,
 *    and a(p) = p − solutions says how many are missing. (The lessons write p + 1 − points, and count the
 *    point at infinity as well, which comes to the same.)
 *  - Multiplying: brackets such as (1 − qⁿ)²(1 − q¹¹ⁿ)², one n after the other. Here a(p) is the number
 *    in front of qᵖ. Nothing in this half of the file knows of an equation.
 *
 * The modularity theorem says that the two lists are the same.
 */

import { primesUpTo } from './arith';
import { countPoints, curve, discriminant, getCurve, type Curve } from './elliptic';
import type { EtaFactor } from './qseries';

/** As far as the lists go */
export const REACH = 10000;
export const PRIMES: readonly number[] = primesUpTo(REACH);

/** Solutions of the equation on a clock with p hours */
export function solutions(E: Curve, p: number): number {
  return countPoints(E, p) - 1;
}

/** Both lists lie between −2√p and 2√p (Hasse, 1930s). As a part of that range, from −1 to 1. */
export function share(p: number, a: number): number {
  return a / (2 * Math.sqrt(p));
}

export interface Pair {
  curve: Curve;
  equation: string;
  /** The brackets (1 − q^(d·n))^r, as pairs of d and r */
  brackets: readonly EtaFactor[];
  /** The start of the product, written out */
  product: string;
  /** Primes at which the curve has a sharp point on that clock */
  bad: number[];
  /** The same equation with its last number raised by one */
  spoilt: { curve: Curve; equation: string };
}

function pair(label: string, product: string, spoilt: string): Pair {
  const { curve: E, equation, eta } = getCurve(label);
  if (!eta) throw new Error(`No product is known here for ${label}`);
  return {
    curve: E,
    equation,
    brackets: eta,
    product,
    bad: PRIMES.filter((p) => p <= 97 && discriminant(E) % p === 0),
    spoilt: { curve: curve(E.a1, E.a2, E.a3, E.a4, E.a6 + 1), equation: spoilt },
  };
}

/** Equations of the lessons’ catalogue whose numbers can be had from a product of brackets */
export const PAIRS: readonly Pair[] = [
  pair('11a', 'q(1\u00a0−\u00a0q)²(1\u00a0−\u00a0q¹¹)²(1\u00a0−\u00a0q²)²(1\u00a0−\u00a0q²²)² …', 'y² + y = x³ − x² + 1'),
  pair('15a', 'q(1\u00a0−\u00a0q)(1\u00a0−\u00a0q³)(1\u00a0−\u00a0q⁵)(1\u00a0−\u00a0q¹⁵)(1\u00a0−\u00a0q²)(1\u00a0−\u00a0q⁶) …', 'y² + xy + y = x³ + x² − 10x − 9'),
  pair('32a', 'q(1\u00a0−\u00a0q⁴)²(1\u00a0−\u00a0q⁸)²(1\u00a0−\u00a0q⁸)²(1\u00a0−\u00a0q¹⁶)² …', 'y² = x³ + 4x + 1'),
];

/** Each position of the slider: how many brackets are in. One at a time first, then in longer strides. */
export const MARKS: readonly number[] = (() => {
  const marks: number[] = [];
  for (let n = 0; n < REACH; n += n < 60 ? 1 : Math.ceil(n * 0.05)) marks.push(n);
  return [...marks, REACH];
})();

export interface Product {
  /** How many brackets have been multiplied so far */
  readonly done: number;
  /** Multiply until `upTo` brackets are in, or until about this many milliseconds have gone. True when they are all in. */
  advance(upTo: number, budget?: number): boolean;
  /** The numbers in front of qᵖ, one for each prime, after MARKS[step] brackets */
  at(step: number): Float32Array;
}

/** The first prime, as a place in PRIMES, whose number may still change after this many brackets */
export function settled(brackets: readonly EtaFactor[], done: number): number {
  const next = 1 + (done + 1) * Math.min(...brackets.map(([d]) => d));
  const open = PRIMES.findIndex((p) => p >= next);
  return open < 0 ? PRIMES.length : open;
}

/**
 * The product, multiplied out bracket by bracket as anyone would do on paper: times (1 − qᵏ) means to take
 * away from every number the one k places before it.
 *
 * Unfinished products have huge numbers far out, more than a double can hold exactly. Whole numbers of 32 bits
 * wrap round and so keep the small final numbers exact; a second, rounded list tells how large the unfinished ones are.
 */
export function createProduct(brackets: readonly EtaFactor[], reach = REACH): Product {
  const exact = new Int32Array(reach + 1);
  const rough = new Float64Array(reach + 1);
  exact[1] = rough[1] = 1;
  const primes = PRIMES.filter((p) => p <= reach);
  const kept: Float32Array[] = [];
  let done = 0;
  const keep = () => {
    if (MARKS[kept.length] !== done) return;
    const still = settled(brackets, done);
    kept.push(Float32Array.from(primes, (p, i) => (i < still ? exact[p] : rough[p])));
  };
  keep();
  return {
    get done() { return done; },
    advance(upTo, budget = Infinity) {
      const start = budget < Infinity ? performance.now() : 0;
      while (done < Math.min(upTo, REACH)) {
        done++;
        for (const [d, r] of brackets) {
          const k = d * done;
          if (k >= reach) continue;
          for (let times = 0; times < r; times++) {
            for (let n = reach; n > k; n--) {
              exact[n] -= exact[n - k];
              rough[n] -= rough[n - k];
            }
          }
        }
        keep();
        if (budget < Infinity && performance.now() - start > budget) break;
      }
      return done === REACH;
    },
    at: (step) => kept[Math.min(step, kept.length - 1)],
  };
}
