/**
 * Proofs as conversations: three interactive protocols, each with an honest
 * prover and provers that try to cheat.
 *
 *  1. Graph non-isomorphism (Goldreich, Micali and Wigderson): the verifier
 *     scrambles one of two graphs chosen by a secret coin and asks which it
 *     was.
 *  2. Sum-check (Lund, Fortnow, Karloff and Nisan): a 3-CNF formula is turned
 *     into a polynomial over F_p, and a claim about the sum of that
 *     polynomial over all 0/1 points is whittled down, one random field
 *     element per variable, to a single evaluation the verifier does alone.
 *  3. Zero knowledge for 3-colouring: commitments to a freshly permuted
 *     colouring, one edge opened per round, and a simulator that produces the
 *     verifier's view without knowing any colouring.
 *
 * Every protocol takes its random numbers from a caller-supplied generator,
 * so runs are reproducible.
 */

import type { Formula } from '@/lib/complexity/cnf';
import { fadd, fmul, fsub, interpolateAt } from './field';
import {
  cycleGraph,
  findIsomorphism,
  makeGraph,
  permuteGraph,
  randomPermutation,
  type Graph,
  type Rng,
} from './graphs';

// ---------------------------------------------------------------------------
// 1. Graph non-isomorphism
// ---------------------------------------------------------------------------

export type GniPairKind = 'different' | 'degrees' | 'isomorphic';

/** The cube: vertices are 3-bit numbers, joined when they differ in one bit. */
const CUBE: Graph = makeGraph(
  8,
  Array.from({ length: 8 }, (_, v) => [1, 2, 4].map((bit) => [v, v ^ bit] as [number, number])).flat(),
);

/** The Wagner graph: an octagon with its four long diagonals. 3-regular like the cube, but not the cube. */
const WAGNER: Graph = makeGraph(8, [...cycleGraph(8).edges, [0, 4], [1, 5], [2, 6], [3, 7]]);

/** The cube again, relabelled along a Hamiltonian cycle: an octagon with four shorter chords. */
const CUBE_IN_DISGUISE: Graph = makeGraph(8, [...cycleGraph(8).edges, [0, 3], [1, 6], [2, 5], [4, 7]]);

/** A wheel: a hub (vertex 7) joined to every vertex of a 7-cycle. */
const WHEEL: Graph = makeGraph(8, [
  ...cycleGraph(7).edges,
  ...Array.from({ length: 7 }, (_, v) => [v, 7] as [number, number]),
]);

/**
 * The three pairs of the demo, all on 8 vertices: an octagon against a wheel
 * (different edge counts); the cube against the Wagner graph (both 3-regular,
 * not isomorphic); and the cube against a relabelled cube drawn as an octagon
 * with chords.
 */
export function gniPair(kind: GniPairKind): { g0: Graph; g1: Graph } {
  if (kind === 'different') return { g0: cycleGraph(8), g1: WHEEL };
  if (kind === 'degrees') return { g0: CUBE, g1: WAGNER };
  return { g0: CUBE, g1: CUBE_IN_DISGUISE };
}

/** A labelled graph as a string: equal exactly when the edge sets are equal. */
export function graphKey(g: Graph): string {
  return g.edges
    .map(([u, v]) => u * g.n + v)
    .sort((a, b) => a - b)
    .join(',');
}

export interface GniChallenge {
  /** The verifier's secret coin: which graph was scrambled. */
  coin: 0 | 1;
  /** The secret relabelling: vertex v of the chosen graph became perm[v]. */
  perm: number[];
  /** What the prover is shown. */
  h: Graph;
}

/** The verifier's move: flip a coin, take that graph, relabel its vertices at random. */
export function gniChallenge(g0: Graph, g1: Graph, rng: Rng): GniChallenge {
  const coin: 0 | 1 = rng() < 0.5 ? 0 : 1;
  const source = coin === 0 ? g0 : g1;
  const perm = randomPermutation(source.n, rng);
  return { coin, perm, h: permuteGraph(source, perm) };
}

/**
 * What unlimited computing power gives the prover: an isomorphism from each
 * of the two graphs onto H, where one exists. For different graphs exactly
 * one entry is non-null; for isomorphic graphs both are.
 */
export function gniMatchings(g0: Graph, g1: Graph, h: Graph): [number[] | null, number[] | null] {
  return [findIsomorphism(g0, h), findIsomorphism(g1, h)];
}

