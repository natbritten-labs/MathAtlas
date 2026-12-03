/**
 * Measuring machines: what "time" means, how it depends on the model, and
 * the diagonal argument that more time buys more power.
 *
 * Three parts:
 *  1. a fast runner for one-tape machines and the worst-case step count over
 *     every input of a given length (the machine's time complexity);
 *  2. a two-tape machine model with a linear-time palindrome checker, a
 *     random-access checker for scale, and log–log slope fits;
 *  3. a small enumeration of machines, budgeted runs, and the diagonal
 *     language that no machine on the list computes within the budget.
 */
import { mulberry32 } from '@/lib/complexity/cnf';
import {
  BLANK, INCREMENT, PALINDROME, machine, statesOf, symbolsOf, type Move, type Transition, type TuringMachine,
} from './turing';

// ---------------------------------------------------------------------------
// 1. Fast runs and worst-case time
// ---------------------------------------------------------------------------

export interface FastResult {
  accepted: boolean;
  halted: boolean;
  steps: number;
  /** Number of distinct tape cells the head visited. */
  space: number;
}

interface Compiled {
  run: (input: string, maxSteps: number) => FastResult;
}

const MOVE_DELTA: Record<Move, number> = { L: -1, R: 1, S: 0 };

/**
 * Compile a machine's table to integer arrays. Runs agree step for step with
 * `run` in turing.ts (a nondeterministic machine takes its first option, a
 * missing rule rejects in one step) but do not copy the tape at every step.
 */
function compile(m: TuringMachine): Compiled {
  const states = statesOf(m);
  const symbols = symbolsOf(m); // blank is index 0
  const stateIndex = new Map(states.map((s, i) => [s, i]));
  const symbolIndex = new Map(symbols.map((s, i) => [s, i]));
  const K = symbols.length;
  const accept = stateIndex.get(m.accept)!;
  const reject = stateIndex.get(m.reject)!;
  // For each (state, symbol): write, move, next. A missing rule keeps the symbol, stays, and rejects.
  const write = new Int16Array(states.length * K);
  const move = new Int8Array(states.length * K);
  const next = new Int16Array(states.length * K);
  for (let s = 0; s < states.length; s++) {
    for (let a = 0; a < K; a++) {
      const t: Transition | undefined = m.rules[states[s]]?.[symbols[a]]?.[0];
      const at = s * K + a;
      write[at] = t ? symbolIndex.get(t.write)! : a;
      move[at] = t ? MOVE_DELTA[t.move] : 0;
      next[at] = t ? stateIndex.get(t.next)! : reject;
    }
  }
  const start = stateIndex.get(m.start)!;
  let tape = new Uint8Array(0);

  const run = (input: string, maxSteps: number): FastResult => {
    const size = input.length + 2 * maxSteps + 3;
    if (tape.length < size) tape = new Uint8Array(size);
    const origin = maxSteps + 1;
    for (let i = 0; i < input.length; i++) {
      const a = symbolIndex.get(input[i]);
      if (a === undefined) throw new Error(`Symbol ${input[i]} is not in the machine's alphabet`);
      tape[origin + i] = a;
    }
    let head = origin;
    let lo = origin;
    let hi = origin;
    let state = start;
    let steps = 0;
    while (state !== accept && state !== reject && steps < maxSteps) {
      const at = state * K + tape[head];
      tape[head] = write[at];
      head += move[at];
      state = next[at];
      steps++;
      if (head < lo) lo = head;
      else if (head > hi) hi = head;
    }
    tape.fill(0, Math.min(lo, origin), Math.max(hi, origin + input.length) + 1);
    return { accepted: state === accept, halted: state === accept || state === reject, steps, space: hi - lo + 1 };
  };
  return { run };
}

const compiledCache = new WeakMap<TuringMachine, Compiled>();

