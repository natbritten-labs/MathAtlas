/**
 * What would change if P = NP: the machinery behind the "If P Equals NP" lesson.
 *
 *  1. A small formal system (Hofstadter's MIU strings on a page of fixed
 *     width) with a proof checker that does one rule application per step and
 *     a breadth-first proof search that counts every candidate it tries.
 *  2. Levin's universal search over a list of solver strategies, each given a
 *     time share that halves with its place in the list; and the crossover
 *     between a polynomial and an exponential running time.
 *  3. Learning as search: the smallest formula consistent with labelled
 *     examples, read off the census of every four-input function.
 */
import { type Assignment, type Formula, isSatisfied, mulberry32 } from '@/lib/complexity/cnf';
import { createSolver } from './cook-levin';
import type { Census } from './lower-bounds';

// ---------------------------------------------------------------------------
// 1. A formal system: MIU strings
// ---------------------------------------------------------------------------

/** The single axiom. */
export const MIU_AXIOM = 'MI';
/** Lines of a proof may be at most this many symbols long (the width of the page). */
export const MIU_WIDTH = 24;
/** The searcher gives up on proofs longer than this many steps. */
export const MIU_MAX_PROOF = 12;

/** The four rules of inference; x and y stand for any run of symbols. */
export const MIU_RULES = [
  { name: 'Rule 1', pattern: 'xI → xIU', meaning: 'a line ending in I may have U added' },
  { name: 'Rule 2', pattern: 'Mx → Mxx', meaning: 'everything after the M may be doubled' },
  { name: 'Rule 3', pattern: 'xIIIy → xUy', meaning: 'III may be replaced by U' },
  { name: 'Rule 4', pattern: 'xUUy → xy', meaning: 'UU may be deleted' },
] as const;

/** A string the system can talk about: M, then one or more of I and U, within the page width. */
export function isWellFormed(line: string): boolean {
  return line.length >= 2 && line.length <= MIU_WIDTH && /^M[IU]+$/.test(line);
}

/**
 * Apply rule `rule` (0 to 3) to `line` at symbol position `pos`, or return
 * null if it does not apply there. Rule 1 acts at the last symbol, rule 2 at
 * the M, rules 3 and 4 at the first symbol of the III or UU they consume.
 */
export function applyRule(line: string, rule: number, pos: number): string | null {
  let result: string | null = null;
  if (rule === 0) {
    if (pos === line.length - 1 && line[pos] === 'I') result = `${line}U`;
  } else if (rule === 1) {
    if (pos === 0) result = line + line.slice(1);
  } else if (rule === 2) {
    if (pos >= 1 && line.substr(pos, 3) === 'III') result = `${line.slice(0, pos)}U${line.slice(pos + 3)}`;
  } else if (rule === 3) {
    if (pos >= 1 && line.substr(pos, 2) === 'UU') result = line.slice(0, pos) + line.slice(pos + 2);
  }
  return result !== null && isWellFormed(result) ? result : null;
}

/** One line of a proof: which rule was applied to the line above, where, and what it gave. */
export interface ProofStep {
  rule: number;
  pos: number;
  line: string;
}

/** A proof is the list of rule applications that leads from the axiom to the theorem. */
export type Proof = ProofStep[];

/** Every line that follows from `line` in one step, in a fixed order. */
export function successors(line: string): ProofStep[] {
  const out: ProofStep[] = [];
  const push = (rule: number, pos: number) => {
    const next = applyRule(line, rule, pos);
    if (next !== null) out.push({ rule, pos, line: next });
  };
  push(0, line.length - 1);
  push(1, 0);
  for (let p = 1; p + 3 <= line.length; p++) push(2, p);
  for (let p = 1; p + 2 <= line.length; p++) push(3, p);
  return out;
}

export interface ProofCheck {
  valid: boolean;
  /** Index of the first step that fails, or null. A proof that ends on the wrong line fails at its length. */
  failedAt: number | null;
  reason: string | null;
  /** Rule applications examined before stopping. */
  stepsChecked: number;
  /** Symbols read: for each step examined, the line above and the line claimed. */
  symbolsRead: number;
}

