/**
 * An implication P → Q and its three relatives, tested on integers, and the algebra behind proofs
 * by contrapositive.
 *
 *  - implication     P → Q     fails where P holds and Q does not
 *  - contrapositive  ¬Q → ¬P   fails in exactly the same places
 *  - converse        Q → P     fails where Q holds and P does not
 *  - inverse         ¬P → ¬Q   fails in exactly the same places as the converse
 *
 * So the four statements fall into two pairs of logically equivalent ones, and a search for
 * counterexamples finds the same integers for both members of a pair.
 */

/* ------------------------------ predicates on integers ------------------------------ */

export interface Predicate {
  id: string;
  /** The statement about n, e.g. "n is even". */
  says: string;
  /** Its negation, phrased naturally, e.g. "n is odd". */
  denies: string;
}

export const PREDICATES: readonly Predicate[] = [
  { id: 'even', says: 'n is even', denies: 'n is odd' },
  { id: 'odd', says: 'n is odd', denies: 'n is even' },
  { id: 'sq-even', says: 'n² is even', denies: 'n² is odd' },
  { id: 'div3', says: '3 divides n', denies: '3 does not divide n' },
  { id: 'sq-div3', says: '3 divides n²', denies: '3 does not divide n²' },
  { id: 'div4', says: '4 divides n', denies: '4 does not divide n' },
  { id: 'sq-div4', says: '4 divides n²', denies: '4 does not divide n²' },
  { id: 'div6', says: '6 divides n', denies: '6 does not divide n' },
  { id: 'prime', says: 'n is prime', denies: 'n is not prime' },
  { id: 'gt2', says: 'n > 2', denies: 'n ≤ 2' },
  { id: 'square', says: 'n is a perfect square', denies: 'n is not a perfect square' },
  { id: 'one-mod4', says: 'n leaves remainder 1 when divided by 4', denies: 'n does not leave remainder 1 when divided by 4' },
  { id: 'two-squares', says: 'n is a sum of two squares', denies: 'n is not a sum of two squares' },
];

export const MAX_SEARCH = 100_000;

/** Truth values of every predicate for n = 1 … limit, index n − 1. Cached per limit. */
const tableCache = new Map<number, Map<string, Uint8Array>>();

function truthTables(limit: number): Map<string, Uint8Array> {
  const cached = tableCache.get(limit);
  if (cached) return cached;
  const composite = new Uint8Array(limit + 1);
  for (let i = 2; i * i <= limit; i++) if (!composite[i]) for (let j = i * i; j <= limit; j += i) composite[j] = 1;
  const isSquare = new Uint8Array(limit + 1);
  for (let x = 1; x * x <= limit; x++) isSquare[x * x] = 1;
  const twoSquares = new Uint8Array(limit + 1);
  for (let x = 0; x * x <= limit; x++) for (let y = x; x * x + y * y <= limit; y++) twoSquares[x * x + y * y] = 1;
  const tests: Record<string, (n: number) => boolean> = {
    even: (n) => n % 2 === 0,
    odd: (n) => n % 2 === 1,
    'sq-even': (n) => (n * n) % 2 === 0,
    div3: (n) => n % 3 === 0,
    'sq-div3': (n) => (n * n) % 3 === 0,
    div4: (n) => n % 4 === 0,
    'sq-div4': (n) => (n * n) % 4 === 0,
    div6: (n) => n % 6 === 0,
    prime: (n) => n >= 2 && !composite[n],
    gt2: (n) => n > 2,
    square: (n) => isSquare[n] === 1,
    'one-mod4': (n) => n % 4 === 1,
    'two-squares': (n) => twoSquares[n] === 1,
  };
  const out = new Map<string, Uint8Array>();
  for (const { id } of PREDICATES) {
    const row = new Uint8Array(limit);
    for (let n = 1; n <= limit; n++) row[n - 1] = tests[id](n) ? 1 : 0;
    out.set(id, row);
  }
  if (tableCache.size > 8) tableCache.clear();
  tableCache.set(limit, out);
  return out;
}

/** Whether predicate `id` holds at n (1 ≤ n ≤ MAX_SEARCH). */
export function holds(id: string, n: number): boolean {
  return truthTables(MAX_SEARCH).get(id)![n - 1] === 1;
}

export type Relative = 'implication' | 'converse' | 'inverse' | 'contrapositive';

export interface FourWay {
  limit: number;
  /** How many n in 1 … limit fall in each cell: P and Q, P and not Q, not P and Q, neither. */
  cells: { pq: number; pNotQ: number; notPQ: number; neither: number };
  /** The counterexamples to each statement, smallest first, at most `keep` of them. */
  counterexamples: Record<Relative, number[]>;
}

