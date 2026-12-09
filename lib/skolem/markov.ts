/**
 * Markov chains and the Skolem problem, in exact rational arithmetic.
 *
 * For a finite Markov chain with rational transition matrix M, started in state s, the probability
 * of being in state t after n steps is P(n) = (Mⁿ)_{s,t}. With d a common denominator of the
 * entries, dM has integer entries, so v(n) = dⁿ·P(n) is an integer linear recurrence (of order at
 * most the number of states, by Cayley–Hamilton). Asking whether P(n) = a/b for some n is asking
 * whether the integer recurrence w(n) = b·v(n) − a·dⁿ has a zero: a Skolem instance.
 *
 * The reduction also goes the other way: Akshay, Antonopoulos, Ouaknine and Worrell (Information
 * Processing Letters 115(2), 2015) reduce the Skolem problem to this Markov chain reachability
 * question, so deciding it is at least as hard as Skolem.
 */
import { ONE, ZERO, abs, gcd } from './bigint';
import { findRecurrence } from './closed-form';
import { type Recurrence, makeRecurrence, nthTerm } from './recurrence';

export interface Frac {
  n: bigint;
  d: bigint;
}

export const frac = (n: bigint | number, d: bigint | number = 1): Frac => {
  let N = BigInt(n);
  let D = BigInt(d);
  if (D === ZERO) throw new Error('Zero denominator');
  if (D < ZERO) {
    N = -N;
    D = -D;
  }
  const g = gcd(N, D) || ONE;
  return { n: N / g, d: D / g };
};

export const fracAdd = (a: Frac, b: Frac): Frac => frac(a.n * b.d + b.n * a.d, a.d * b.d);
export const fracMul = (a: Frac, b: Frac): Frac => frac(a.n * b.n, a.d * b.d);
export const fracEq = (a: Frac, b: Frac): boolean => a.n === b.n && a.d === b.d;
export const fracToNumber = (a: Frac): number => {
  // Scale so that huge numerators and denominators still give a float.
  const shift = Math.max(0, abs(a.d).toString(2).length - 1000);
  const s = BigInt(shift);
  return Number(a.n >> s) / Number(a.d >> s);
};
export const formatFrac = (a: Frac): string => (a.d === ONE ? a.n.toString() : `${a.n}/${a.d}`).replace('-', '−');

/** Parse "3/4" or "1". */
export const parseFrac = (s: string): Frac => {
  const [n, d] = s.split('/');
  return frac(BigInt(n.trim()), d === undefined ? ONE : BigInt(d.trim()));
};

export interface MarkovChain {
  id: string;
  label: string;
  /** Row-stochastic: rows[i][j] is the probability of moving from i to j. */
  rows: Frac[][];
  states: string[];
  note: string;
}

const chain = (id: string, label: string, states: string[], rows: string[][], note: string): MarkovChain => ({
  id,
  label,
  states,
  rows: rows.map((r) => r.map(parseFrac)),
  note,
});

/** Presets. Each is checked to be stochastic in the tests. */
export const MARKOV_CHAINS: readonly MarkovChain[] = [
  chain(
    'two-state',
    'Two states',
    ['A', 'B'],
    [
      ['0', '1'],
      ['1/2', '1/2'],
    ],
    'From A always move to B; from B, toss a coin. The eigenvalues are 1 and −1/2, so P(n) settles to its limit by overshooting each time.'
  ),
  chain(
    'lazy-cycle',
    'Lazy three-cycle',
    ['A', 'B', 'C'],
    [
      ['1/4', '3/4', '0'],
      ['0', '1/4', '3/4'],
      ['3/4', '0', '1/4'],
    ],
    'Go round A → B → C with probability 3/4, or stay put. The other eigenvalues are complex, 1/4 + (3/4)ω with ω a cube root of 1, so P(n) spirals in to 1/3.'
  ),
  chain(
    'cycle',
    'Strict three-cycle',
    ['A', 'B', 'C'],
    [
      ['0', '1', '0'],
      ['0', '0', '1'],
      ['1', '0', '0'],
    ],
    'Deterministic: the eigenvalues are the cube roots of 1, a degenerate sequence. P(n) = 1 exactly when n is a multiple of 3.'
  ),
  chain(
    'four-state',
    'Four states',
    ['A', 'B', 'C', 'D'],
    [
      ['0', '1/2', '1/2', '0'],
      ['1/3', '0', '1/3', '1/3'],
      ['0', '1/2', '0', '1/2'],
      ['1/2', '0', '0', '1/2'],
    ],
    'An irregular chain: four states and a recurrence of order up to four.'
  ),
];

/** True when every row sums to 1 and every entry is in [0, 1]. */
export function isStochastic(rows: readonly Frac[][]): boolean {
  return rows.every((row) => row.length === rows.length && row.every((x) => x.n >= ZERO && x.n <= x.d) && fracEq(row.reduce(fracAdd, frac(0)), frac(1)));
}