/**
 * Check a proof of `theorem`: redo each rule application and compare. The work
 * is one application per step, so it is linear in the size of the proof.
 */
export function checkProof(theorem: string, proof: Proof): ProofCheck {
  let above = MIU_AXIOM;
  let symbolsRead = 0;
  for (let i = 0; i < proof.length; i++) {
    const step = proof[i];
    symbolsRead += above.length + step.line.length;
    const expected = applyRule(above, step.rule, step.pos);
    if (expected === null) {
      const reason = `${MIU_RULES[step.rule]?.name ?? 'That rule'} does not apply to ${above} there`;
      return { valid: false, failedAt: i, reason, stepsChecked: i + 1, symbolsRead };
    }
    if (expected !== step.line) {
      const reason = `${MIU_RULES[step.rule].name} turns ${above} into ${expected}, not ${step.line}`;
      return { valid: false, failedAt: i, reason, stepsChecked: i + 1, symbolsRead };
    }
    above = step.line;
  }
  if (above !== theorem) {
    const reason = `The proof ends on ${above}, not on ${theorem}`;
    return { valid: false, failedAt: proof.length, reason, stepsChecked: proof.length, symbolsRead };
  }
  return { valid: true, failedAt: null, reason: null, stepsChecked: proof.length, symbolsRead };
}

/** A copy of a proof with one symbol of one line flipped between I and U. */
export function corruptProof(proof: Proof, step: number, symbol: number): Proof {
  return proof.map((s, i) => {
    if (i !== step || symbol < 1 || symbol >= s.line.length) return s;
    const flipped = s.line[symbol] === 'I' ? 'U' : 'I';
    return { ...s, line: s.line.slice(0, symbol) + flipped + s.line.slice(symbol + 1) };
  });
}

/** Counts for one length of proof during a search. */
interface SearchLayer {
  /** Lines first reached by a proof of exactly this length. */
  newLines: number;
  /** Rule applications tried while extending every shorter proof by one step. */
  candidates: number;
}

/**
 * A breadth-first search for a proof, pausable. Lines are numbered in the
 * order they are first derived; `layerStart[d]` is the first line whose
 * shortest proof has d steps.
 */
export interface ProofSearch {
  target: string;
  maxDepth: number;
  lines: string[];
  parent: number[];
  rule: number[];
  pos: number[];
  index: Map<string, number>;
  layerStart: number[];
  /** layers[d] describes proofs of length d; layers[0] is the axiom alone. */
  layers: SearchLayer[];
  cursor: number;
  /** Rule applications tried in total. */
  candidates: number;
  /** The line number of the target once derived, or −1. */
  found: number;
  done: boolean;
}

export function createProofSearch(target: string, maxDepth = MIU_MAX_PROOF): ProofSearch {
  const hit = target === MIU_AXIOM;
  return {
    target,
    maxDepth,
    lines: [MIU_AXIOM],
    parent: [-1],
    rule: [-1],
    pos: [-1],
    index: new Map([[MIU_AXIOM, 0]]),
    layerStart: [0, 1],
    layers: [{ newLines: 1, candidates: 0 }, { newLines: 0, candidates: 0 }],
    cursor: 0,
    candidates: 0,
    found: hit ? 0 : -1,
    done: hit || maxDepth < 1,
  };
}

/**
 * Try about `maxCandidates` more rule applications. Returns true while the
 * search is still going. Proofs are tried shortest first, so the first proof
 * found is a shortest one.
 */
export function advanceProofSearch(s: ProofSearch, maxCandidates: number): boolean {
  let budget = maxCandidates;
  while (!s.done && budget > 0) {
    const depth = s.layers.length - 1;
    if (s.cursor >= s.layerStart[depth]) {
      // Every proof of length depth − 1 has been extended.
      if (depth >= s.maxDepth || s.layers[depth].newLines === 0) {
        s.done = true;
        break;
      }
      s.layerStart.push(s.lines.length);
      s.layers.push({ newLines: 0, candidates: 0 });
      continue;
    }
    const from = s.cursor++;
    const layer = s.layers[depth];
    for (const step of successors(s.lines[from])) {
      budget--;
      s.candidates++;
      layer.candidates++;
      if (s.index.has(step.line)) continue;
      const id = s.lines.length;
      s.index.set(step.line, id);
      s.lines.push(step.line);
      s.parent.push(from);
      s.rule.push(step.rule);
      s.pos.push(step.pos);
      layer.newLines++;
      if (step.line === s.target) {
        s.found = id;
        s.done = true;
        break;
      }
    }
  }
  return !s.done;
}

