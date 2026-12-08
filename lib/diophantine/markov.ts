/**
 * Hurwitz’s theorem, Markov numbers and the Lagrange spectrum.
 *
 * Hurwitz (1891): every irrational α has infinitely many p/q with |α − p/q| < 1/(√5·q²), and √5
 * cannot be enlarged, because of the golden ratio. The Lagrange value of α is
 * L(α) = limsup 1/(q·‖qα‖), the best constant for α. Markov (1879–80) found that the values below 3
 * are exactly √(9m² − 4)/m for the Markov numbers m: the numbers in solutions of
 * x² + y² + z² = 3xyz. Each Markov number has a periodic continued fraction built from the blocks
 * 1, 1 and 2, 2 (the Cohn words), and its Lagrange value is computed from that period.
 */
import type { Fraction } from './cf';

const B = BigInt;

export interface MarkovNode {
  /** The triple, sorted so that z is the largest. */
  triple: [bigint, bigint, bigint];
  /** The Cohn word (a period of partial quotients) of the largest entry. */
  word: number[];
  depth: number;
  children: MarkovNode[];
}

/** Whether (x, y, z) solves x² + y² + z² = 3xyz. */
export function isMarkovTriple(x: bigint, y: bigint, z: bigint): boolean {
  return x * x + y * y + z * z === B(3) * x * y * z;
}

/** The Markov number of a Cohn word: trace of the product of the matrices [[a, 1], [1, 0]], over 3. */
export function wordMarkovNumber(word: readonly number[]): bigint {
  let a = B(1);
  let b = B(0);
  let c = B(0);
  let d = B(1);
  for (const t of word) {
    const T = B(t);
    [a, b, c, d] = [a * T + b, a, c * T + d, c];
  }
  return (a + d) / B(3);
}

/**
 * The Markov tree to the given depth. The tree of triples (u, w, v), with w the largest, has the
 * Cohn words W(u) = 1 1 … and W(v) = 2 2 … at the ends and W(w) = W(u)W(v); a node’s children are
 * (u, u·w, w) and (w, w·v, v) as words, and (x, z, 3xz − y), (y, z, 3yz − x) as numbers.
 */
export function markovTree(maxDepth: number): MarkovNode {
  const depthCap = Math.max(0, Math.min(14, Math.floor(Number.isFinite(maxDepth) ? maxDepth : 0)));
  const A = [1, 1];
  const Bw = [2, 2];
  const build = (u: number[], v: number[], depth: number): MarkovNode => {
    const w = [...u, ...v];
    const mu = wordMarkovNumber(u);
    const mv = wordMarkovNumber(v);
    const mw = wordMarkovNumber(w);
    const sorted = [mu, mv, mw].sort((x, y) => (x < y ? -1 : x > y ? 1 : 0)) as [bigint, bigint, bigint];
    const node: MarkovNode = { triple: sorted, word: w, depth, children: [] };
    if (depth < depthCap) node.children = [build(u, w, depth + 1), build(w, v, depth + 1)];
    return node;
  };
  return build(A, Bw, 0);
}

/**
 * Every Markov number up to `limit`, by walking the tree of triples from (1, 1, 1): from a triple
 * (x, y, z), replacing any entry by 3·(product of the other two) − itself gives another triple.
 */
export function markovNumbersUpTo(limit: bigint): bigint[] {
  const found = new Set<string>(['1', '2']);
  const stack: [bigint, bigint, bigint][] = [[B(1), B(2), B(5)]];
  while (stack.length) {
    const [x, y, z] = stack.pop()!;
    if (z > limit) continue;
    found.add(z.toString());
    stack.push([x, z, B(3) * x * z - y]);
    stack.push([y, z, B(3) * y * z - x]);
  }
  return [...found].map((s) => B(s)).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

/** √(9m² − 4)/m, the Lagrange value of the Markov number m. */
export function markovLagrange(m: number): number {
  return Math.sqrt(9 - 4 / (m * m));
}

/** [a₀; a₁, a₂, …] for a sequence read from `seq(i)`, truncated after `n` terms (n ≥ 1). */
function cfFrom(seq: (i: number) => number, n: number): number {
  let x = 0;
  for (let i = n - 1; i >= 1; i--) x = 1 / (seq(i) + x);
  return seq(0) + x;
}

/**
 * The Lagrange value of a purely periodic continued fraction with the given period:
 *   L = max over positions k of [a_k; a_(k+1), …] + [0; a_(k−1), a_(k−2), …],
 * both read around the period forever (60 periods is far beyond double precision).
 */
export function periodicLagrange(period: readonly number[]): number {
  const P = period.length;
  if (!P || period.some((a) => !(a >= 1))) return Number.NaN;
  const n = Math.max(80, 60 * P);
  let best = 0;
  for (let k = 0; k < P; k++) {
    const forward = cfFrom((i) => period[(k + i) % P], n);
    const backward = cfFrom((i) => (i === 0 ? 0 : period[(((k - i) % P) + P) % P]), n);
    best = Math.max(best, forward + backward);
  }
  return best;
}

/**
 * An estimate of the Lagrange value from a finite list of partial quotients: the largest
 * [a_k; a_(k+1), …] + [0; a_(k−1), …, a₁] over the later positions (the limsup needs the tail).
 */
export function finiteLagrange(terms: readonly number[], skip = 20): number {
  let best = 0;
  for (let k = Math.min(skip, terms.length - 1); k < terms.length - 20; k++) {
    const fwd = cfFrom((i) => terms[k + i], terms.length - k);
    const back = cfFrom((i) => (i === 0 ? 0 : terms[k - i]), k);
    best = Math.max(best, fwd + back);
  }
  return best;
}

/**
 * q²·|α − p/q| at each convergent, computed exactly from the continued fraction:
 * qₙ²·|α − pₙ/qₙ| = 1/(α_(n+1) + qₙ₋₁/qₙ), where α_(n+1) = [a_(n+1); a_(n+2), …].
 */
export function hurwitzRatios(terms: readonly number[]): { n: number; ratio: number }[] {
  const out: { n: number; ratio: number }[] = [];
  let qPrev = 0;
  let q = 1;
  for (let n = 0; n < terms.length - 6; n++) {
    if (n > 0) [qPrev, q] = [q, terms[n] * q + qPrev];
    const tail = cfFrom((i) => terms[n + 1 + i], terms.length - n - 1);
    out.push({ n, ratio: 1 / (tail + qPrev / q) });
  }
  return out;
}

/** The fractions that beat the Hurwitz bound, |α − p/q| < 1/(√5·q²), among the given convergents. */
export function beatsHurwitz(ratios: readonly { n: number; ratio: number }[], conv: readonly Fraction[]): Fraction[] {
  const bound = 1 / Math.sqrt(5);
  return ratios.filter((r) => r.ratio < bound && conv[r.n]).map((r) => conv[r.n]);
}

/** Freiman’s constant: the Lagrange spectrum contains every number from here on (Hall’s ray). */
export const FREIMAN = 4.527829566160879;