/** Run a machine without recording the tape: the answer, the step count and the cells visited. */
export function fastRun(m: TuringMachine, input: string, maxSteps = 100000): FastResult {
  let c = compiledCache.get(m);
  if (!c) {
    c = compile(m);
    compiledCache.set(m, c);
  }
  return c.run(input, maxSteps);
}

/** The number of strings of length n over an alphabet. */
export function inputCount(alphabet: readonly string[], n: number): number {
  return alphabet.length ** n;
}

/** The i-th string of length n over an alphabet, in dictionary order (i from 0). */
export function inputAt(alphabet: readonly string[], n: number, i: number): string {
  const k = alphabet.length;
  const chars = new Array<string>(n);
  for (let p = n - 1; p >= 0; p--) {
    chars[p] = alphabet[i % k];
    i = Math.floor(i / k);
  }
  return chars.join('');
}

export interface WorstCaseRow {
  n: number;
  /** The largest number of steps over all inputs of length n. */
  worst: number;
  /** An input on which the worst case happens. */
  worstInput: string;
  /** The largest number of cells visited over all inputs of length n. */
  worstSpace: number;
  inputs: number;
  /** Inputs on which the machine had not halted when the step cap was reached. */
  unhalted: number;
}

export interface WorstCaseScan {
  /** Finished lengths, n = 0, 1, 2, … */
  rows: WorstCaseRow[];
  /** Inputs run so far, and the total to run. */
  done: number;
  total: number;
  /** Run up to `count` more inputs; returns false once every length is finished. */
  advance: (count: number) => boolean;
}

/**
 * Measure a machine's time complexity by running it on every input of each
 * length 0 … maxN, in slices so a caller can keep the page responsive.
 */
export function createWorstCaseScan(m: TuringMachine, maxN: number, maxSteps = 2000): WorstCaseScan {
  const alphabet = m.inputAlphabet;
  let total = 0;
  for (let n = 0; n <= maxN; n++) total += inputCount(alphabet, n);
  let n = 0;
  let i = 0;
  let current: WorstCaseRow = { n: 0, worst: 0, worstInput: '', worstSpace: 0, inputs: 1, unhalted: 0 };
  const scan: WorstCaseScan = {
    rows: [],
    done: 0,
    total,
    advance(count) {
      for (let c = 0; c < count && n <= maxN; c++) {
        const input = inputAt(alphabet, n, i);
        const r = fastRun(m, input, maxSteps);
        if (r.steps > current.worst || i === 0) {
          current.worst = r.steps;
          current.worstInput = input;
        }
        if (r.space > current.worstSpace) current.worstSpace = r.space;
        if (!r.halted) current.unhalted++;
        scan.done++;
        i++;
        if (i === current.inputs) {
          scan.rows.push(current);
          n++;
          i = 0;
          current = { n, worst: 0, worstInput: '', worstSpace: 0, inputs: inputCount(alphabet, n), unhalted: 0 };
        }
      }
      return n <= maxN;
    },
  };
  return scan;
}

/** Worst-case rows for every length 0 … maxN, computed in one go. */
export function worstCase(m: TuringMachine, maxN: number, maxSteps = 2000): WorstCaseRow[] {
  const scan = createWorstCaseScan(m, maxN, maxSteps);
  while (scan.advance(4096));
  return scan.rows;
}

export interface GrowthSummary {
  /** 'constant', 'linear' and 'quadratic' mean the values lie exactly on such a curve. */
  kind: 'constant' | 'linear' | 'quadratic' | 'other';
  /** For the exact kinds: value(n) = a·n² + b·n + c. */
  a: number;
  b: number;
  c: number;
}

/**
 * Do the values at n = 0, 1, 2, … lie exactly on a polynomial of degree at
 * most two? Constant first differences mean a line; constant second
 * differences mean a parabola.
 */