/**
 * Ways for a prover to answer "which graph did H come from?".
 *  - search: exhaustive isomorphism search; answers G₀ whenever H matches G₀.
 *  - guess: a coin flip.
 *  - always-one: always answers G₁.
 *  - peek: a label-dependent hunch: G₁ if vertices 0 and 1 of H are joined.
 */
export type GniProverKind = 'search' | 'guess' | 'always-one' | 'peek';

export function gniAnswer(kind: GniProverKind, g0: Graph, g1: Graph, h: Graph, rng: Rng): 0 | 1 {
  if (kind === 'search') return gniMatchings(g0, g1, h)[0] ? 0 : 1;
  if (kind === 'guess') return rng() < 0.5 ? 0 : 1;
  if (kind === 'always-one') return 1;
  return h.edges.some(([u, v]) => u === 0 && v === 1) ? 1 : 0;
}

export interface GniRound extends GniChallenge {
  answer: 0 | 1;
  correct: boolean;
}

export function gniRound(kind: GniProverKind, g0: Graph, g1: Graph, rng: Rng): GniRound {
  const challenge = gniChallenge(g0, g1, rng);
  const answer = gniAnswer(kind, g0, g1, challenge.h, rng);
  return { ...challenge, answer, correct: answer === challenge.coin };
}

/** If the graphs are isomorphic, the chance that any prover answers k rounds in a row correctly. */
export function bluffSurvival(k: number): number {
  return 2 ** -k;
}

// ---------------------------------------------------------------------------
// 2. Arithmetisation and sum-check
// ---------------------------------------------------------------------------

/** The field sizes offered by the demo. */
export const SUM_CHECK_FIELDS = [7, 11, 101, 10007] as const;

export interface Arithmetised {
  formula: Formula;
  p: number;
  n: number;
  /** The largest degree of any single variable in P: the most clauses any variable appears in. */
  d: number;
}

/**
 * Turn a CNF formula into a polynomial P over F_p that equals 1 at satisfying
 * 0/1 points and 0 at the others: a literal x becomes x, ¬x becomes 1 − x, a
 * clause a ∨ b ∨ c becomes 1 − (1 − a)(1 − b)(1 − c), and the clauses are
 * multiplied together. No variable may repeat inside a clause, and d + 1
 * must not exceed p (a polynomial is sent as its values at 0, 1, …, d).
 */
export function arithmetise(formula: Formula, p: number): Arithmetised {
  const occurrences = new Array<number>(formula.n + 1).fill(0);
  for (const clause of formula.clauses) {
    const seen = new Set<number>();
    for (const lit of clause) {
      const v = Math.abs(lit);
      if (v < 1 || v > formula.n) throw new Error(`Variable ${v} out of range`);
      if (seen.has(v)) throw new Error('A variable repeats inside a clause');
      seen.add(v);
      occurrences[v]++;
    }
  }
  const d = Math.max(1, ...occurrences);
  if (d + 1 > p) throw new Error(`Degree ${d} needs a field with more than ${d} elements`);
  return { formula, p, n: formula.n, d };
}

/** P at any point of F_pⁿ (point[i] is the value of variable i + 1). One pass over the clauses. */
export function evalArith(a: Arithmetised, point: readonly number[]): number {
  const { p } = a;
  let acc = 1;
  for (const clause of a.formula.clauses) {
    let miss = 1;
    for (const lit of clause) {
      const x = point[Math.abs(lit) - 1];
      miss = fmul(miss, lit > 0 ? fsub(1, x, p) : x, p);
    }
    acc = fmul(acc, fsub(1, miss, p), p);
  }
  return acc;
}

/**
 * The honest prover's polynomial for one round, at a single point x: fix the
 * first variables to `prefix`, the next one to x, and add P over every 0/1
 * setting of the rest. Costs 2^(variables left) evaluations of P.
 */
export function roundValueAt(a: Arithmetised, prefix: readonly number[], x: number): number {
  const free = a.n - prefix.length - 1;
  if (free < 0) throw new Error('No variable left');
  const point = [...prefix, x, ...new Array<number>(free).fill(0)];
  let total = 0;
  for (let mask = 0; mask < 1 << free; mask++) {
    for (let j = 0; j < free; j++) point[prefix.length + 1 + j] = (mask >> j) & 1;
    total = fadd(total, evalArith(a, point), a.p);
  }
  return total;
}

/** The honest round polynomial as its values at 0, 1, …, d, which pin down a polynomial of degree at most d. */
export function roundPolynomial(a: Arithmetised, prefix: readonly number[]): number[] {
  return Array.from({ length: a.d + 1 }, (_, x) => roundValueAt(a, prefix, x));
}

