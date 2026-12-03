/**
 * The Barriers: the mathematics behind three theorems about why P versus NP
 * resists proof.
 *
 *  1. Oracle worlds (Baker, Gill and Solovay, 1975). Deterministic query
 *     algorithms for "is any string of length n in the oracle?", the adversary
 *     that defeats one of them, and the stage-by-stage construction of an
 *     oracle that defeats a whole list. Also the opposite world: a search
 *     done with a few calls to an oracle for quantified formulas.
 *  2. Natural proofs (Razborov and Rudich, 1994). Properties of truth tables,
 *     three sources of functions (uniformly random, random small formulas, a
 *     toy keyed family), and the advantage with which a property tells two
 *     sources apart.
 *  3. Arithmetisation: a CNF formula as a polynomial over F_p.
 *  4. The table of techniques against barriers, as data.
 *
 * Truth tables are `Rows` (one byte per input row; input i is bit i of the
 * row number), as in lower-bounds.ts.
 */
import { isSatisfied, type Assignment, type Formula } from '../complexity/cnf';
import { fmod } from './field';
import { decisionTreeDepth, popcount, type Restriction, type Rows } from './lower-bounds';
import { gameValue } from './zoo';

type Rng = () => number;

// ---------------------------------------------------------------------------
// 1. Oracle worlds
// ---------------------------------------------------------------------------

/**
 * An oracle is a set B of binary strings. The string of length `length` whose
 * bits spell the number `index` is in B exactly when the oracle returns true.
 */
export type Oracle = (length: number, index: number) => boolean;

export interface OracleQuery {
  length: number;
  index: number;
  answer: boolean;
}

/**
 * A deterministic algorithm for the question "is any string of length n in
 * B?". It may ask the oracle about any string of any length, at most `budget`
 * times, and must then answer yes or no.
 */
export interface QueryStrategy {
  id: string;
  name: string;
  description: string;
  /** The query budget as a function of n, in MathText syntax. */
  budgetLabel: string;
  budget: (n: number) => number;
  decide: (n: number, budget: number, ask: Oracle) => boolean;
}

export function oracleKey(length: number, index: number): string {
  return `${length}:${index}`;
}

export function oracleFromSet(members: ReadonlySet<string>): Oracle {
  return (length, index) => members.has(oracleKey(length, index));
}