export function summariseGrowth(values: readonly number[]): GrowthSummary {
  const other: GrowthSummary = { kind: 'other', a: 0, b: 0, c: 0 };
  if (values.length < 4) return other;
  const d1 = values.slice(1).map((v, i) => v - values[i]);
  const d2 = d1.slice(1).map((v, i) => v - d1[i]);
  if (!d2.every((v) => v === d2[0])) return other;
  const a = d2[0] / 2;
  const c = values[0];
  const b = d1[0] - a;
  const kind = a !== 0 ? 'quadratic' : b !== 0 ? 'linear' : 'constant';
  return { kind, a, b, c };
}

/** Least-squares slope of log(steps) against log(n): the measured exponent. */
export function fitSlope(points: readonly (readonly [number, number])[]): number {
  const pts = points.filter(([n, s]) => n > 0 && s > 0).map(([n, s]) => [Math.log(n), Math.log(s)]);
  if (pts.length < 2) return NaN;
  const mx = pts.reduce((sum, p) => sum + p[0], 0) / pts.length;
  const my = pts.reduce((sum, p) => sum + p[1], 0) / pts.length;
  let num = 0;
  let den = 0;
  for (const [x, y] of pts) {
    num += (x - mx) * (y - my);
    den += (x - mx) ** 2;
  }
  return num / den;
}

// ---------------------------------------------------------------------------
// 2. Other models: two tapes, and random access
// ---------------------------------------------------------------------------

interface TwoTapeTransition {
  write: [string, string];
  move: [Move, Move];
  next: string;
}

/** A machine with two tapes and a head on each. The input starts on tape 1; tape 2 starts blank. */
export interface TwoTapeMachine {
  name: string;
  start: string;
  accept: string;
  reject: string;
  /** rules[state][a + b] for the symbols a, b under the two heads. A missing rule rejects. */
  rules: Record<string, Record<string, TwoTapeTransition>>;
  inputAlphabet: string[];
}

export interface TwoTapeConfiguration {
  state: string;
  tapes: [Map<number, string>, Map<number, string>];
  heads: [number, number];
  steps: number;
}

function initialTwoTape(m: TwoTapeMachine, input: string): TwoTapeConfiguration {
  const tape = new Map<number, string>();
  for (let i = 0; i < input.length; i++) tape.set(i, input[i]);
  return { state: m.start, tapes: [tape, new Map()], heads: [0, 0], steps: 0 };
}

function twoTapeHalted(m: TwoTapeMachine, c: TwoTapeConfiguration): boolean {
  return c.state === m.accept || c.state === m.reject;
}

/** Apply one step to a configuration, changing it in place. */
function advanceTwoTape(m: TwoTapeMachine, c: TwoTapeConfiguration): void {
  if (twoTapeHalted(m, c)) return;
  const a = c.tapes[0].get(c.heads[0]) ?? BLANK;
  const b = c.tapes[1].get(c.heads[1]) ?? BLANK;
  const t = m.rules[c.state]?.[a + b];
  c.steps++;
  if (!t) {
    c.state = m.reject;
    return;
  }
  for (const k of [0, 1] as const) {
    if (t.write[k] === BLANK) c.tapes[k].delete(c.heads[k]);
    else c.tapes[k].set(c.heads[k], t.write[k]);
    c.heads[k] += MOVE_DELTA[t.move[k]];
  }
  c.state = t.next;
}

/** Every configuration of a two-tape run, in order (for animating both tapes). */
export function historyTwoTape(m: TwoTapeMachine, input: string, maxSteps = 2000): TwoTapeConfiguration[] {
  const out = [initialTwoTape(m, input)];
  while (!twoTapeHalted(m, out[out.length - 1]) && out.length <= maxSteps) {
    const last = out[out.length - 1];
    const next: TwoTapeConfiguration = {
      state: last.state,
      tapes: [new Map(last.tapes[0]), new Map(last.tapes[1])],
      heads: [last.heads[0], last.heads[1]],
      steps: last.steps,
    };
    advanceTwoTape(m, next);
    out.push(next);
  }
  return out;
}