/** Evaluations of P the honest prover makes in round `round` (counting from 0). */
export function roundEvaluations(a: Arithmetised, round: number): number {
  return (a.d + 1) * 2 ** (a.n - round - 1);
}

/** The number of satisfying assignments, reduced mod p: the sum of P over all 0/1 points. */
export function countModP(a: Arithmetised): number {
  return fadd(roundValueAt(a, [], 0), roundValueAt(a, [], 1), a.p);
}

/** Evaluate, at x, the polynomial of degree at most d given by its values at 0, 1, …, d. */
export function valuesAt(values: readonly number[], x: number, p: number): number {
  return interpolateAt(values.map((v, i) => [i, v] as const), x, p);
}

export interface SumCheckRound {
  /** What the polynomial must add up to. */
  claim: number;
  /** The prover's polynomial, as values at 0, 1, …, d. */
  values: number[];
  /** g(0) + g(1). */
  sum: number;
  sumOk: boolean;
  /** The verifier's random field element (null if the round was rejected). */
  r: number | null;
  /** g(r): the claim for the next round. */
  nextClaim: number | null;
}

/** One round of the verifier's work: check g(0) + g(1) against the claim, then evaluate g at the coin r. */
export function sumCheckRound(a: Arithmetised, claim: number, values: readonly number[], r: number): SumCheckRound {
  const sum = fadd(values[0], values[1], a.p);
  const sumOk = sum === claim;
  return {
    claim,
    values: [...values],
    sum,
    sumOk,
    r: sumOk ? r : null,
    nextClaim: sumOk ? valuesAt(values, r, a.p) : null,
  };
}

/**
 * Approximate field operations for the whole of the verifier's work: per
 * round one addition and one Lagrange evaluation on d + 1 points, then one
 * evaluation of P (seven operations per clause). Linear in the number of
 * variables for a fixed degree.
 */
export function verifierOperations(a: Arithmetised): number {
  return a.n * (1 + 2 * (a.d + 1) ** 2) + 7 * a.formula.clauses.length;
}

/** Evaluations of P the honest prover makes over the whole protocol: (d + 1)(2ⁿ − 1). */
export function proverEvaluations(a: Arithmetised): number {
  return (a.d + 1) * (2 ** a.n - 1);
}

/**
 * Prover strategies.
 *  - honest: the true polynomial every round.
 *  - lie-once: a false polynomial in round 1, made to fit the claim, then the truth.
 *  - consistent: every round, the true polynomial altered to fit the current claim.
 *  - random: a random polynomial that fits the current claim.
 * A polynomial is "made to fit" by changing its value at 1 alone, which
 * leaves it agreeing with the true one at 0, 2, 3, …, d: as many points as
 * two different polynomials of degree d can share.
 */
export type SumCheckStrategy = 'honest' | 'lie-once' | 'consistent' | 'random';

/** The true polynomial with its value at 1 replaced so that g(0) + g(1) equals the claim. */
export function fitToClaim(values: readonly number[], claim: number, p: number): number[] {
  const out = [...values];
  out[1] = fsub(claim, out[0], p);
  return out;
}

export function proverMessage(
  strategy: SumCheckStrategy,
  a: Arithmetised,
  prefix: readonly number[],
  claim: number,
  rng: Rng,
): number[] {
  if (strategy === 'random') {
    const values = Array.from({ length: a.d + 1 }, () => Math.floor(rng() * a.p));
    return fitToClaim(values, claim, a.p);
  }
  const truth = roundPolynomial(a, prefix);
  if (strategy === 'consistent' || (strategy === 'lie-once' && prefix.length === 0)) return fitToClaim(truth, claim, a.p);
  return truth;
}

export interface SumCheckResult {
  rounds: SumCheckRound[];
  /** The verifier's coins so far. */
  point: number[];
  /** P at the verifier's point, computed by the verifier (null if a round was rejected first). */
  finalValue: number | null;
  accepted: boolean;
  /** The round (from 0) whose sum check failed, n if the final evaluation failed, null if accepted. */
  rejectedAt: number | null;
}

/** The last step: the verifier evaluates P at its own random point and compares with the last claim. */
export function sumCheckFinal(a: Arithmetised, point: readonly number[], claim: number): { value: number; ok: boolean } {
  const value = evalArith(a, point);
  return { value, ok: value === claim };
}

