/**
 * Divide-and-conquer recurrences T(n) = a·T(⌈n/b⌉) + nᵈ, T(1) = 1, solved exactly by recursion
 * (only one subproblem size per level, so it is quick for huge n), their recursion trees level by
 * level, the master theorem's verdict, and the uneven split T(n) = T(⌊αn⌋) + T(n − 1 − ⌊αn⌋) + n.
 */

export interface DivideConquer {
  a: number;
  b: number;
  d: number;
}

/** T(n) = a·T(⌈n/b⌉) + nᵈ with T(1) = 1, exactly (as a float). */
export function solveExactly(rec: DivideConquer, n: number): number {
  const { a, b, d } = rec;
  if (!(a >= 1 && b > 1 && d >= 0)) throw new Error('need a ≥ 1, b > 1, d ≥ 0');
  const memo = new Map<number, number>();
  const T = (m: number): number => {
    if (m <= 1) return 1;
    const hit = memo.get(m);
    if (hit !== undefined) return hit;
    const v = a * T(Math.ceil(m / b)) + m ** d;
    memo.set(m, v);
    return v;
  };
  return T(Math.max(1, Math.floor(n)));
}

export interface Level {
  depth: number;
  /** Number of subproblems at this depth. */
  nodes: number;
  /** Size of each subproblem. */
  size: number;
  /** Total work done at this depth: nodes × sizeᵈ (or nodes × 1 at the leaves). */
  work: number;
}

/** The recursion tree, level by level, down to subproblems of size 1. */
export function recursionLevels(rec: DivideConquer, n: number): Level[] {
  const levels: Level[] = [];
  let size = Math.max(1, Math.floor(n));
  let nodes = 1;
  for (let depth = 0; depth < 200; depth++) {
    if (size <= 1) {
      levels.push({ depth, nodes, size: 1, work: nodes });
      break;
    }
    levels.push({ depth, nodes, size, work: nodes * size ** rec.d });
    size = Math.ceil(size / rec.b);
    nodes *= rec.a;
  }
  return levels;
}

export type MasterCase = 'leaves' | 'balanced' | 'root';

export interface MasterVerdict {
  /** log_b a: the exponent of the number of leaves. */
  critical: number;
  case: MasterCase;
  /** The predicted growth as text, e.g. "n log n" or "n^1.58". */
  growth: string;
  /** The predicted growth as a function, for plotting T(n) / prediction. */
  predict: (n: number) => number;
}

const fmt = (x: number) => (Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x)) : x.toFixed(2));

const power = (e: number) => (Math.abs(e) < 1e-9 ? '1' : Math.abs(e - 1) < 1e-9 ? 'n' : `n^${fmt(e)}`);

/**
 * The master theorem for T(n) = a·T(n/b) + Θ(nᵈ): compare d with log_b a. Leaves dominate if
 * d < log_b a, every level costs the same if d = log_b a, the root dominates if d > log_b a.
 */
export function masterTheorem(rec: DivideConquer): MasterVerdict {
  const critical = Math.log(rec.a) / Math.log(rec.b);
  const eps = 1e-9;
  if (rec.d < critical - eps) return { critical, case: 'leaves', growth: power(critical), predict: (n) => n ** critical };
  if (rec.d > critical + eps) return { critical, case: 'root', growth: power(rec.d), predict: (n) => n ** rec.d };
  const base = power(rec.d);
  return {
    critical,
    case: 'balanced',
    growth: base === '1' ? 'log n' : `${base} log n`,
    predict: (n) => n ** rec.d * Math.log2(Math.max(2, n)),
  };
}

/**
 * The cost of quicksort-like splitting at a fixed fraction α: T(n) = T(⌊αn⌋) + T(n − 1 − ⌊αn⌋) +
 * (n − 1), T(0) = T(1) = 0 — the comparisons when every pivot lands a fraction α of the way along.
 */
export function unevenSplit(alpha: number, n: number): number {
  const top = Math.max(0, Math.floor(n));
  if (top <= 1) return 0;
  // Bottom-up over every size, so even α = 0 (always the worst pivot) needs no deep recursion.
  const T = new Float64Array(top + 1);
  for (let m = 2; m <= top; m++) {
    const left = Math.min(m - 1, Math.floor(alpha * m));
    T[m] = T[left] + T[m - 1 - left] + (m - 1);
  }
  return T[top];
}