/** A 32-bit integer hash (the murmur3 finaliser), for reproducible pseudo-random orders. */
function scramble(value: number): number {
  let h = value >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

export const QUERY_STRATEGIES: QueryStrategy[] = [
  {
    id: 'scan',
    name: 'Scan in order',
    description: 'Asks about 00…0, then 00…1, and so on, and says yes only if it finds a string.',
    budgetLabel: 'n^2',
    budget: (n) => n * n,
    decide: (n, budget, ask) => {
      const size = 2 ** n;
      for (let i = 0; i < Math.min(budget, size); i++) if (ask(n, i)) return true;
      return false;
    },
  },
  {
    id: 'reverse',
    name: 'Scan in reverse',
    description: 'Starts from 11…1 and counts down, and says yes only if it finds a string.',
    budgetLabel: 'n^2',
    budget: (n) => n * n,
    decide: (n, budget, ask) => {
      const size = 2 ** n;
      for (let i = 0; i < Math.min(budget, size); i++) if (ask(n, size - 1 - i)) return true;
      return false;
    },
  },
  {
    id: 'scatter',
    name: 'Pseudo-random order',
    description: 'Visits the strings in a fixed scrambled order that never repeats, with a larger budget.',
    budgetLabel: 'n^3',
    budget: (n) => n ** 3,
    decide: (n, budget, ask) => {
      const size = 2 ** n;
      // An odd multiplier makes i ↦ a·i + b a permutation of the 2ⁿ strings.
      const a = ((scramble(n) | 1) >>> 0) % size;
      const b = scramble(n + 77) % size;
      for (let i = 0; i < Math.min(budget, size); i++) if (ask(n, (a * i + b) % size)) return true;
      return false;
    },
  },
  {
    id: 'trail',
    name: 'Adaptive trail',
    description:
      'First asks about the all-zeros and all-ones strings of every shorter length, then lets every answer so far decide where to look next.',
    budgetLabel: 'n^2',
    budget: (n) => n * n,
    decide: (n, budget, ask) => {
      const size = 2 ** n;
      let left = budget;
      let state = scramble(n + 1000);
      for (let length = 1; length < n && left >= 2; length++) {
        for (const index of [0, 2 ** length - 1]) {
          state = scramble(state * 2 + (ask(length, index) ? 1 : 0));
          left--;
        }
      }
      while (left > 0) {
        if (ask(n, state % size)) return true;
        left--;
        state = scramble(state * 2 + 0x9e37);
      }
      return false;
    },
  },
  {
    id: 'optimist',
    name: 'Sample, then say yes',
    description:
      'Samples strings of length n and a few of length n + 1, and answers yes whatever it sees, betting that something is there.',
    budgetLabel: 'n^2',
    budget: (n) => n * n,
    decide: (n, budget, ask) => {
      const size = 2 ** n;
      const ahead = Math.min(n, Math.floor(budget / 4));
      for (let i = 0; i < ahead; i++) ask(n + 1, i * 3);
      const stride = Math.max(1, Math.floor(size / Math.max(1, budget - ahead)));
      for (let i = 0; i < Math.min(budget - ahead, size); i++) if (ask(n, (i * stride) % size)) return true;
      return true;
    },
  },
];

/** Run a strategy on input n against an oracle, recording every query. Throws if it overspends. */
export function runStrategy(
  strategy: QueryStrategy,
  n: number,
  oracle: Oracle,
  budget: number = strategy.budget(n),
): { queries: OracleQuery[]; verdict: boolean } {
  const queries: OracleQuery[] = [];
  const verdict = strategy.decide(n, budget, (length, index) => {
    if (queries.length >= budget) throw new Error(`${strategy.name} asked more than ${budget} questions.`);
    const answer = oracle(length, index);
    queries.push({ length, index, answer });
    return answer;
  });
  return { queries, verdict };
}

/** The first index at or after a scrambled starting point (wrapping round) that is not in `taken`. */
function freeIndex(n: number, taken: ReadonlySet<number>): number | null {
  const size = 2 ** n;
  const start = scramble(n * 31 + taken.size) % size;
  for (let k = 0; k < size; k++) {
    const index = (start + k) % size;
    if (!taken.has(index)) return index;
  }
  return null;
}

/**
 * The adversary of the one-length game. Every question so far was answered
 * "not in B". Given the strings of length n that were opened and the verdict
 * reached, produce a set B (as the list of its strings of length n) that is
 * consistent with every answer and makes the verdict wrong. Returns null only
 * when no such set exists: every string was opened and the verdict was "no".
 */
export function adversaryReveal(
  n: number,
  opened: readonly number[],
  verdict: boolean,
): { members: number[]; truth: boolean } | null {
  if (verdict) return { members: [], truth: false };
  const planted = freeIndex(n, new Set(opened));
  return planted === null ? null : { members: [planted], truth: true };
}

interface OracleStage {
  strategy: QueryStrategy;
  /** The input length on which this strategy is defeated. */
  n: number;
  budget: number;
  queries: OracleQuery[];
  verdict: boolean;
  /** The string of length n added to B, or null if the length is left empty. */
  planted: number | null;
  /** Whether B has a string of length n: always the opposite of `verdict`. */
  truth: boolean;
}

export interface StagedOracle {
  stages: OracleStage[];
  members: Set<string>;
}

/**
 * Baker, Gill and Solovay's construction, for a finite list of strategies.
 * Stage i picks a length n beyond every length touched so far with
 * budget(n) < 2ⁿ, runs strategy i on input n against B as built so far, and
 * then adds one unqueried string of length n (if the strategy said no) or
 * none (if it said yes). Strings a strategy asked about and was told "no" are
 * never added later, because later stages only add strings at fresh lengths.
 */
export function buildOracle(strategies: readonly QueryStrategy[], minLength = 2): StagedOracle {
  const members = new Set<string>();
  const stages: OracleStage[] = [];
  let touched = minLength - 1;
  for (const strategy of strategies) {
    let n = touched + 1;
    while (strategy.budget(n) >= 2 ** n) n++;
    const budget = strategy.budget(n);
    const { queries, verdict } = runStrategy(strategy, n, oracleFromSet(members), budget);
    const asked = new Set(queries.filter((q) => q.length === n).map((q) => q.index));
    // budget < 2ⁿ, so some string of length n was never asked about.
    const planted = verdict ? null : freeIndex(n, asked);
    if (planted !== null) members.add(oracleKey(n, planted));
    stages.push({ strategy, n, budget, queries, verdict, planted, truth: planted !== null });
    touched = Math.max(n, ...queries.map((q) => q.length));
  }
  return { stages, members };
}

/**
 * The nondeterministic machine, simulated by trying every branch: guess a
 * string of length n and ask the oracle about it. It accepts exactly when
 * some branch does; `witness` is the guess of an accepting branch.
 */
export function guessingMachine(oracle: Oracle, n: number): { accepts: boolean; witness: number | null } {
  for (let index = 0; index < 2 ** n; index++) if (oracle(n, index)) return { accepts: true, witness: index };
  return { accepts: false, witness: null };
}

export interface QuantifiedCall {
  /** The values already fixed for x₁, x₂, …; the rest are quantified with ∃. */
  fixed: boolean[];
  answer: boolean;
}

/**
 * The opposite world. With an oracle for true quantified formulas, a
 * deterministic machine finds a satisfying assignment of an n-variable
 * formula with at most n + 1 calls: one to ask whether any exists, then one
 * per variable to ask whether a solution survives setting it to false.
 */
export function searchWithQuantifiedOracle(formula: Formula): { calls: QuantifiedCall[]; witness: Assignment | null } {
  const qbf = { prefix: Array.from({ length: formula.n }, () => 'E' as const), formula };
  const calls: QuantifiedCall[] = [];
  const ask = (fixed: boolean[]) => {
    const answer = gameValue(qbf, fixed);
    calls.push({ fixed, answer });
    return answer;
  };
  if (!ask([])) return { calls, witness: null };
  const values: boolean[] = [];
  for (let v = 1; v <= formula.n; v++) values.push(!ask([...values, false]));
  return { calls, witness: [false, ...values] };
}

// ---------------------------------------------------------------------------
// 2. Natural proofs: properties of truth tables
// ---------------------------------------------------------------------------

function inputsOf(rows: Rows): number {
  return Math.round(Math.log2(rows.length));
}

/** How far the share of 1s is from one half: 0 for a balanced function, ½ for a constant. */
export function imbalance(rows: Rows): number {
  let ones = 0;
  for (let x = 0; x < rows.length; x++) ones += rows[x];
  return Math.abs(ones / rows.length - 0.5);
}

/** The number of inputs whose flip changes the output, averaged over all rows. */
export function averageSensitivity(rows: Rows): number {
  const n = inputsOf(rows);
  let changes = 0;
  for (let x = 0; x < rows.length; x++) {
    for (let i = 0; i < n; i++) if (rows[x] !== rows[x ^ (1 << i)]) changes++;
  }
  return changes / rows.length;
}

/**
 * The largest correlation with a parity: max over subsets S of the inputs of
 * |E[(−1)^(f(x) + parity of x on S)]|, by a fast Walsh–Hadamard transform.
 * S may be empty, which measures the bias of f itself.
 */
export function largestFourierCoefficient(rows: Rows): number {
  const w = new Int32Array(rows.length);
  for (let x = 0; x < rows.length; x++) w[x] = rows[x] ? -1 : 1;
  for (let half = 1; half < rows.length; half *= 2) {
    for (let x = 0; x < rows.length; x++) {
      if (x & half) continue;
      const a = w[x];
      const b = w[x | half];
      w[x] = a + b;
      w[x | half] = a - b;
    }
  }
  let best = 0;
  for (let s = 0; s < rows.length; s++) best = Math.max(best, Math.abs(w[s]));
  return best / rows.length;
}

/**
 * The degree of the unique polynomial over F₂ (XOR of ANDs of inputs) that
 * computes the function exactly, by a Möbius transform; 0 for a constant.
 */
export function algebraicDegree(rows: Rows): number {
  const c = Uint8Array.from(rows);
  for (let half = 1; half < c.length; half *= 2) {
    for (let x = 0; x < c.length; x++) if (x & half) c[x] ^= c[x ^ half];
  }
  let degree = 0;
  for (let s = 0; s < c.length; s++) if (c[s]) degree = Math.max(degree, popcount(s));
  return degree;
}

/** The function on the free variables that a restriction leaves behind. */
export function restrictRows(rows: Rows, r: Restriction): Rows {
  const free: number[] = [];
  for (let i = 0; i < r.n; i++) if ((r.free >> i) & 1) free.push(i);
  const out = new Uint8Array(1 << free.length);
  const base = r.values & ~r.free;
  for (let y = 0; y < out.length; y++) {
    let x = base;
    for (let j = 0; j < free.length; j++) if ((y >> j) & 1) x |= 1 << free[j];
    out[y] = rows[x];
  }
  return out;
}

const restrictionCache = new Map<number, Restriction[]>();

/**
 * A fixed list of 24 pseudo-random restrictions of n variables, each leaving
 * ⌊n/2⌋ of them free and fixing the others to 0 or 1. Fixed, so that "what
 * survives" is a function of the truth table alone.
 */
export function survivalRestrictions(n: number): Restriction[] {
  let list = restrictionCache.get(n);
  if (!list) {
    list = [];
    let state = scramble(n + 4242);
    const next = () => (state = scramble(state + 0x9e3779b9));
    for (let k = 0; k < 24; k++) {
      let free = 0;
      while (popcount(free) < Math.floor(n / 2)) free |= 1 << next() % n;
      list.push({ n, free, values: next() % (1 << n) & ~free });
    }
    restrictionCache.set(n, list);
  }
  return list;
}

/**
 * What survives a random restriction: the exact decision-tree depth of the
 * restricted function, averaged over the fixed list of restrictions. A
 * function that collapses to a constant scores 0; one that still depends on
 * every free variable in the worst case scores ⌊n/2⌋.
 */
export function restrictionSurvival(rows: Rows): number {
  const n = inputsOf(rows);
  const restrictions = survivalRestrictions(n);
  let total = 0;
  for (const r of restrictions) total += decisionTreeDepth(popcount(r.free), restrictRows(rows, r));
  return total / restrictions.length;
}

export type PropertyId = 'balance' | 'sensitivity' | 'fourier' | 'survival' | 'degree';

export interface TableProperty {
  id: PropertyId;
  name: string;
  /** Axis label for a histogram of the property. */
  axis: string;
  description: string;
  compute: (rows: Rows) => number;
  /** The largest value the property can take on n inputs. */
  max: (n: number) => number;
  /** True if the property only takes whole-number values. */
  integer: boolean;
}

export const TABLE_PROPERTIES: TableProperty[] = [
  {
    id: 'balance',
    name: 'Balance',
    axis: 'distance of the share of 1s from ½',
    description: 'Count the 1s in the truth table. A random function is very nearly balanced.',
    compute: imbalance,
    max: () => 0.5,
    integer: false,
  },
  {
    id: 'sensitivity',
    name: 'Sensitivity',
    axis: 'input flips that change the output, on average',
    description: 'For each row, count the single-input flips that change the output. A random function averages n/2.',
    compute: averageSensitivity,
    max: (n) => n,
    integer: false,
  },
  {
    id: 'fourier',
    name: 'Best parity',
    axis: 'largest correlation with a parity of some inputs',
    description:
      'Compare the function with the parity of every subset of its inputs and keep the best match. A random function matches none of them well.',
    compute: largestFourierCoefficient,
    max: () => 1,
    integer: false,
  },
  {
    id: 'survival',
    name: 'Restriction',
    axis: 'decision-tree depth left after fixing half the inputs',
    description:
      'Fix half the inputs and ask how many of the others must still be read, in the worst case, to know the output. This is the measure behind the proof that parity is not in AC⁰.',
    compute: restrictionSurvival,
    max: (n) => Math.floor(n / 2),
    integer: false,
  },
  {
    id: 'degree',
    name: 'Low-degree fit',
    axis: 'degree of the exact polynomial mod 2',
    description:
      'Write the function as an XOR of ANDs of inputs and take the largest AND. A random function needs degree n or n − 1; a function that a low-degree polynomial fits is special.',
    compute: algebraicDegree,
    max: (n) => n,
    integer: true,
  },
];

/**
 * The distinguishing advantage of the best threshold test: the largest
 * difference, over all thresholds t, between the share of `a` at or below t
 * and the share of `b` at or below t. 0 means no threshold tells the two
 * samples apart; 1 means some threshold separates them perfectly.
 */
export function thresholdAdvantage(a: readonly number[], b: readonly number[]): number {
  if (!a.length || !b.length) return 0;
  const sa = [...a].sort((x, y) => x - y);
  const sb = [...b].sort((x, y) => x - y);
  let i = 0;
  let j = 0;
  let best = 0;
  while (i < sa.length || j < sb.length) {
    const t = Math.min(i < sa.length ? sa[i] : Infinity, j < sb.length ? sb[j] : Infinity);
    while (i < sa.length && sa[i] <= t) i++;
    while (j < sb.length && sb[j] <= t) j++;
    best = Math.max(best, Math.abs(i / sa.length - j / sb.length));
  }
  return best;
}

// ---------------------------------------------------------------------------
// Three sources of functions
// ---------------------------------------------------------------------------

/** A uniformly random function of n inputs: every row of the table is a fair coin. */
export function randomFunction(n: number, rng: Rng): Rows {
  const rows = new Uint8Array(1 << n);
  for (let x = 0; x < rows.length; x++) rows[x] = rng() < 0.5 ? 1 : 0;
  return rows;
}

/**
 * A random formula with the given number of leaves: a random binary tree of
 * AND and OR gates whose leaves are random inputs, each negated or not.
 */
export function randomFormulaFunction(n: number, leaves: number, rng: Rng): Rows {
  const size = 1 << n;
  const build = (count: number): Rows => {
    const out = new Uint8Array(size);
    if (count <= 1) {
      const variable = Math.floor(rng() * n);
      const negated = rng() < 0.5 ? 1 : 0;
      for (let x = 0; x < size; x++) out[x] = ((x >> variable) & 1) ^ negated;
      return out;
    }
    const split = 1 + Math.floor(rng() * (count - 1));
    const and = rng() < 0.5;
    const left = build(split);
    const right = build(count - split);
    for (let x = 0; x < size; x++) out[x] = and ? left[x] & right[x] : left[x] | right[x];
    return out;
  };
  return build(Math.max(1, leaves));
}

/** The width of the toy family's hidden state, and of its key, in bits. */
export const TOY_STATE_BITS = 32;

/** The number of different keys, and so of functions in the toy family at most. */
export const TOY_KEY_COUNT = 2 ** TOY_STATE_BITS;

const TOY_BRANCH = 0x9e3779b9;

function rotl(s: number, k: number): number {
  return ((s << k) | (s >>> (32 - k))) >>> 0;
}

/** The linear mixing step: XOR-shift, then rotate. Invertible, and uses no AND. */
function toyMix(s: number): number {
  return rotl((s ^ (s >>> 3)) >>> 0, 5);
}

/**
 * The output step, the only place the toy uses AND: the XOR over all bit
 * positions j of y_j·y_(j+1)·y_(j+3)·y_(j+11), y_j·y_(j+7) and y_j (positions
 * wrap round). Its degree is 4.
 */
function toyFilter(y: number): number {
  const word = (y & rotl(y, 31) & rotl(y, 29) & rotl(y, 21)) ^ (y & rotl(y, 25)) ^ y;
  return popcount(word >>> 0) & 1;
}

/** How input bit i moves the final state: the branch constant, mixed n − 1 − i more times. */
function toyDeltas(n: number): number[] {
  return Array.from({ length: n }, (_, i) => {
    let d = TOY_BRANCH;
    for (let k = i + 1; k < n; k++) d = toyMix(d);
    return d;
  });
}

/**
 * A toy keyed family, built like a tree: start from the key at the root; at
 * level i mix the state, and if input bit i is 1 also XOR in a constant (the
 * "right child"); at the leaf apply a fixed output step of degree 4. This
 * function walks the tree as defined. NOT cryptographically secure: the mixing
 * is linear, so each function is a polynomial of degree at most 4 over F₂.
 */
export function toyPrfBit(key: number, x: number, n: number): number {
  let s = key >>> 0;
  for (let i = 0; i < n; i++) {
    s = toyMix(s);
    if ((x >> i) & 1) s = (s ^ TOY_BRANCH) >>> 0;
  }
  return toyFilter(s);
}

/** The truth table of the toy family's function with this key. */
export function toyPrf(key: number, n: number): Rows {
  // Mixing is linear, so the final state is (key mixed n times) XOR one delta per input bit set.
  let base = key >>> 0;
  for (let i = 0; i < n; i++) base = toyMix(base);
  const deltas = toyDeltas(n);
  const rows = new Uint8Array(1 << n);
  for (let x = 0; x < rows.length; x++) {
    let s = base;
    for (let i = 0; i < n; i++) if ((x >> i) & 1) s ^= deltas[i];
    rows[x] = toyFilter(s >>> 0);
  }
  return rows;
}

interface WireGate {
  op: 'XOR' | 'AND' | 'NOT';
  /** Wire numbers: 0 … n − 1 are the inputs, n + k is the output of gate k. */
  a: number;
  b: number;
}

export interface WireCircuit {
  n: number;
  gates: WireGate[];
  /** The output wire, or −1 if the function is the constant `constant`. */
  output: number;
  constant: number;
}

/** A proved upper bound on the gates in `toyPrfCircuit` for n inputs: linear in n. */
export function toyCircuitBound(n: number): number {
  // Per state bit: at most n − 1 XORs and a NOT to form it, four ANDs, and three XORs into the output.
  return TOY_STATE_BITS * (n + 7);
}

/**
 * An explicit circuit of XOR, AND and NOT gates, with the key wired in, that
 * computes the toy family's function: each state bit is an XOR of inputs
 * (negated if the key says so), followed by the degree-4 output step.
 */
export function toyPrfCircuit(key: number, n: number): WireCircuit {
  let base = key >>> 0;
  for (let i = 0; i < n; i++) base = toyMix(base);
  const deltas = toyDeltas(n);
  const gates: WireGate[] = [];
  const emit = (op: WireGate['op'], a: number, b = a) => gates.push({ op, a, b }) + n - 1;
  /** A wire or a known constant. */
  type Signal = { wire: number } | { value: number };
  const xor = (p: Signal, q: Signal): Signal => {
    if ('value' in p && 'value' in q) return { value: p.value ^ q.value };
    if ('value' in p) return p.value ? { wire: emit('NOT', (q as { wire: number }).wire) } : q;
    if ('value' in q) return xor(q, p);
    return { wire: emit('XOR', p.wire, q.wire) };
  };
  const and = (p: Signal, q: Signal): Signal => {
    if ('value' in p) return p.value ? q : { value: 0 };
    if ('value' in q) return and(q, p);
    return { wire: emit('AND', p.wire, q.wire) };
  };
  const state: Signal[] = [];
  for (let j = 0; j < TOY_STATE_BITS; j++) {
    let wire = -1;
    for (let i = 0; i < n; i++) {
      if ((deltas[i] >>> j) & 1) wire = wire < 0 ? i : emit('XOR', wire, i);
    }
    const bit = (base >>> j) & 1;
    state.push(wire < 0 ? { value: bit } : bit ? { wire: emit('NOT', wire) } : { wire });
  }
  // rotl(y, 32 − k) has bit j equal to y_(j+k), so the filter reads bits j, j+1, j+3, j+7 and j+11.
  const y = (j: number) => state[j % TOY_STATE_BITS];
  let out: Signal = { value: 0 };
  for (let j = 0; j < TOY_STATE_BITS; j++) {
    out = xor(out, and(and(and(y(j), y(j + 1)), y(j + 3)), y(j + 11)));
    out = xor(out, and(y(j), y(j + 7)));
    out = xor(out, y(j));
  }
  return 'value' in out ? { n, gates, output: -1, constant: out.value } : { n, gates, output: out.wire, constant: 0 };
}

/** Run a wire circuit on the input whose bit i is input i. */
export function evaluateWireCircuit(circuit: WireCircuit, x: number): number {
  if (circuit.output < 0) return circuit.constant;
  const wires = new Uint8Array(circuit.n + circuit.gates.length);
  for (let i = 0; i < circuit.n; i++) wires[i] = (x >> i) & 1;
  circuit.gates.forEach((g, k) => {
    const a = wires[g.a];
    const b = wires[g.b];
    wires[circuit.n + k] = g.op === 'XOR' ? a ^ b : g.op === 'AND' ? a & b : a ^ 1;
  });
  return wires[circuit.output];
}

export type Urn = 'random' | 'formula' | 'toy';

/** Draw one function of n inputs from an urn. `leaves` is the size of the random formulas. */
export function drawFromUrn(urn: Urn, n: number, leaves: number, rng: Rng): Rows {
  if (urn === 'random') return randomFunction(n, rng);
  if (urn === 'formula') return randomFormulaFunction(n, leaves, rng);
  return toyPrf(Math.floor(rng() * TOY_KEY_COUNT), n);
}

// ---------------------------------------------------------------------------
// 3. Arithmetisation
// ---------------------------------------------------------------------------

/**
 * A polynomial in x₁ … xₙ over F_p, stored sparsely. The key of a term is its
 * exponents read as digits in base `base` (x₁ is the lowest digit).
 */
export interface FieldPolynomial {
  n: number;
  p: number;
  base: number;
  terms: Map<number, number>;
}

function multiply(a: Map<number, number>, b: Map<number, number>, p: number): Map<number, number> {
  const out = new Map<number, number>();
  for (const [ka, ca] of a) {
    for (const [kb, cb] of b) {
      // Per-variable degrees never reach `base`, so adding keys adds exponents.
      const value = ((out.get(ka + kb) ?? 0) + ca * cb) % p;
      if (value) out.set(ka + kb, value);
      else out.delete(ka + kb);
    }
  }
  return out;
}

/**
 * Arithmetise a CNF formula: a variable x stays x, ¬x becomes 1 − x, an OR of
 * literals becomes 1 − ∏(1 − literal), and the AND of the clauses becomes
 * their product. The result is expanded into monomials with coefficients in F_p.
 */
export function arithmetise(formula: Formula, p: number): FieldPolynomial {
  const longest = Math.max(1, ...formula.clauses.map((c) => c.length));
  const base = formula.clauses.length * longest + 1;
  let product = new Map<number, number>([[0, 1 % p]]);
  for (const clause of formula.clauses) {
    // ∏ over the clause of (1 − literal): 1 − x for a positive literal, x for a negated one.
    let allFalse = new Map<number, number>([[0, 1 % p]]);
    for (const lit of clause) {
      const x = base ** (Math.abs(lit) - 1);
      const factor = lit > 0 ? new Map([[0, 1 % p], [x, fmod(-1, p)]]) : new Map([[x, 1 % p]]);
      allFalse = multiply(allFalse, factor, p);
    }
    const clausePoly = new Map<number, number>();
    for (const [k, c] of allFalse) clausePoly.set(k, fmod(-c, p));
    const constant = fmod((clausePoly.get(0) ?? 0) + 1, p);
    if (constant) clausePoly.set(0, constant);
    else clausePoly.delete(0);
    product = multiply(product, clausePoly, p);
  }
  return { n: formula.n, p, base, terms: product };
}

/** The exponents of x₁ … xₙ in the term with this key. */
function termExponents(poly: FieldPolynomial, key: number): number[] {
  const exps: number[] = [];
  let k = key;
  for (let i = 0; i < poly.n; i++) {
    exps.push(k % poly.base);
    k = Math.floor(k / poly.base);
  }
  return exps;
}

/** Evaluate the expanded polynomial at a point (point[i] is the value of x_(i+1)). */
export function evaluatePolynomial(poly: FieldPolynomial, point: readonly number[]): number {
  const { p } = poly;
  let total = 0;
  for (const [key, coeff] of poly.terms) {
    let term = coeff;
    termExponents(poly, key).forEach((e, i) => {
      for (let k = 0; k < e; k++) term = (term * fmod(point[i], p)) % p;
    });
    total = (total + term) % p;
  }
  return total;
}

/** Evaluate the arithmetised formula clause by clause, without expanding it. */
export function evaluateArithmetised(formula: Formula, point: readonly number[], p: number): number {
  let product = 1 % p;
  for (const clause of formula.clauses) {
    let allFalse = 1 % p;
    for (const lit of clause) {
      const x = fmod(point[Math.abs(lit) - 1], p);
      allFalse = (allFalse * (lit > 0 ? fmod(1 - x, p) : x)) % p;
    }
    product = (product * fmod(1 - allFalse, p)) % p;
  }
  return product;
}

/** The Boolean point numbered `index`: x₁ is bit 0. */
export function cubePoint(n: number, index: number): number[] {
  return Array.from({ length: n }, (_, i) => (index >> i) & 1);
}

/** The formula's truth value at a 0/1 point. */
export function formulaAt(formula: Formula, point: readonly number[]): boolean {
  return isSatisfied(formula, [false, ...point.map((v) => v === 1)]);
}

/** The sum of the polynomial over all 2ⁿ Boolean points: the number of satisfying assignments, mod p. */
export function sumOverCube(formula: Formula, p: number): number {
  let total = 0;
  for (let index = 0; index < 2 ** formula.n; index++) {
    total = (total + evaluateArithmetised(formula, cubePoint(formula.n, index), p)) % p;
  }
  return total;
}

const SUB = '₀₁₂₃₄₅₆₇₈₉';
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const script = (value: number, digits: string) => String(value).split('').map((d) => digits[Number(d)]).join('');

/** One clause as its polynomial factor, e.g. 1 − (1 − x₁)·x₂·(1 − x₃). */
export function formatClauseFactor(clause: readonly number[]): string {
  const parts = clause.map((lit) => (lit > 0 ? `(1 − x${script(lit, SUB)})` : `x${script(-lit, SUB)}`));
  return `1 − ${parts.join('·')}`;
}

/** The expanded polynomial's monomials, lowest total degree first, each as text like 3x₁²x₃. */
export function formatTerms(poly: FieldPolynomial): string[] {
  const terms = [...poly.terms].map(([key, coeff]) => ({ coeff, exps: termExponents(poly, key) }));
  const degree = (exps: number[]) => exps.reduce((a, b) => a + b, 0);
  terms.sort((s, t) => degree(s.exps) - degree(t.exps) || t.exps.join().localeCompare(s.exps.join()));
  if (!terms.length) return ['0'];
  return terms.map(({ coeff, exps }) => {
    const vars = exps.map((e, i) => (e === 0 ? '' : `x${script(i + 1, SUB)}${e > 1 ? script(e, SUP) : ''}`)).join('');
    return vars ? `${coeff === 1 ? '' : coeff}${vars}` : String(coeff);
  });
}

// ---------------------------------------------------------------------------
// 4. Techniques against barriers
// ---------------------------------------------------------------------------

type BarrierId = 'relativisation' | 'natural' | 'algebrisation';
export type TechniqueId = 'diagonalisation' | 'combinatorial' | 'arithmetisation' | 'geometric' | 'ironic';
export type BarrierStatus = 'blocked' | 'passes' | 'unknown';

export interface Barrier {
  id: BarrierId;
  name: string;
  year: number;
  authors: string;
  /** What kind of proof the barrier rules out. */
  statement: string;
  /** Whether the theorem rests on an unproved assumption. */
  conditional: string | null;
}

export const BARRIERS: Barrier[] = [
  {
    id: 'relativisation',
    name: 'Relativisation',
    year: 1975,
    authors: 'Baker, Gill and Solovay',
    statement: 'A proof that stays valid when every machine is given the same oracle cannot settle P versus NP.',
    conditional: null,
  },
  {
    id: 'natural',
    name: 'Natural proofs',
    year: 1994,
    authors: 'Razborov and Rudich',
    statement:
      'A circuit lower bound proved through a property that is easy to check and holds for most functions cannot reach P/poly.',
    conditional: 'Assumes that pseudorandom functions computable by polynomial-size circuits exist.',
  },
  {
    id: 'algebrisation',
    name: 'Algebrisation',
    year: 2008,
    authors: 'Aaronson and Wigderson',
    statement:
      'A proof that stays valid when machines get an oracle and also its low-degree extension cannot settle P versus NP.',
    conditional: null,
  },
];

export interface Technique {
  id: TechniqueId;
  name: string;
  idea: string;
  /** A result the technique did achieve, or an honest statement that it has none yet. */
  achieved: string;
  credit: string;
  cells: Record<BarrierId, { status: BarrierStatus; note: string }>;
}

export const TECHNIQUES: Technique[] = [
  {
    id: 'diagonalisation',
    name: 'Diagonalisation and simulation',
    idea: 'Build a machine that runs every smaller machine and does the opposite.',
    achieved: 'The time hierarchy theorem: more time solves strictly more problems.',
    credit: 'Hartmanis and Stearns, 1965',
    cells: {
      relativisation: {
        status: 'blocked',
        note: 'Simulating a machine step by step works just as well when both machines hold the same oracle, so the argument proves the same thing in every oracle world.',
      },
      natural: {
        status: 'passes',
        note: 'It aims at one specially built function, not at a property shared by most functions, so it is not “large”.',
      },
      algebrisation: {
        status: 'blocked',
        note: 'An argument that survives any oracle also survives an oracle with its low-degree extension.',
      },
    },
  },
  {
    id: 'combinatorial',
    name: 'Random restrictions and combinatorial circuit arguments',
    idea: 'Look inside the circuit, gate by gate, and show that a simple measure stays small.',
    achieved: 'Parity is not in AC⁰.',
    credit: 'Furst, Saxe and Sipser, 1981; Ajtai, 1983; Håstad, 1986',
    cells: {
      relativisation: {
        status: 'passes',
        note: 'These arguments examine the gates of a circuit directly and do not treat the computation as a black box.',
      },
      natural: {
        status: 'blocked',
        note: 'The measure they use is easy to compute from a truth table and is large for most functions: exactly a natural property.',
      },
      algebrisation: {
        status: 'unknown',
        note: 'The barrier is stated for arguments about machines with oracles and says nothing direct here. Natural proofs is what stops these methods.',
      },
    },
  },
  {
    id: 'arithmetisation',
    name: 'Arithmetisation',
    idea: 'Turn a Boolean formula into a polynomial and evaluate it away from 0 and 1.',
    achieved: 'IP = PSPACE: every problem solvable in polynomial space has an interactive proof.',
    credit: 'Shamir, 1990, building on Lund, Fortnow, Karloff and Nisan',
    cells: {
      relativisation: {
        status: 'passes',
        note: 'IP = PSPACE is true, yet it fails relative to some oracles, so its proof cannot relativise. An oracle has no values at non-Boolean points.',
      },
      natural: {
        status: 'passes',
        note: 'Combined with diagonalisation it has given circuit lower bounds that go through no large, easily checked property.',
      },
      algebrisation: {
        status: 'blocked',
        note: 'Give the machines the oracle’s low-degree extension and every arithmetisation argument still goes through, in worlds where P = NP and in worlds where P ≠ NP.',
      },
    },
  },
  {
    id: 'geometric',
    name: 'Geometric complexity theory',
    idea: 'Recast lower bounds as questions about symmetries in algebraic geometry and representation theory.',
    achieved: 'Deep mathematics, and no separation of complexity classes so far.',
    credit: 'Mulmuley and Sohoni, 2001',
    cells: {
      relativisation: {
        status: 'unknown',
        note: 'Designed in the hope of avoiding it, by working with specific polynomials and their symmetries. Untested until it proves a strong lower bound.',
      },
      natural: {
        status: 'unknown',
        note: 'The hope is that it exploits special symmetries that almost no function has, so that largeness fails. Not established.',
      },
      algebrisation: {
        status: 'unknown',
        note: 'Not known. The programme has not yet produced a result that would test it.',
      },
    },
  },
  {
    id: 'ironic',
    name: 'Algorithms to lower bounds',
    idea: 'Show that a slightly faster satisfiability algorithm for a class of circuits implies a lower bound against that class.',
    achieved: 'NEXP ⊄ ACC⁰: some problem in nondeterministic exponential time has no small constant-depth circuits with modular counting gates.',
    credit: 'Williams, 2011',
    cells: {
      relativisation: {
        status: 'passes',
        note: 'The satisfiability algorithm reads the circuit it is given, which no black-box argument can do.',
      },
      natural: {
        status: 'passes',
        note: 'The lower bound comes from a diagonal argument about one function, not from a property of most functions.',
      },
      algebrisation: {
        status: 'passes',
        note: 'The algorithm exploits the structure of ACC⁰ circuits themselves, which a low-degree extension of an oracle does not supply.',
      },
    },
  },
];