/** Run the whole protocol on the claim "the sum of P over all 0/1 points is claimedK". */
export function runSumCheck(a: Arithmetised, claimedK: number, strategy: SumCheckStrategy, rng: Rng): SumCheckResult {
  const rounds: SumCheckRound[] = [];
  const point: number[] = [];
  let claim = claimedK;
  for (let i = 0; i < a.n; i++) {
    const values = proverMessage(strategy, a, point, claim, rng);
    const round = sumCheckRound(a, claim, values, Math.floor(rng() * a.p));
    rounds.push(round);
    if (!round.sumOk || round.r === null || round.nextClaim === null) {
      return { rounds, point, finalValue: null, accepted: false, rejectedAt: i };
    }
    point.push(round.r);
    claim = round.nextClaim;
  }
  const final = sumCheckFinal(a, point, claim);
  return { rounds, point, finalValue: final.value, accepted: final.ok, rejectedAt: final.ok ? null : a.n };
}

/** The soundness bound: a false claim is accepted with probability at most n·d/p. */
export function soundnessBound(a: Arithmetised): number {
  return Math.min(1, (a.n * a.d) / a.p);
}

// ---------------------------------------------------------------------------
// 3. Zero knowledge for 3-colouring
// ---------------------------------------------------------------------------

/**
 * A toy commitment: a 32-bit hash of the value and a random nonce, as eight
 * hex digits. It stands in for a cryptographic commitment, which must be
 * hiding (the digest reveals nothing about the value) and binding (the
 * committer cannot open it as a different value). Thirty-two bits of a
 * non-cryptographic hash give neither against a real adversary.
 */