/** The probability of being in each state after n steps, for n = 0 … count − 1, from state s. */
export function distributions(c: MarkovChain, start: number, count: number): Frac[][] {
  const k = c.rows.length;
  const N = Math.max(1, Math.min(400, Math.floor(count)));
  let dist: Frac[] = Array.from({ length: k }, (_, i) => frac(i === start ? 1 : 0));
  const out: Frac[][] = [dist];
  for (let n = 1; n < N; n++) {
    const next: Frac[] = Array.from({ length: k }, () => frac(0));
    for (let i = 0; i < k; i++) {
      if (dist[i].n === ZERO) continue;
      for (let j = 0; j < k; j++) if (c.rows[i][j].n !== ZERO) next[j] = fracAdd(next[j], fracMul(dist[i], c.rows[i][j]));
    }
    dist = next;
    out.push(dist);
  }
  return out;
}

/** The least common denominator of the matrix entries. */
export function commonDenominator(rows: readonly Frac[][]): bigint {
  let d = ONE;
  for (const row of rows) for (const x of row) d = (d / gcd(d, x.d)) * x.d;
  return d;
}

export interface MarkovRecurrence {
  d: bigint;
  /** v(n) = dⁿ·P(n), an integer recurrence. */
  scaled: Recurrence;
  /** The order found by Berlekamp–Massey (at most the number of states). */
  order: number;
}

/**
 * The integer recurrence for v(n) = dⁿ·P(n), found exactly from its first terms by
 * Berlekamp–Massey (2k + 2 terms decide a recurrence of order at most k).
 */
export function markovRecurrence(c: MarkovChain, start: number, target: number): MarkovRecurrence {
  const k = c.rows.length;
  const d = commonDenominator(c.rows);
  const P = distributions(c, start, 2 * k + 4).map((dist) => dist[target]);
  let dn = ONE;
  const v = P.map((p) => {
    const val = (p.n * dn) / p.d;
    dn *= d;
    return val;
  });
  const found = findRecurrence(v);
  if (found.order === 0 || !found.coeffs) {
    // P(n) = 0 for all n: the zero recurrence of order 1.
    return { d, scaled: makeRecurrence([0], [0]), order: 0 };
  }
  return { d, scaled: makeRecurrence(found.coeffs, v.slice(0, found.order)), order: found.order };
}

/**
 * The Skolem instance for “does P(n) ever equal a/b?”: w(n) = b·v(n) − a·dⁿ, as an integer
 * recurrence found from its terms. Its zeros are exactly the n with P(n) = a/b.
 */
export function skolemInstance(mr: MarkovRecurrence, value: Frac): Recurrence {
  const k = Math.max(1, mr.order) + 1;
  const count = 2 * k + 4;
  const out: bigint[] = [];
  let dn = ONE;
  for (let n = 0; n < count; n++) {
    const vn = mr.order === 0 ? ZERO : nthTerm(mr.scaled, n);
    out.push(value.d * vn - value.n * dn);
    dn *= mr.d;
  }
  const found = findRecurrence(out);
  if (found.order === 0 || !found.coeffs) return makeRecurrence([0], [0]);
  return makeRecurrence(found.coeffs, out.slice(0, found.order));
}

/** The indices n < count with P(n) exactly equal to the value. */
export function exactHits(probs: readonly Frac[], value: Frac): number[] {
  const out: number[] = [];
  probs.forEach((p, n) => {
    if (fracEq(p, value)) out.push(n);
  });
  return out;
}

/**
 * The stationary distribution π (πM = π, entries summing to 1), exactly, by Gaussian elimination
 * over ℚ. For an irreducible chain it is unique; for an aperiodic one P(n) → π_t. Returns null if
 * the system is singular (a chain that is not irreducible).
 */
export function stationary(rows: readonly Frac[][]): Frac[] | null {
  const k = rows.length;
  // Equations: Σᵢ πᵢ(M − I)ᵢⱼ = 0 for j = 0…k − 2, and Σ πᵢ = 1.
  const A: Frac[][] = [];
  for (let j = 0; j < k - 1; j++) {
    A.push([...Array.from({ length: k }, (_, i) => fracAdd(rows[i][j], frac(i === j ? -1 : 0))), frac(0)]);
  }
  A.push([...Array.from({ length: k }, () => frac(1)), frac(1)]);
  for (let col = 0; col < k; col++) {
    const piv = A.findIndex((row, r) => r >= col && row[col].n !== ZERO);
    if (piv < 0) return null;
    [A[col], A[piv]] = [A[piv], A[col]];
    const inv = frac(A[col][col].d, A[col][col].n);
    A[col] = A[col].map((x) => fracMul(x, inv));
    for (let r = 0; r < k; r++) {
      if (r === col || A[r][col].n === ZERO) continue;
      const f = A[r][col];
      A[r] = A[r].map((x, c) => fracAdd(x, fracMul(frac(-f.n, f.d), A[col][c])));
    }
  }
  return A.map((row) => row[k]);
}