/** The number of steps in the shortest proof of line number `id`. */
export function searchDepthOf(s: ProofSearch, id: number): number {
  let d = 0;
  for (let at = id; s.parent[at] >= 0; at = s.parent[at]) d++;
  return d;
}

/** The line numbers from the axiom down to `id`. */
export function searchPath(s: ProofSearch, id: number): number[] {
  const path: number[] = [];
  for (let at = id; at >= 0; at = s.parent[at]) path.push(at);
  return path.reverse();
}

/** The proof the search found, or null if it has not found one. */
export function foundProof(s: ProofSearch): Proof | null {
  if (s.found < 0) return null;
  return searchPath(s, s.found)
    .slice(1)
    .map((id) => ({ rule: s.rule[id], pos: s.pos[id], line: s.lines[id] }));
}

/** Search to the end in one go: a shortest proof of `target`, or null if none has at most `maxDepth` steps. */
export function findProof(target: string, maxDepth = MIU_MAX_PROOF): { proof: Proof | null; search: ProofSearch } {
  const search = createProofSearch(target, maxDepth);
  while (advanceProofSearch(search, 1e6));
  return { proof: foundProof(search), search };
}

/** The number of I symbols, which no rule can ever make a multiple of three. */
export function iCount(line: string): number {
  let count = 0;
  for (const ch of line) if (ch === 'I') count++;
  return count;
}

// ---------------------------------------------------------------------------
// 2a. Levin's universal search
// ---------------------------------------------------------------------------

/** A program being run one step at a time. A step may print a candidate assignment. */
interface StrategyRun {
  step(): Assignment | null;
}

export interface Strategy {
  id: string;
  name: string;
  blurb: string;
  /** True for strategies that actually search; false for the ones that only fill the list. */
  real: boolean;
  start(formula: Formula, seed: number): StrategyRun;
}

function constantRun(make: (formula: Formula) => Assignment): Strategy['start'] {
  return (formula) => {
    const answer = make(formula);
    return { step: () => answer };
  };
}

function counterRun(up: boolean): Strategy['start'] {
  return (formula) => {
    const n = formula.n;
    const a: Assignment = new Array(n + 1).fill(!up);
    a[0] = false;
    let first = true;
    return {
      step: () => {
        if (first) first = false;
        else {
          let v = n;
          while (v >= 1 && a[v] === up) a[v--] = !up;
          if (v >= 1) a[v] = up;
        }
        return a;
      },
    };
  };
}

/** The clause numbered from `from` onward (wrapping round) that `a` leaves unsatisfied, or −1. */
function unsatisfiedFrom(formula: Formula, a: Assignment, from: number): number {
  const m = formula.clauses.length;
  for (let k = 0; k < m; k++) {
    const ci = (from + k) % m;
    const c = formula.clauses[ci];
    let ok = false;
    for (let j = 0; j < c.length; j++) {
      const lit = c[j];
      if (lit > 0 ? a[lit] : !a[-lit]) {
        ok = true;
        break;
      }
    }
    if (!ok) return ci;
  }
  return -1;
}

/** A random walk: flip a variable of some unsatisfied clause; with `restarts`, start afresh every 3n flips. */
function walkRun(restarts: boolean): Strategy['start'] {
  return (formula, seed) => {
    const rng = mulberry32(seed);
    const n = formula.n;
    const m = formula.clauses.length;
    const a: Assignment = [false];
    const scramble = () => {
      for (let v = 1; v <= n; v++) a[v] = rng() < 0.5;
    };
    scramble();
    let flips = 0;
    return {
      step: () => {
        if (m === 0) return a;
        const ci = unsatisfiedFrom(formula, a, Math.floor(rng() * m));
        if (ci < 0) return a;
        if (restarts && flips >= 3 * n) {
          scramble();
          flips = 0;
          return null;
        }
        const c = formula.clauses[ci];
        const v = Math.abs(c[Math.floor(rng() * c.length)]);
        a[v] = !a[v];
        flips++;
        return null;
      },
    };
  };
}

