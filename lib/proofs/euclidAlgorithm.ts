/**
 * Processes that must stop, and one that nobody can prove stops, in BigInt.
 *
 * Euclid's algorithm replaces (a, b) by (b, a mod b). The remainders are whole numbers that
 * strictly decrease, so by the well-ordering principle they cannot go on forever: they reach 0.
 * Lamé (1844) bounded the number of division steps by five times the number of decimal digits of
 * the smaller number. The older subtractive form replaces the larger number by the difference;
 * a + b strictly decreases, so it stops too, but the number of subtractions is the sum of the
 * quotients and can be astronomically large. The Collatz process has no known decreasing measure.
 */

const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);
const THREE = BigInt(3);

interface DivisionStep {
  a: bigint;
  b: bigint;
  q: bigint;
  r: bigint;
}

export interface EuclidRun {
  steps: DivisionStep[];
  gcd: bigint;
  /** Subtractions the subtractive algorithm makes before the two numbers are equal: the sum of the quotients, less one. */
  subtractions: bigint;
  /** Lamé's bound, 5 × (decimal digits of the smaller input). */
  lameBound: number;
}

/** Euclid's algorithm on a, b ≥ 1 (order does not matter). */
export function euclid(a: bigint, b: bigint): EuclidRun {
  if (a < ONE || b < ONE) throw new Error('Euclid’s algorithm here takes whole numbers ≥ 1');
  let [x, y] = a >= b ? [a, b] : [b, a];
  const lameBound = 5 * y.toString().length;
  const steps: DivisionStep[] = [];
  let subtractions = ZERO;
  while (y > ZERO) {
    const q = x / y;
    const r = x % y;
    steps.push({ a: x, b: y, q, r });
    subtractions += q;
    [x, y] = [y, r];
  }
  return { steps, gcd: x, subtractions: subtractions - ONE, lameBound };
}

/**
 * The first `limit` steps of the subtractive algorithm, as the pair after each subtraction:
 * replace the larger number by the difference until the two are equal. The measure a + b falls at
 * every step. Every subtraction is one unit of some quotient, which is how the total is known
 * without running it.
 */
export function subtractiveSteps(a: bigint, b: bigint, limit: number): [bigint, bigint][] {
  const out: [bigint, bigint][] = [[a, b]];
  let [x, y] = [a, b];
  while (x !== y && out.length <= limit) {
    if (x > y) x -= y;
    else y -= x;
    out.push([x, y]);
  }
  return out;
}

export interface CollatzRun {
  /** The trajectory, up to the step cap. */
  values: bigint[];
  reachedOne: boolean;
  steps: number;
  /** The largest value reached. */
  peak: bigint;
  /** How many steps increased the value. */
  rises: number;
}

/** n → n/2 if even, 3n + 1 if odd, until 1 or the step cap. */
export function collatz(n: bigint, cap = 20_000): CollatzRun {
  if (n < ONE) throw new Error('the Collatz process starts at n ≥ 1');
  const values = [n];
  let x = n;
  let peak = n;
  let rises = 0;
  while (x !== ONE && values.length <= cap) {
    x = x % TWO === ZERO ? x / TWO : THREE * x + ONE;
    if (x > values[values.length - 1]) rises++;
    if (x > peak) peak = x;
    values.push(x);
  }
  return { values, reachedOne: x === ONE, steps: values.length - 1, peak, rises };
}

/** Number of binary digits, used to draw numbers of any size on one chart. */
export function bitLength(n: bigint): number {
  return n <= ZERO ? 0 : n.toString(2).length;
}
