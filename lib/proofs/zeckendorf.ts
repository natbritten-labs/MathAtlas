/**
 * Zeckendorf representations: every positive integer is a sum of distinct, non-consecutive
 * Fibonacci numbers F₂ = 1, F₃ = 2, F₄ = 3, F₅ = 5, …, in exactly one way. Everything is in BigInt.
 *
 * The greedy algorithm is the strong-induction proof of existence run as a program: take the
 * largest F_j ≤ n; the rest, n − F_j, is smaller than F_{j−1}, so by the hypothesis for smaller
 * numbers it has a representation, and it uses no index above j − 2.
 */

const ZERO = BigInt(0);
const ONE = BigInt(1);

/** F₀ = 0, F₁ = 1, …, continuing until the first term greater than n. */
export function fibonacciUpTo(n: bigint): bigint[] {
  const f = [ZERO, ONE];
  while (f[f.length - 1] <= n) f.push(f[f.length - 1] + f[f.length - 2]);
  return f;
}

interface GreedyStep {
  /** The number still to represent. */
  remaining: bigint;
  /** The index j of the largest Fibonacci number F_j ≤ remaining. */
  index: number;
  fib: bigint;
  /** remaining − F_j, which is less than F_{j−1}. */
  rest: bigint;
  /** F_{j−1}, the bound on the rest that keeps the next index at most j − 2. */
  bound: bigint;
}

export interface Zeckendorf {
  n: bigint;
  /** Indices j ≥ 2, largest first, no two consecutive. */
  indices: number[];
  steps: GreedyStep[];
}

export function zeckendorf(n: bigint): Zeckendorf {
  if (n < ZERO) throw new Error('Zeckendorf representations are for n ≥ 0');
  const f = fibonacciUpTo(n);
  const steps: GreedyStep[] = [];
  let remaining = n;
  let j = f.length - 1;
  while (remaining > ZERO) {
    while (f[j] > remaining) j--;
    const rest = remaining - f[j];
    steps.push({ remaining, index: j, fib: f[j], rest, bound: f[j - 1] });
    remaining = rest;
    j -= 2;
  }
  return { n, indices: steps.map((s) => s.index), steps };
}

/** The Zeckendorf word: digit j − 2 from the right is 1 when F_j is used (so 1 = "1", 4 = "101"). */
export function zeckendorfWord(indices: number[]): string {
  if (!indices.length) return '0';
  const top = indices[0];
  const used = new Set(indices);
  let s = '';
  for (let j = top; j >= 2; j--) s += used.has(j) ? '1' : '0';
  return s;
}

export const hasConsecutive = (indices: number[]) => indices.some((j, i) => i > 0 && indices[i - 1] - j === 1);

/**
 * The number of ways to write n as a sum of distinct Fibonacci numbers F_j with j ≥ 2,
 * consecutive indices allowed (OEIS A000119). Memoised on (remaining, largest index allowed),
 * pruned when the remaining amount exceeds F₂ + … + F_j = F_{j+2} − 2.
 */
export function countFibonacciSums(n: bigint): bigint {
  const f = fibonacciUpTo(n + ONE);
  const top = f.length - 1;
  for (let k = 0; k < 3; k++) f.push(f[f.length - 1] + f[f.length - 2]);
  const memo = new Map<string, bigint>();
  const go = (m: bigint, j: number): bigint => {
    if (m === ZERO) return ONE;
    if (j < 2) return ZERO;
    if (m > f[j + 2] - BigInt(2)) return ZERO;
    const key = `${m}:${j}`;
    const hit = memo.get(key);
    if (hit !== undefined) return hit;
    let total = go(m, j - 1);
    if (f[j] <= m) total += go(m - f[j], j - 1);
    memo.set(key, total);
    return total;
  };
  return go(n, top);
}

/**
 * The number of ways to write n as a sum of distinct Fibonacci numbers F_j (j ≥ 2) with no two
 * consecutive indices. Zeckendorf's theorem says it is 1 for every n ≥ 1; this counts them
 * independently, by recursion on the largest index allowed, pruned by the lemma of the uniqueness
 * proof: such a sum with largest index at most j is less than F_{j+1}.
 */
export function countNonConsecutiveSums(n: bigint): bigint {
  const f = fibonacciUpTo(n + ONE);
  const top = f.length - 1;
  f.push(f[f.length - 1] + f[f.length - 2]);
  const memo = new Map<string, bigint>();
  const go = (m: bigint, j: number): bigint => {
    if (m === ZERO) return ONE;
    if (j < 2 || m >= f[j + 1]) return ZERO;
    const key = `${m}:${j}`;
    const hit = memo.get(key);
    if (hit !== undefined) return hit;
    let total = go(m, j - 1);
    if (f[j] <= m) total += go(m - f[j], j - 2);
    memo.set(key, total);
    return total;
  };
  return go(n, top);
}

/** Up to `cap` of those sums, each as a list of indices, largest first. */
export function listFibonacciSums(n: bigint, cap = 40): number[][] {
  const f = fibonacciUpTo(n + ONE);
  const top = f.length - 1;
  for (let k = 0; k < 3; k++) f.push(f[f.length - 1] + f[f.length - 2]);
  const out: number[][] = [];
  const chosen: number[] = [];
  const go = (m: bigint, j: number) => {
    if (out.length >= cap) return;
    if (m === ZERO) {
      out.push([...chosen]);
      return;
    }
    if (j < 2 || m > f[j + 2] - BigInt(2)) return;
    if (f[j] <= m) {
      chosen.push(j);
      go(m - f[j], j - 1);
      chosen.pop();
    }
    go(m, j - 1);
  };
  go(n, top);
  return out;
}