/** Backtracking with unit propagation; one step sets one variable. `flip` makes it try false first. */
function dpllRun(flip: boolean): Strategy['start'] {
  return (formula) => {
    const solver = createSolver(
      flip ? { n: formula.n, clauses: formula.clauses.map((c) => c.map((lit) => -lit)) } : formula,
    );
    let answer: Assignment | null = null;
    return {
      step: () => {
        if (answer) return answer;
        if (solver.run(1) !== 'sat') return null;
        const model = solver.model() as Assignment;
        answer = flip ? model.map((value, v) => (v === 0 ? false : !value)) : model;
        return answer;
      },
    };
  };
}

/**
 * The stand-in for "all programs": a dozen strategies, most of them useless.
 * None of them ever halts: a program with nothing left to do repeats itself,
 * as most programs in a real enumeration would loop or print rubbish.
 */
export const STRATEGIES: Strategy[] = [
  {
    id: 'all-false',
    name: 'Print all-false',
    blurb: 'prints the all-false assignment again and again',
    real: false,
    start: constantRun(({ n }) => new Array(n + 1).fill(false)),
  },
  { id: 'idle', name: 'Loop forever', blurb: 'never prints anything', real: false, start: () => ({ step: () => null }) },
  {
    id: 'count-up',
    name: 'Count upward',
    blurb: 'prints every assignment in counting order, which succeeds only after exponentially many steps',
    real: false,
    start: counterRun(true),
  },
  {
    id: 'all-true',
    name: 'Print all-true',
    blurb: 'prints the all-true assignment again and again',
    real: false,
    start: constantRun(({ n }) => [false, ...new Array(n).fill(true)]),
  },
  {
    id: 'random',
    name: 'Random guesses',
    blurb: 'prints a fresh random assignment at every step',
    real: false,
    start: (formula, seed) => {
      const rng = mulberry32(seed);
      const a: Assignment = [false];
      return {
        step: () => {
          for (let v = 1; v <= formula.n; v++) a[v] = rng() < 0.5;
          return a;
        },
      };
    },
  },
  {
    id: 'alternate',
    name: 'Print stripes',
    blurb: 'prints true, false, true, false, … again and again',
    real: false,
    start: constantRun(({ n }) => [false, ...Array.from({ length: n }, (_, i) => i % 2 === 0)]),
  },
  {
    id: 'count-down',
    name: 'Count downward',
    blurb: 'prints every assignment from all-true downward',
    real: false,
    start: counterRun(false),
  },
  {
    id: 'majority',
    name: 'Majority vote',
    blurb: 'sets each variable the way most of its clauses want, and prints that for ever',
    real: false,
    start: constantRun((formula) => {
      const votes = new Array(formula.n + 1).fill(0);
      for (const c of formula.clauses) for (const lit of c) votes[Math.abs(lit)] += lit > 0 ? 1 : -1;
      return votes.map((v, i) => i > 0 && v >= 0);
    }),
  },
  {
    id: 'dpll',
    name: 'Backtracking (DPLL)',
    blurb: 'sets variables one at a time, propagates forced values, and backs up at a dead end',
    real: true,
    start: dpllRun(false),
  },
  {
    id: 'walk-restart',
    name: 'Random walk, restarts',
    blurb: 'flips a variable of an unsatisfied clause, starting afresh every 3n flips',
    real: true,
    start: walkRun(true),
  },
  {
    id: 'dpll-false',
    name: 'Backtracking, false first',
    blurb: 'the same backtracking search, trying false before true',
    real: true,
    start: dpllRun(true),
  },
  {
    id: 'walk',
    name: 'Random walk',
    blurb: 'flips a variable of an unsatisfied clause, never starting afresh',
    real: true,
    start: walkRun(false),
  },
];

