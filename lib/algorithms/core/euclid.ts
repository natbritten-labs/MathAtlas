/**
 * Euclid's algorithm and two other ancient procedures whose correctness rests on a loop invariant:
 * the subtractive form of Euclid's algorithm, and doubling-and-halving multiplication. Inputs are
 * non-negative safe integers; the step functions return the full trace.
 */

export interface EuclidStep {
  a: number;
  b: number;
  quotient: number;
  remainder: number;
}

/** Parse a non-negative whole number up to `max`; returns the value or an error message. */
export function parseWhole(text: string, max = 1e15): { value: number } | { error: string } {
  const t = text.trim().replace(/[,_\s]/g, '');
  if (t === '') return { error: 'enter a whole number' };
  if (!/^\d+$/.test(t)) return { error: 'use the digits 0–9 only' };
  const v = Number(t);
  if (!Number.isSafeInteger(v) || v > max) return { error: `keep it at most ${max.toLocaleString('en-GB')}` };
  return { value: v };
}

/** Euclid's algorithm by division: replace (a, b) by (b, a mod b) until b is 0. */
export function euclidSteps(a0: number, b0: number): { steps: EuclidStep[]; gcd: number } {
  let a = Math.abs(a0);
  let b = Math.abs(b0);
  const steps: EuclidStep[] = [];
  while (b !== 0) {
    const q = Math.floor(a / b);
    const r = a - q * b;
    steps.push({ a, b, quotient: q, remainder: r });
    a = b;
    b = r;
  }
  return { steps, gcd: a };
}

/**
 * The subtractive form, closer to Euclid's own wording: subtract the smaller from the larger until
 * they are equal. Counts subtractions, giving up after `cap` of them (it can take a + b steps).
 */
export function subtractiveEuclid(a0: number, b0: number, cap = 1_000_000): { subtractions: number; gcd: number; finished: boolean } {
  let a = Math.abs(a0);
  let b = Math.abs(b0);
  if (a === 0 || b === 0) return { subtractions: 0, gcd: a + b, finished: true };
  let count = 0;
  while (a !== b) {
    if (count >= cap) return { subtractions: count, gcd: NaN, finished: false };
    if (a > b) a -= b;
    else b -= a;
    count++;
  }
  return { subtractions: count, gcd: a, finished: true };
}

/** Number of division steps Euclid's algorithm takes on (a, b). */
export function euclidStepCount(a0: number, b0: number): number {
  let a = Math.abs(a0);
  let b = Math.abs(b0);
  let k = 0;
  while (b !== 0) {
    const r = a % b;
    a = b;
    b = r;
    k++;
  }
  return k;
}

/** Greatest common divisor by brute force, for checking: the largest d dividing both. */
export function gcdBrute(a: number, b: number): number {
  if (a === 0) return b;
  if (b === 0) return a;
  for (let d = Math.min(a, b); d >= 1; d--) if (a % d === 0 && b % d === 0) return d;
  return 1;
}

/** Fibonacci numbers F(0) = 0, F(1) = 1, … as long as they stay safe integers. */
export function fibonacciUpTo(limit: number): number[] {
  const f = [0, 1];
  while (f[f.length - 1] + f[f.length - 2] <= limit) f.push(f[f.length - 1] + f[f.length - 2]);
  return f;
}

/**
 * Lamé's bound (1844): if Euclid's algorithm on a > b > 0 takes k steps, then b ≥ F(k + 1). So the
 * step count is at most the largest k with F(k + 1) ≤ b, which is under five times the number of
 * decimal digits of b.
 */
export function lameBound(b: number): number {
  if (b <= 0) return 0;
  // fibonacciUpTo(b) lists F(0) … F(m) with F(m) ≤ b < F(m + 1); the bound is k = m − 1.
  return fibonacciUpTo(b).length - 2;
}

export interface DoublingStep {
  x: number;
  y: number;
  acc: number;
  added: boolean;
}

/**
 * Multiply by doubling and halving (the method in the Rhind papyrus, and "Russian peasant"
 * multiplication): while y > 0, if y is odd add x to the total; then double x and halve y. The
 * invariant acc + x·y = a·b holds before every step. Uses BigInt so large products stay exact.
 */
export function doublingMultiply(a: number, b: number): { steps: DoublingStep[]; product: bigint } {
  let x = BigInt(a);
  let y = BigInt(b);
  let acc = BigInt(0);
  const steps: DoublingStep[] = [];
  while (y > BigInt(0)) {
    const odd = (y & BigInt(1)) === BigInt(1);
    steps.push({ x: Number(x), y: Number(y), acc: Number(acc), added: odd });
    if (odd) acc += x;
    x *= BigInt(2);
    y >>= BigInt(1);
  }
  return { steps, product: acc };
}