export function runTwoTape(m: TwoTapeMachine, input: string, maxSteps = 100000): { accepted: boolean; halted: boolean; steps: number } {
  const c = initialTwoTape(m, input);
  while (!twoTapeHalted(m, c) && c.steps < maxSteps) advanceTwoTape(m, c);
  return { accepted: c.state === m.accept, halted: twoTapeHalted(m, c), steps: c.steps };
}

/**
 * Palindromes on two tapes in three sweeps: copy the input to tape 2, rewind
 * head 2 to the start while head 1 waits on the last symbol, then walk head 1
 * left and head 2 right, comparing. At most 3n + 3 steps.
 */
function buildTwoTapePalindrome(): TwoTapeMachine {
  const bits = ['0', '1'];
  const any = [...bits, BLANK];
  const rules: TwoTapeMachine['rules'] = { copy: {}, rewind: {}, compare: {} };
  for (const x of bits) {
    rules.copy[x + BLANK] = { write: [x, x], move: ['R', 'R'], next: 'copy' };
    rules.compare[x + x] = { write: [x, x], move: ['L', 'R'], next: 'compare' };
  }
  rules.copy[BLANK + BLANK] = { write: [BLANK, BLANK], move: ['L', 'L'], next: 'rewind' };
  for (const x of any) {
    for (const y of bits) rules.rewind[x + y] = { write: [x, y], move: ['S', 'L'], next: 'rewind' };
    rules.rewind[x + BLANK] = { write: [x, BLANK], move: ['S', 'R'], next: 'compare' };
  }
  rules.compare[BLANK + BLANK] = { write: [BLANK, BLANK], move: ['S', 'S'], next: 'accept' };
  return { name: 'Two-tape palindromes', start: 'copy', accept: 'accept', reject: 'reject', rules, inputAlphabet: bits };
}

export const TWO_TAPE_PALINDROME = buildTwoTapePalindrome();

export interface RamTrace {
  accepted: boolean;
  /** Comparisons made. */
  steps: number;
  /** The pairs of positions compared, in order. */
  pairs: [number, number][];
}

/** Palindromes with random access: compare position i with position n − 1 − i, working inwards. */
export function ramPalindrome(input: string): RamTrace {
  const pairs: [number, number][] = [];
  for (let i = 0, j = input.length - 1; i < j; i++, j--) {
    pairs.push([i, j]);
    if (input[i] !== input[j]) return { accepted: false, steps: pairs.length, pairs };
  }
  return { accepted: true, steps: pairs.length, pairs };
}

export type ModelId = 'oneTape' | 'twoTape' | 'ram';

/** Worst-case steps to recognise a palindrome of length n; the tests check each against exhaustive runs. */
export const PALINDROME_COST: Record<ModelId, (n: number) => number> = {
  oneTape: (n) => ((n + 1) * (n + 2)) / 2,
  twoTape: (n) => 3 * n + 3,
  ram: (n) => Math.floor(n / 2),
};

/** Steps each model really takes on one input (a palindrome is the worst case for all three). */
export function measurePalindrome(model: ModelId, input: string): number {
  const cap = 2 * (input.length + 2) ** 2;
  if (model === 'oneTape') return fastRun(PALINDROME, input, cap).steps;
  if (model === 'twoTape') return runTwoTape(TWO_TAPE_PALINDROME, input, cap).steps;
  return ramPalindrome(input).steps;
}

/** The largest n with cost(n) ≤ budget, for a non-decreasing cost. Returns −1 if even cost(0) is too much. */
export function largestInputWithin(cost: (n: number) => number, budget: number): number {
  if (cost(0) > budget) return -1;
  let lo = 0;
  let hi = 1;
  while (cost(hi) <= budget && hi < 2 ** 52) {
    lo = hi;
    hi *= 2;
  }
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (cost(mid) <= budget) lo = mid;
    else hi = mid;
  }
  return lo;
}

/**
 * Feed the output of a program taking n^a steps (so at most n^a symbols long)
 * to one taking m^b steps: the second runs for (n^a)^b = n^(ab) steps.
 */