export function commit(value: number, nonce: number): string {
  let h = 2166136261;
  const bytes = [value & 0xff, nonce & 0xff, (nonce >>> 8) & 0xff, (nonce >>> 16) & 0xff, (nonce >>> 24) & 0xff];
  for (const b of bytes) {
    h ^= b;
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** Does this value and nonce open this digest? */
export function opens(digest: string, value: number, nonce: number): boolean {
  return commit(value, nonce) === digest;
}

/** What the prover holds after locking its boxes. Only `digests` is sent. */
export interface ZkCommitment {
  /** The value inside each box: a colour 0, 1, 2 (or −1 for an empty box made by the simulator). */
  colours: number[];
  nonces: number[];
  digests: string[];
}

function lockBoxes(colours: number[], rng: Rng): ZkCommitment {
  const nonces = colours.map(() => Math.floor(rng() * 4294967296));
  return { colours, nonces, digests: colours.map((c, v) => commit(c, nonces[v])) };
}

/** The prover's first move: shuffle the three colour names at random, then lock every vertex's colour in a box. */
export function zkCommit(colouring: readonly number[], rng: Rng): ZkCommitment {
  const shuffle = randomPermutation(3, rng);
  return lockBoxes(colouring.map((c) => shuffle[c]), rng);
}

export interface ZkOpening {
  u: number;
  v: number;
  colourU: number;
  nonceU: number;
  colourV: number;
  nonceV: number;
}

/** The prover opens the two boxes at the ends of the chosen edge. */
export function zkOpen(commitment: ZkCommitment, edge: readonly [number, number]): ZkOpening {
  const [u, v] = edge;
  return {
    u,
    v,
    colourU: commitment.colours[u],
    nonceU: commitment.nonces[u],
    colourV: commitment.colours[v],
    nonceV: commitment.nonces[v],
  };
}

export type ZkVerdict = 'accept' | 'bad-opening' | 'same-colour';

/** The verifier's check: both openings match their digests, both are real colours, and the colours differ. */
export function zkVerify(digests: readonly string[], opening: ZkOpening): ZkVerdict {
  const { u, v, colourU, colourV, nonceU, nonceV } = opening;
  const isColour = (c: number) => c === 0 || c === 1 || c === 2;
  if (!isColour(colourU) || !isColour(colourV)) return 'bad-opening';
  if (!opens(digests[u], colourU, nonceU) || !opens(digests[v], colourV, nonceV)) return 'bad-opening';
  return colourU === colourV ? 'same-colour' : 'accept';
}

export interface ZkRound {
  commitment: ZkCommitment;
  edgeIndex: number;
  opening: ZkOpening;
  verdict: ZkVerdict;
}

/** Finish a round whose boxes are already locked: open the chosen edge and check it. */
export function zkChallenge(g: Graph, commitment: ZkCommitment, edgeIndex: number): ZkRound {
  const opening = zkOpen(commitment, g.edges[edgeIndex]);
  return { commitment, edgeIndex, opening, verdict: zkVerify(commitment.digests, opening) };
}

/** One full round with a verifier who picks its edge uniformly at random. */
export function zkRound(g: Graph, colouring: readonly number[], rng: Rng): ZkRound {
  const commitment = zkCommit(colouring, rng);
  return zkChallenge(g, commitment, Math.floor(rng() * g.edges.length));
}

/** Indices of the edges whose two ends have the same colour. */
export function badEdges(g: Graph, colouring: readonly number[]): number[] {
  return g.edges.flatMap(([u, v], i) => (colouring[u] === colouring[v] ? [i] : []));
}

/** Chance that a prover with `bad` bad edges out of `edges` gets through k rounds. */
export function cheatSurvival(bad: number, edges: number, k: number): number {
  return (1 - bad / edges) ** k;
}

/** Fewest rounds after which such a prover has been caught with probability at least `confidence`. */
export function roundsToCatch(bad: number, edges: number, confidence: number): number {
  if (bad <= 0) return Infinity;
  if (bad >= edges) return 1;
  return Math.max(1, Math.ceil(Math.log(1 - confidence) / Math.log(1 - bad / edges)));
}

export interface ZkSimulatorAttempt {
  /** The edge the simulator bet on before locking its boxes. */
  guess: number;
  commitment: ZkCommitment;
  /** The edge the verifier then asked for. */
  edgeIndex: number;
  /** True when the bet was right; otherwise the simulator rewinds and tries again. */
  kept: boolean;
}

/**
 * One attempt by the simulator, which knows no colouring: bet on an edge,
 * put two different random colours in the boxes at its ends, leave every
 * other box empty, and see which edge the verifier asks for.
 */
export function zkSimulatorAttempt(g: Graph, rng: Rng): ZkSimulatorAttempt {
  const guess = Math.floor(rng() * g.edges.length);
  const [u, v] = g.edges[guess];
  const colours = new Array<number>(g.n).fill(-1);
  colours[u] = Math.floor(rng() * 3);
  colours[v] = (colours[u] + 1 + Math.floor(rng() * 2)) % 3;
  const commitment = lockBoxes(colours, rng);
  const edgeIndex = Math.floor(rng() * g.edges.length);
  return { guess, commitment, edgeIndex, kept: edgeIndex === guess };
}

/** Rewind until an attempt is kept. The round it returns is what the verifier would see; expected attempts: |E|. */
export function zkSimulate(g: Graph, rng: Rng): { round: ZkRound; attempts: number } {
  for (let attempts = 1; ; attempts++) {
    const attempt = zkSimulatorAttempt(g, rng);
    if (attempt.kept) return { round: zkChallenge(g, attempt.commitment, attempt.edgeIndex), attempts };
  }
}

/** The six ordered pairs of different colours, numbered 0–5: what an accepted opening can show. */
export function colourPairIndex(colourU: number, colourV: number): number {
  return colourU * 2 + (colourV > colourU ? colourV - 1 : colourV);
}

/**
 * A random graph with a 3-colouring built in: vertices get colours in equal
 * shares, and `m` edges (at least n) are drawn between vertices of different
 * colours, favouring vertices that still have fewer than two neighbours.
 */
export function plantedColourable(n: number, m: number, rng: Rng): { graph: Graph; colouring: number[] } {
  const order = randomPermutation(n, rng);
  const colouring = new Array<number>(n).fill(0);
  order.forEach((v, i) => {
    colouring[v] = i % 3;
  });
  const pairs: Array<[number, number]> = [];
  for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) if (colouring[u] !== colouring[v]) pairs.push([u, v]);
  const shuffled = randomPermutation(pairs.length, rng).map((i) => pairs[i]);
  const degree = new Array<number>(n).fill(0);
  const chosen: Array<[number, number]> = [];
  let pool = shuffled;
  // First reach every vertex, then give every vertex a second neighbour, then take whatever is left.
  for (const want of [1, 2, Infinity]) {
    const rest: Array<[number, number]> = [];
    for (const [u, v] of pool) {
      if (chosen.length < m && (degree[u] < want || degree[v] < want)) {
        chosen.push([u, v]);
        degree[u]++;
        degree[v]++;
      } else rest.push([u, v]);
    }
    pool = rest;
  }
  return { graph: makeGraph(n, chosen), colouring };
}