export function strategyById(id: string): Strategy {
  const found = STRATEGIES.find((s) => s.id === id);
  if (!found) throw new Error(`No strategy called ${id}`);
  return found;
}

/** The list with one strategy moved to place `position` (counting from 1); the rest keep their order. */
export function orderWith(id: string, position: number, base: readonly Strategy[] = STRATEGIES): Strategy[] {
  const rest = base.filter((s) => s.id !== id);
  const at = Math.max(0, Math.min(rest.length, position - 1));
  return [...rest.slice(0, at), strategyById(id), ...rest.slice(at)];
}

/** Each strategy's random seed depends on the strategy, not on its place in the list. */
function strategySeed(strategy: Strategy, seed: number): number {
  let h = seed >>> 0;
  for (const ch of strategy.id) h = (Math.imul(h ^ ch.charCodeAt(0), 0x9e3779b1) + 0x7f4a7c15) >>> 0;
  return h;
}

/**
 * The number of steps a strategy needs, running alone, before it prints an
 * assignment that passes the check; null if it has not done so within `cap`.
 */
export function soloTime(strategy: Strategy, formula: Formula, seed: number, cap = 1e6): number | null {
  const run = strategy.start(formula, strategySeed(strategy, seed));
  for (let t = 1; t <= cap; t++) {
    const out = run.step();
    if (out && isSatisfied(formula, out)) return t;
  }
  return null;
}

export interface UniversalSearch {
  formula: Formula;
  order: Strategy[];
  runs: StrategyRun[];
  /** Steps each program has been given. */
  steps: number[];
  /** Candidate answers each program has printed, all of them checked. */
  outputs: number[];
  /** Steps given in total. */
  total: number;
  /** Candidates handed to the verifier in total. */
  checks: number;
  /** Place in the list (from 0) of the program whose answer passed, or −1. */
  winner: number;
  solution: Assignment | null;
  /** The program that ran most recently, and whether it printed anything. */
  last: { lane: number; printed: boolean } | null;
}

export function createUniversalSearch(formula: Formula, order: readonly Strategy[], seed: number): UniversalSearch {
  return {
    formula,
    order: [...order],
    runs: order.map((s) => s.start(formula, strategySeed(s, seed))),
    steps: order.map(() => 0),
    outputs: order.map(() => 0),
    total: 0,
    checks: 0,
    winner: -1,
    solution: null,
    last: null,
  };
}

/**
 * Give out up to `maxSteps` more steps. The next step always goes to the
 * program furthest behind its share, where the program in place i (from 1) is
 * owed 2^−i of the time. Every printed candidate is checked at once, and the
 * search stops at the first that passes. Returns true while still searching.
 */
export function advanceUniversalSearch(u: UniversalSearch, maxSteps: number): boolean {
  const lanes = u.order.length;
  for (let k = 0; k < maxSteps && u.winner < 0; k++) {
    let lane = 0;
    let best = Infinity;
    for (let j = 0; j < lanes; j++) {
      const owed = (u.steps[j] + 1) * 2 ** (j + 1);
      if (owed < best) {
        best = owed;
        lane = j;
      }
    }
    const out = u.runs[lane].step();
    u.steps[lane]++;
    u.total++;
    u.last = { lane, printed: out !== null };
    if (out) {
      u.outputs[lane]++;
      u.checks++;
      if (isSatisfied(u.formula, out)) {
        u.winner = lane;
        u.solution = out.slice();
      }
    }
  }
  return u.winner < 0;
}

/**
 * The guarantee: if the program in place `position` (from 1) would succeed
 * alone in `solo` steps, the whole search takes at most 2^position · solo
 * steps, plus one step of rounding for each program in the list.
 */
export function universalBound(position: number, solo: number, lanes: number): number {
  return 2 ** position * solo + lanes;
}

// ---------------------------------------------------------------------------
// 2b. Polynomial against exponential
// ---------------------------------------------------------------------------

const OPERATIONS_PER_SECOND = 1e9;
const SECONDS_PER_YEAR = 365.25 * 24 * 3600;
/** About 13.8 billion years. */
export const AGE_OF_UNIVERSE_SECONDS = 13.8e9 * SECONDS_PER_YEAR;

