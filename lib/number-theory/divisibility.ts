import type { EuclideanStep, BezoutResult } from './types';

/**
 * Greatest Common Divisor via the Euclidean algorithm.
 * Handles negatives (takes absolute values) and zero.
 * gcd(0, 0) = 0 by convention.
 */
export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);

  while (b !== 0) {
    const t = b;
    b = a % b;
    a = t;
  }

  return a;
}

/**
 * Least Common Multiple.
 * lcm(a, b) = |a * b| / gcd(a, b).
 * Returns 0 if either argument is 0.
 */
export function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  // Divide first to reduce risk of intermediate overflow
  return Math.abs(a) * (Math.abs(b) / gcd(a, b));
}

/**
 * Extended Euclidean Algorithm.
 * Returns { gcd, x, y, steps } such that a*x + b*y = gcd(a, b).
 * The gcd is always non-negative. Inputs may be negative or zero.
 *
 * Records each EuclideanStep during the forward pass, then uses
 * the standard iterative back-substitution to find Bezout coefficients.
 */
export function extendedEuclidean(a: number, b: number): BezoutResult {
  const signA = a < 0 ? -1 : 1;
  const signB = b < 0 ? -1 : 1;

  const absA = Math.abs(a);
  const absB = Math.abs(b);

  // Edge case: both zero
  if (absA === 0 && absB === 0) {
    return { gcd: 0, x: 0, y: 0, steps: [] };
  }

  // Edge case: b is zero
  if (absB === 0) {
    return { gcd: absA, x: signA, y: 0, steps: [] };
  }

  // Edge case: a is zero
  if (absA === 0) {
    return { gcd: absB, x: 0, y: signB, steps: [] };
  }

  // Forward pass: record every division step
  const steps: EuclideanStep[] = [];
  let r0 = absA;
  let r1 = absB;

  while (r1 !== 0) {
    const q = Math.floor(r0 / r1);
    const r = r0 - q * r1;
    steps.push({ a: r0, b: r1, quotient: q, remainder: r });
    r0 = r1;
    r1 = r;
  }

  // Back-substitution via iterative extended Euclidean.
  // Maintains invariants:  oldR = oldX * absA + oldY * absB
  //                        curR = curX * absA + curY * absB
  let oldR = absA;
  let curR = absB;
  let oldX = 1;
  let curX = 0;
  let oldY = 0;
  let curY = 1;

  while (curR !== 0) {
    const q = Math.floor(oldR / curR);

    const tmpR = oldR - q * curR;
    oldR = curR;
    curR = tmpR;

    const tmpX = oldX - q * curX;
    oldX = curX;
    curX = tmpX;

    const tmpY = oldY - q * curY;
    oldY = curY;
    curY = tmpY;
  }

  // oldR = gcd(absA, absB). Adjust signs for original inputs.
  // We have: oldX * absA + oldY * absB = gcd
  // We need: x * a + y * b = gcd
  // Since a = signA * absA, we need x * signA * absA = oldX * absA
  // so x = oldX * signA (and similarly for y).
  return {
    gcd: oldR,
    x: oldX * signA,
    y: oldY * signB,
    steps,
  };
}

/**
 * Returns only the Euclidean algorithm steps (for animation),
 * without performing back-substitution.
 */
export function euclideanSteps(a: number, b: number): EuclideanStep[] {
  a = Math.abs(a);
  b = Math.abs(b);

  const steps: EuclideanStep[] = [];

  while (b !== 0) {
    const q = Math.floor(a / b);
    const r = a - q * b;
    steps.push({ a, b, quotient: q, remainder: r });
    a = b;
    b = r;
  }

  return steps;
}

/**
 * Returns all positive divisors of n in ascending order.
 * Only checks up to sqrt(n) for efficiency.
 * Returns [] for n = 0.
 */
export function divisors(n: number): number[] {
  n = Math.abs(n);
  if (n === 0) return [];

  const small: number[] = [];
  const large: number[] = [];
  const sqrt = Math.floor(Math.sqrt(n));

  for (let i = 1; i <= sqrt; i++) {
    if (n % i === 0) {
      small.push(i);
      if (i !== n / i) {
        large.push(n / i);
      }
    }
  }

  // small is ascending; large is descending, so reverse before concatenating
  large.reverse();
  return small.concat(large);
}

/**
 * Returns all proper divisors of n (all divisors except n itself),
 * in ascending order.
 */
export function properDivisors(n: number): number[] {
  const all = divisors(n);
  if (all.length > 0 && all[all.length - 1] === Math.abs(n)) {
    return all.slice(0, -1);
  }
  return all;
}

/**
 * Returns true if b divides a evenly.
 * isDivisible(0, b) is true for any non-zero b.
 * isDivisible(a, 0) is false.
 */
export function isDivisible(a: number, b: number): boolean {
  if (b === 0) return false;
  return a % b === 0;
}

/**
 * Computes the edges of the Hasse diagram for the divisor lattice of n.
 *
 * An edge goes from d1 to d2 if and only if:
 *   1. d1 divides d2
 *   2. d1 < d2
 *   3. There is no intermediate divisor d3 with d1 | d3 and d3 | d2
 *      (where d1 < d3 < d2).
 *
 * Returns an array of { from, to } pairs.
 */
export function hasseEdges(n: number): Array<{ from: number; to: number }> {
  const divs = divisors(n);
  if (divs.length === 0) return [];

  const edges: Array<{ from: number; to: number }> = [];

  for (let i = 0; i < divs.length; i++) {
    for (let j = i + 1; j < divs.length; j++) {
      const d1 = divs[i];
      const d2 = divs[j];

      if (d2 % d1 !== 0) continue;

      // Check for an intermediate divisor d3 with d1 | d3 and d3 | d2
      let hasIntermediate = false;
      for (let k = i + 1; k < j; k++) {
        const d3 = divs[k];
        if (d3 % d1 === 0 && d2 % d3 === 0) {
          hasIntermediate = true;
          break;
        }
      }

      if (!hasIntermediate) {
        edges.push({ from: d1, to: d2 });
      }
    }
  }

  return edges;
}