export function polynomialChain(n: number, a: number, b: number): { first: number; second: number; degree: number } {
  const first = n ** a;
  return { first, second: first ** b, degree: a * b };
}

/** log₁₀ of the second running time when both programs take 2^n steps: 2^(2^n). */
export function log10ExponentialChain(n: number): number {
  return 2 ** n * Math.log10(2);
}

// ---------------------------------------------------------------------------
// 3. An enumeration of machines and the diagonal argument
// ---------------------------------------------------------------------------

/** The i-th binary string (i from 1) in order of length, then dictionary order: ε, 0, 1, 00, 01, … */
export function binaryString(i: number): string {
  return (i).toString(2).slice(1);
}

const BITS = ['0', '1'];

const ACCEPT_ALL = machine('Yes to everything', 'Accepts at once, whatever the input.', BITS, 's', {
  s: { '0': '0 S accept', '1': '1 S accept', _: '_ S accept' },
});
const REJECT_ALL = machine('No to everything', 'Rejects at once, whatever the input.', BITS, 's', {
  s: { '0': '0 S reject', '1': '1 S reject', _: '_ S reject' },
});
const RUN_FOREVER = machine('Never halts', 'Walks right for ever and never answers.', BITS, 's', {
  s: { '0': '0 R s', '1': '1 R s', _: '_ R s' },
});
const STARTS_WITH_ONE = machine('Starts with 1', 'Accepts if the first symbol is 1.', BITS, 's', {
  s: { '1': '1 S accept' },
});
const ENDS_IN_ZERO = machine('Ends in 0', 'Walks to the right-hand end and accepts if the last symbol is 0.', BITS, 'right', {
  right: { '0': '0 R right', '1': '1 R right', _: '_ L last' },
  last: { '0': '0 S accept' },
});
const EVEN_ONES = machine('Even number of 1s', 'Accepts if the number of 1s is even.', BITS, 'even', {
  even: { '0': '0 R even', '1': '1 R odd', _: '_ S accept' },
  odd: { '0': '0 R odd', '1': '1 R even' },
});
const CONTAINS_11 = machine('Contains 11', 'Accepts if two 1s appear side by side.', BITS, 'scan', {
  scan: { '0': '0 R scan', '1': '1 R one' },
  one: { '0': '0 R scan', '1': '1 S accept' },
});
const EVEN_LENGTH = machine('Even length', 'Accepts if the input has an even number of symbols.', BITS, 'even', {
  even: { '0': '0 R odd', '1': '1 R odd', _: '_ S accept' },
  odd: { '0': '0 R even', '1': '1 R even' },
});
const LOOP_ON_ONE = machine('Stuck on a 1', 'Accepts a string of 0s; on meeting a 1 it stays there for ever.', BITS, 'scan', {
  scan: { '0': '0 R scan', '1': '1 S scan', _: '_ S accept' },
});
const ZEROS_THEN_ONES = machine('Equal blocks', 'Accepts some 0s followed by exactly as many 1s, crossing them off in pairs.', BITS, 'start', {
  start: { '0': 'x R find', y: 'y R tail', _: '_ S accept' },
  find: { '0': '0 R find', y: 'y R find', '1': 'y L back' },
  back: { '0': '0 L back', y: 'y L back', x: 'x R start' },
  tail: { y: 'y R tail', _: '_ S accept' },
});
/** Adds 1 over and over until the number overflows: about 2ⁿ additions on n zeros. */
const COUNT_UP = machine('Count to overflow', 'Treats the input as a binary number and adds 1 until every digit has overflowed, then accepts.', BITS, 'right', {
  right: { '0': '0 R right', '1': '1 R right', _: '_ L carry' },
  carry: { '1': '0 L carry', '0': '1 R right', _: '_ S accept' },
});
const SAME_ENDS = machine('Same first and last', 'Accepts if the first and last symbols agree.', BITS, 'start', {
  start: { '0': '0 R to0', '1': '1 R to1', _: '_ S accept' },
  to0: { '0': '0 R to0', '1': '1 R to0', _: '_ L end0' },
  to1: { '0': '0 R to1', '1': '1 R to1', _: '_ L end1' },
  end0: { '0': '0 S accept' },
  end1: { '1': '1 S accept' },
});
const ALTERNATING = machine('Alternating', 'Accepts if no two neighbouring symbols are equal.', BITS, 'start', {
  start: { '0': '0 R was0', '1': '1 R was1', _: '_ S accept' },
  was0: { '1': '1 R was1', _: '_ S accept' },
  was1: { '0': '0 R was0', _: '_ S accept' },
});
const THERE_AND_BACK = machine('There and back', 'Walks to the right-hand end, walks all the way back, and then accepts.', BITS, 'out', {
  out: { '0': '0 R out', '1': '1 R out', _: '_ L home' },
  home: { '0': '0 L home', '1': '1 L home', _: '_ S accept' },
});