/** log₁₀ of c·n^k. */
export function log10Polynomial(c: number, k: number, n: number): number {
  return Math.log10(c) + k * Math.log10(n);
}

/** log₁₀ of base^n. */
export function log10Exponential(base: number, n: number): number {
  return n * Math.log10(base);
}

/**
 * The input size n* beyond which c·n^k stays below base^n for good: the
 * largest real solution of c·n^k = base^n with n ≥ 1. Returns null when the
 * polynomial is never the larger of the two for n ≥ 1.
 */
export function crossover(c: number, k: number, base: number): number | null {
  const gap = (x: number) => log10Polynomial(c, k, x) - log10Exponential(base, x);
  // The gap is concave in x, with its maximum where k/x = ln(base).
  const peak = Math.max(1, k / Math.log(base));
  if (gap(peak) <= 0) return null;
  let lo = peak;
  let hi = 2 * peak + 2;
  while (gap(hi) > 0) hi *= 2;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (gap(mid) > 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** log₁₀ of the seconds needed for 10^log10Ops operations at a billion a second. */
export function log10Seconds(log10Ops: number): number {
  return log10Ops - Math.log10(OPERATIONS_PER_SECOND);
}

/** The largest whole n for which c·n^k operations fit in `seconds` (0 if not even n = 1 does). */
export function largestPolynomialInput(c: number, k: number, seconds: number): number {
  const budget = Math.log10(seconds) + Math.log10(OPERATIONS_PER_SECOND);
  const n = Math.floor(10 ** ((budget - Math.log10(c)) / k) + 1e-9);
  return Math.max(0, n);
}

/** The largest whole n for which base^n operations fit in `seconds`. */
export function largestExponentialInput(base: number, seconds: number): number {
  const budget = Math.log10(seconds) + Math.log10(OPERATIONS_PER_SECOND);
  return Math.max(0, Math.floor(budget / Math.log10(base) + 1e-9));
}

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** 10 to a whole power, written with a raised exponent. */
export function powerOfTen(exponent: number): string {
  const digits = String(Math.abs(exponent))
    .split('')
    .map((d) => SUPERSCRIPT[Number(d)])
    .join('');
  return `10${exponent < 0 ? '⁻' : ''}${digits}`;
}

function rounded(value: number): string {
  return value >= 100 ? Math.round(value).toLocaleString('en-US') : value >= 10 ? value.toFixed(0) : value.toFixed(1);
}

/** A duration given as log₁₀ of seconds, in the largest sensible unit. */
export function formatDuration(log10Sec: number): string {
  if (log10Sec < -9) return 'under a nanosecond';
  const units: Array<[string, number]> = [
    ['nanoseconds', 1e-9],
    ['microseconds', 1e-6],
    ['milliseconds', 1e-3],
    ['seconds', 1],
    ['minutes', 60],
    ['hours', 3600],
    ['days', 86400],
    ['years', SECONDS_PER_YEAR],
  ];
  const log10Years = log10Sec - Math.log10(SECONDS_PER_YEAR);
  if (log10Years >= 6) {
    const e = Math.floor(log10Years + 1e-9);
    const mantissa = 10 ** (log10Years - e);
    return e > 15 ? `${powerOfTen(Math.round(log10Years))} years` : `${mantissa.toFixed(1)} × ${powerOfTen(e)} years`;
  }
  const seconds = 10 ** log10Sec;
  let chosen = units[0];
  for (const unit of units) if (seconds >= unit[1]) chosen = unit;
  return `${rounded(seconds / chosen[1])} ${chosen[0]}`;
}

/** A duration as a multiple of the age of the universe, e.g. "10²⁷³ times" or "a 4.2 × 10⁻⁹ share of". */
export function log10AgesOfUniverse(log10Sec: number): number {
  return log10Sec - Math.log10(AGE_OF_UNIVERSE_SECONDS);
}

// ---------------------------------------------------------------------------
// 3. Learning as search: the smallest consistent formula
// ---------------------------------------------------------------------------

/** The number of inputs of the functions being learned. */
export const LEARN_INPUTS = 4;
const ROWS = 1 << LEARN_INPUTS;
const UNREACHED = 255;

function bitCount(x: number): number {
  let count = 0;
  for (let v = x >>> 0; v; v &= v - 1) count++;
  return count;
}

export interface Explanation {
  /** Truth table of the chosen function. */
  table: number;
  /** Gates in its smallest formula. */
  size: number;
  /** How many consistent functions have a formula that small. */
  ties: number;
}

/**
 * Among the functions that agree with every labelled example, one with the
 * smallest formula. `labelled` is a bitmask of the rows that have a label and
 * `values` holds the labels. Ties go to the function the census reached
 * first. Needs a finished census; returns null if the census is incomplete.
 */
export function smallestConsistent(census: Census, labelled: number, values: number): Explanation | null {
  if (!census.done) return null;
  const want = values & labelled;
  for (let s = 0; s < census.bySize.length; s++) {
    let first = -1;
    let ties = 0;
    for (const t of census.bySize[s]) {
      if ((t & labelled) !== want) continue;
      if (first < 0) first = t;
      ties++;
    }
    if (first >= 0) return { table: first, size: s, ties };
  }
  return null;
}

/** How many functions agree with a set of labelled examples: every unseen row is free. */
export function consistentCount(labelled: number): number {
  return 2 ** (ROWS - bitCount(labelled));
}

/** A function chosen uniformly among those that agree with the labelled examples. */
export function randomConsistent(labelled: number, values: number, rng: () => number): number {
  let t = values & labelled;
  for (let x = 0; x < ROWS; x++) if (!((labelled >>> x) & 1) && rng() < 0.5) t |= 1 << x;
  return t >>> 0;
}

/** How a guess does on the rows that were not labelled. */
export function unseenScore(guess: number, truth: number, labelled: number): { correct: number; unseen: number } {
  const unseenMask = ~labelled & (2 ** ROWS - 1);
  return { correct: bitCount(~(guess ^ truth) & unseenMask), unseen: bitCount(unseenMask) };
}

/**
 * One pass through a random order of the 16 examples. Entry k of each array is
 * the share of still-unseen rows predicted correctly after k examples, for
 * k = 0 … 15: by the smallest consistent formula, and by a consistent function
 * drawn at random.
 */
export function learningTrial(census: Census, target: number, rng: () => number): { occam: number[]; arbitrary: number[] } {
  const order = Array.from({ length: ROWS }, (_, x) => x);
  for (let i = ROWS - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const occam: number[] = [];
  const arbitrary: number[] = [];
  let labelled = 0;
  for (let k = 0; k < ROWS; k++) {
    const best = smallestConsistent(census, labelled, target);
    const a = unseenScore(best ? best.table : 0, target, labelled);
    const b = unseenScore(randomConsistent(labelled, target, rng), target, labelled);
    occam.push(a.correct / a.unseen);
    arbitrary.push(b.correct / b.unseen);
    labelled |= 1 << order[k];
  }
  return { occam, arbitrary };
}

/** A function picked at random among those whose smallest formula has between 2 and `maxSize` gates. */
export function randomSmallRule(census: Census, maxSize: number, rng: () => number): number {
  const pool: number[] = [];
  for (let s = 2; s <= maxSize && s < census.bySize.length; s++) for (const t of census.bySize[s]) pool.push(t);
  return pool.length ? pool[Math.floor(rng() * pool.length)] : 0;
}

/** The smallest formula size of a function, or null if the census has not reached it. */
export function ruleSize(census: Census, table: number): number | null {
  const s = census.size[table];
  return s === UNREACHED ? null : s;
}

/** log₁₀ of the number of Boolean functions of n inputs, 2 to the power 2ⁿ. */
export function log10FunctionCount(n: number): number {
  return 2 ** n * Math.log10(2);
}

/**
 * William Gasarch's polls of theorists: the share who answered that P ≠ NP.
 * Opinion, not evidence.
 */
export const GASARCH_POLLS = [
  { year: 2002, percent: 61 },
  { year: 2012, percent: 83 },
  { year: 2019, percent: 88 },
] as const;
