/**
 * A toy model of Turing’s 1936 diagonal argument against a halting decider.
 *
 * Six small programs, each taking a natural number input. Their behaviour on inputs 0–5 is
 * settled here by a proof or by running them, except for one program whose halting is an open
 * problem (it searches for a counterexample to Goldbach’s conjecture). The reader fills in a
 * table of claimed answers, the “oracle”. From any table the diagonal program
 *   D(j): ask the table whether program j halts on input j; if it says yes, loop forever; if no, halt
 * is built, and D’s behaviour differs from row j of the table at column j. So D is not any of the
 * listed programs. If the table came from a real halting decider, D would be a real program and
 * would have to appear in the complete list of all programs, which is the contradiction. This is
 * a model: a finite table cannot list every program, and the demo shows only the diagonal step.
 */

type Behaviour = 'halts' | 'loops' | 'open';

export interface Verdict {
  behaviour: Behaviour;
  why: string;
}

export interface ToyProgram {
  name: string;
  /** What the program does, in words. */
  code: string;
  run: (input: number) => Verdict;
}

export const INPUTS = 6;
const COLLATZ_CAP = 10_000;
const GOLDBACH_LIMIT = 100_000;

/** Collatz from x: steps to reach 1, or null past the cap. */
export function collatzSteps(start: number, cap = COLLATZ_CAP): number | null {
  let x = start;
  for (let s = 0; s <= cap; s++) {
    if (x === 1) return s;
    x = x % 2 === 0 ? x / 2 : 3 * x + 1;
  }
  return null;
}

let sieve: Uint8Array | null = null;
function isPrimeTable(limit: number): Uint8Array {
  if (sieve && sieve.length > limit) return sieve;
  const s = new Uint8Array(limit + 1).fill(1);
  s[0] = 0;
  s[1] = 0;
  for (let p = 2; p * p <= limit; p++) if (s[p]) for (let m = p * p; m <= limit; m += p) s[m] = 0;
  sieve = s;
  return s;
}

/** The first even number in [from, limit] that is not a sum of two primes, or null if there is none. */
export function goldbachCounterexample(from: number, limit = GOLDBACH_LIMIT): number | null {
  const prime = isPrimeTable(limit);
  for (let e = Math.max(4, from + (from % 2)); e <= limit; e += 2) {
    let found = false;
    for (let p = 2; p <= e / 2; p++)
      if (prime[p] && prime[e - p]) {
        found = true;
        break;
      }
    if (!found) return e;
  }
  return null;
}

export const PROGRAMS: ToyProgram[] = [
  { name: 'P₀', code: 'halt', run: () => ({ behaviour: 'halts', why: 'its first instruction is halt' }) },
  { name: 'P₁', code: 'loop forever', run: () => ({ behaviour: 'loops', why: 'it jumps back to itself' }) },
  {
    name: 'P₂',
    code: 'halt if the input is even, else loop',
    run: (j) => (j % 2 === 0 ? { behaviour: 'halts', why: `${j} is even` } : { behaviour: 'loops', why: `${j} is odd` }),
  },
  {
    name: 'P₃',
    code: 'x ← input + 1; while x ≠ 1: halve x if even, else x ← 3x + 1',
    run: (j) => {
      const s = collatzSteps(j + 1);
      return s === null ? { behaviour: 'open', why: 'no answer within the step cap' } : { behaviour: 'halts', why: `ran it: reached 1 after ${s} steps` };
    },
  },
  {
    name: 'P₄',
    code: 'x ← input; while x ≠ 3: x ← x + 1',
    run: (j) => (j <= 3 ? { behaviour: 'halts', why: `counts up from ${j} to 3` } : { behaviour: 'loops', why: `x starts above 3 and only grows` }),
  },
  {
    name: 'P₅',
    code: 'search the even numbers from 4 + 2·input for one that is not a sum of two primes; halt if found',
    run: (j) => {
      const c = goldbachCounterexample(4 + 2 * j);
      return c === null
        ? { behaviour: 'open', why: `none up to ${GOLDBACH_LIMIT.toLocaleString('en-US')} (checked now); halting would refute Goldbach’s conjecture` }
        : { behaviour: 'halts', why: `found ${c}` };
    },
  },
];

/** The table of true behaviours. */
export function trueTable(): Verdict[][] {
  return PROGRAMS.map((p) => Array.from({ length: INPUTS }, (_, j) => p.run(j)));
}

/** The default oracle: the truth where known, and “loops” for the open cases (the conjecture’s guess). */
export function defaultOracle(truth: Verdict[][]): boolean[][] {
  return truth.map((row) => row.map((v) => v.behaviour === 'halts'));
}

/** D’s behaviour on input j: the opposite of what the table claims about program j on input j. */
export function diagonalRow(oracle: readonly (readonly boolean[])[]): boolean[] {
  return Array.from({ length: INPUTS }, (_, j) => !oracle[j][j]);
}

/** The first column where D’s row differs from row k (always k itself). */
export function firstDifference(oracle: readonly (readonly boolean[])[], k: number): number {
  const d = diagonalRow(oracle);
  for (let j = 0; j < INPUTS; j++) if (oracle[k][j] !== d[j]) return j;
  return -1;
}

/** Cells where the table contradicts a settled behaviour. */
export function oracleErrors(oracle: readonly (readonly boolean[])[], truth: Verdict[][]): [number, number][] {
  const out: [number, number][] = [];
  truth.forEach((row, i) =>
    row.forEach((v, j) => {
      if (v.behaviour !== 'open' && (v.behaviour === 'halts') !== oracle[i][j]) out.push([i, j]);
    }),
  );
  return out;
}