/**
 * Search n = 1 … limit for counterexamples to P → Q and its three relatives. A counterexample to
 * P → Q is an n with P true and Q false; the other statements are read off the same table.
 */
export function fourWay(p: string, q: string, limit: number, keep = 12): FourWay {
  const N = Math.max(1, Math.min(MAX_SEARCH, Math.floor(limit)));
  const tables = truthTables(MAX_SEARCH);
  const P = tables.get(p);
  const Q = tables.get(q);
  if (!P || !Q) throw new RangeError(`Unknown predicate ${P ? q : p}`);
  const cells = { pq: 0, pNotQ: 0, notPQ: 0, neither: 0 };
  const pNotQ: number[] = [];
  const notPQ: number[] = [];
  for (let i = 0; i < N; i++) {
    if (P[i] && Q[i]) cells.pq++;
    else if (P[i]) {
      cells.pNotQ++;
      if (pNotQ.length < keep) pNotQ.push(i + 1);
    } else if (Q[i]) {
      cells.notPQ++;
      if (notPQ.length < keep) notPQ.push(i + 1);
    } else cells.neither++;
  }
  return {
    limit: N,
    cells,
    counterexamples: { implication: pNotQ, contrapositive: pNotQ, converse: notPQ, inverse: notPQ },
  };
}

/** The four statements, worded from the two predicates. */
export function relatives(p: Predicate, q: Predicate): Record<Relative, string> {
  return {
    implication: `If ${p.says}, then ${q.says}.`,
    converse: `If ${q.says}, then ${p.says}.`,
    inverse: `If ${p.denies}, then ${q.denies}.`,
    contrapositive: `If ${q.denies}, then ${p.denies}.`,
  };
}

/* ------------------------- algebra in k, checked coefficient by coefficient ------------------------- */

/** A polynomial in k with integer coefficients, coefficient of k^i at index i. */
export type Poly = number[];

const trim = (p: Poly) => {
  const out = [...p];
  while (out.length > 1 && out[out.length - 1] === 0) out.pop();
  return out;
};

function mul(a: Poly, b: Poly): Poly {
  const out = new Array<number>(a.length + b.length - 1).fill(0);
  a.forEach((x, i) => b.forEach((y, j) => (out[i + j] += x * y)));
  return trim(out);
}

/** f(mul·k + add), expanded: f is given by its coefficients in n. */
export function substituteLinear(f: Poly, mulBy: number, add: number): Poly {
  let acc: Poly = [0];
  for (let i = f.length - 1; i >= 0; i--) {
    acc = mul(acc, [add, mulBy]);
    acc[0] = (acc[0] ?? 0) + f[i];
  }
  return trim(acc);
}

/**
 * Write g as modulus·h + residue with h a polynomial with integer coefficients, if possible: the
 * symbolic check that g(k) leaves remainder `residue` on division by `modulus` for every integer k.
 * Returns h, or null when some coefficient is not divisible.
 */
export function divideOut(g: Poly, modulus: number, residue: number): Poly | null {
  const shifted = [...g];
  shifted[0] -= residue;
  if (shifted.some((c) => c % modulus !== 0)) return null;
  return trim(shifted.map((c) => c / modulus || 0));
}

export const evaluate = (p: Poly, k: number) => p.reduceRight((acc, c) => acc * k + c, 0);

/** "4k³ + 6k² + 3k + 3", in variable `v`. */
export function formatPoly(p: Poly, v = 'k'): string {
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const parts: string[] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const c = p[i];
    if (c === 0) continue;
    const size = Math.abs(c);
    const power = i === 0 ? '' : i === 1 ? v : v + [...String(i)].map((d) => SUP[Number(d)]).join('');
    const body = i === 0 ? String(size) : `${size === 1 ? '' : size}${power}`;
    parts.push(parts.length === 0 ? (c < 0 ? `−${body}` : body) : `${c < 0 ? ' − ' : ' + '}${body}`);
  }
  return parts.length ? parts.join('') : '0';
}

/** One case of an argument: n = mul·k + add, then f(n) = modulus·(…) + residue. */
export interface AlgebraCase {
  mul: number;
  add: number;
  modulus: number;
  residue: number;
}

export interface CheckedCase extends AlgebraCase {
  expanded: Poly;
  quotient: Poly | null;
}

export function checkCase(f: Poly, c: AlgebraCase): CheckedCase {
  const expanded = substituteLinear(f, c.mul, c.add);
  return { ...c, expanded, quotient: divideOut(expanded, c.modulus, c.residue) };
}