/** A machine with two working states whose table is filled in by a seeded random number generator. */
function randomMachine(seed: number): TuringMachine {
  const rng = mulberry32(seed);
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rng() * xs.length)];
  const spec: Record<string, Record<string, string>> = { A: {}, B: {} };
  for (const state of ['A', 'B']) {
    for (const symbol of ['0', '1', BLANK]) {
      const next = pick(['A', 'B', 'A', 'B', 'accept', 'reject']);
      spec[state][symbol] = `${pick(['0', '1', BLANK])} ${pick(['L', 'R'])} ${next}`;
    }
  }
  return machine(`Random table ${seed}`, 'Two working states with a table filled in at random.', BITS, 'A', spec);
}

/**
 * A fixed list of small machines over {0, 1}. Order matters for the diagonal:
 * machine i meets input wᵢ, so the slow machines sit where the inputs are longer.
 */
export const ENUMERATION: readonly TuringMachine[] = [
  ACCEPT_ALL, STARTS_WITH_ONE, RUN_FOREVER, EVEN_LENGTH, ZEROS_THEN_ONES, EVEN_ONES, CONTAINS_11, COUNT_UP,
  PALINDROME, REJECT_ALL, THERE_AND_BACK, ENDS_IN_ZERO, { ...PALINDROME, name: 'Palindromes again' }, LOOP_ON_ONE,
  INCREMENT, { ...COUNT_UP, name: 'Count to overflow again' }, SAME_ENDS, ALTERNATING,
  randomMachine(1), randomMachine(2), randomMachine(3), randomMachine(4), randomMachine(5), randomMachine(6),
];

/** Why a machine is not well formed, or null if it is: every rule must lead somewhere and stay inside the symbol set. */
export function malformation(m: TuringMachine): string | null {
  const known = new Set([...Object.keys(m.rules), m.accept, m.reject]);
  if (!known.has(m.start)) return `start state ${m.start} has no rules`;
  for (const [state, bySymbol] of Object.entries(m.rules)) {
    if (state === m.accept || state === m.reject) return `halting state ${state} has rules`;
    for (const [symbol, opts] of Object.entries(bySymbol)) {
      if (symbol.length !== 1) return `symbol ${symbol} is not a single character`;
      if (opts.length === 0) return `${state} on ${symbol} lists no option`;
      for (const t of opts) {
        if (!known.has(t.next)) return `${state} on ${symbol} goes to unknown state ${t.next}`;
        if (t.write.length !== 1) return `${state} on ${symbol} writes ${t.write}`;
        if (!(t.move in MOVE_DELTA)) return `${state} on ${symbol} moves ${t.move}`;
      }
    }
  }
  return null;
}

type Outcome = 'accept' | 'reject' | 'running';

export interface BudgetedResult {
  /** What the machine has said when the budget runs out. */
  outcome: Outcome;
  /** Steps used, never more than the budget. */
  steps: number;
  /** Steps the machine needs to finish on this input, or null if it never does (or we stopped looking). */
  needs: number | null;
}

/** A row of the table: something whose behaviour on input w_column within a step budget can be worked out. */
export interface ListedMachine {
  name: string;
  description: string;
  /** True for a diagonal machine appended to the list. */
  diagonal: boolean;
  /** Behaviour on the column-th binary string (columns count from 1) within `budget` steps. */
  within: (column: number, budget: number) => BudgetedResult;
}

/** We stop looking for a halt after this many steps and report `needs: null`. */
const PATIENCE = 20000;

export function listed(m: TuringMachine): ListedMachine {
  const cache = new Map<number, FastResult>();
  return {
    name: m.name,
    description: m.description,
    diagonal: false,
    within(column, budget) {
      let full = cache.get(column);
      if (!full) {
        full = fastRun(m, binaryString(column), PATIENCE);
        cache.set(column, full);
      }
      const needs = full.halted ? full.steps : null;
      if (needs !== null && needs <= budget) return { outcome: full.accepted ? 'accept' : 'reject', steps: needs, needs };
      return { outcome: 'running', steps: budget, needs };
    },
  };
}

/**
 * Steps our model charges a clocked simulator for each step it simulates,
 * and once more for setting up. A toy constant: a real universal machine on
 * one tape pays a factor that grows with the size of the simulated machine,
 * and keeping the clock costs a further logarithmic factor.
 */
export const SIMULATION_OVERHEAD = 3;

/**
 * The diagonal language for a list and a budget: D accepts wᵢ unless machine
 * i accepts wᵢ within the budget. (Still running counts as "did not accept".)
 */
export function diagonalRow(list: readonly ListedMachine[], budget: number): boolean[] {
  return list.map((m, i) => m.within(i + 1, budget).outcome !== 'accept');
}

/**
 * A machine that decides the diagonal language of `list` with itself added at
 * the end: on input wᵢ it simulates machine i on wᵢ for `budget` steps against
 * a clock and answers the opposite. Each simulated step costs
 * SIMULATION_OVERHEAD real steps. On its own input it is simulating itself,
 * which cannot finish inside the budget, so the clock runs out and it accepts.
 * Inputs beyond the list name no machine and are rejected.
 */
export function diagonalMachine(list: readonly ListedMachine[], budget: number, name = 'D'): ListedMachine {
  const self = list.length + 1;
  const full = (column: number): { accepted: boolean; needs: number } => {
    if (column > self) return { accepted: false, needs: SIMULATION_OVERHEAD };
    if (column === self) return { accepted: true, needs: SIMULATION_OVERHEAD * (budget + 1) };
    const sim = list[column - 1].within(column, budget);
    return { accepted: sim.outcome !== 'accept', needs: SIMULATION_OVERHEAD * (sim.steps + 1) };
  };
  return {
    name,
    description: `Simulates machine i on input i for ${budget} steps against a clock and answers the opposite.`,
    diagonal: true,
    within(column, allowed) {
      const { accepted, needs } = full(column);
      if (needs <= allowed) return { outcome: accepted ? 'accept' : 'reject', steps: needs, needs };
      return { outcome: 'running', steps: allowed, needs };
    },
  };
}

/** The whole table: row i, column j is machine i on input wⱼ within the budget. */
export function outcomeTable(list: readonly ListedMachine[], columns: number, budget: number): BudgetedResult[][] {
  return list.map((m) => Array.from({ length: columns }, (_, j) => m.within(j + 1, budget)));
}

/** The most steps the diagonal machine for this list and budget needs on any of the first `columns` inputs. */
export function diagonalCost(list: readonly ListedMachine[], budget: number, columns: number): number {
  const d = diagonalMachine(list, budget);
  let worst = 0;
  for (let j = 1; j <= columns; j++) worst = Math.max(worst, d.within(j, Infinity).needs ?? 0);
  return worst;
}
