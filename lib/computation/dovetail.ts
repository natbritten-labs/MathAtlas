/**
 * Dovetailing: listing the programs that halt without ever deciding which ones loop. The programs
 * are counter-machine programs (lib/computation/counter.ts) over two registers, a and b, numbered
 * 0, 1, 2, … in order of length and, within a length, with the first instruction varying fastest,
 * so every program gets a number. Each is started with a = INPUT_A, b = 0.
 *
 * Stage s admits program s − 1 and gives one more step to every admitted program still running.
 * A program that halts after t ≥ 1 steps, admitted at stage i + 1, is listed at stage i + t. Every
 * halting program is listed eventually and no looping program ever is, so the set of halting
 * programs is recursively enumerable (Post 1944), though, by Turing, not decidable.
 */

import { counterRun, counterStart, parseCounterProgram, type CounterProgram, type CounterState } from './counter';

/** Every program runs from a = 10, b = 0. */
export const INPUT_A = 10;

const REGS = ['a', 'b'] as const;

/** Choices for one instruction in a k-instruction program: HALT, INC r j, DEC r j z. */
const choices = (k: number) => 1 + 2 * k + 2 * k * k;

/** Number of programs with exactly k instructions. */
export const programsOfLength = (k: number) => choices(k) ** k;

/** The text of program number n (n ≥ 0). */
export function programText(n: number): string {
  if (!Number.isInteger(n) || n < 0) throw new Error('programs are numbered 0, 1, 2, …');
  let k = 1;
  let rest = n;
  while (rest >= programsOfLength(k)) {
    rest -= programsOfLength(k);
    k++;
  }
  const c = choices(k);
  const digits: number[] = [];
  for (let i = 0; i < k; i++) {
    digits.push(rest % c);
    rest = Math.floor(rest / c);
  }
  const label = (j: number) => `L${j}`;
  return digits
    .map((d, i) => {
      if (d === 0) return `${label(i)}: HALT`;
      d -= 1;
      if (d < 2 * k) return `${label(i)}: INC ${REGS[Math.floor(d / k)]} ${label(d % k)}`;
      d -= 2 * k;
      const reg = REGS[Math.floor(d / (k * k))];
      const r = d % (k * k);
      return `${label(i)}: DEC ${reg} ${label(Math.floor(r / k))} ${label(r % k)}`;
    })
    .join('\n');
}

export interface DovetailEntry {
  index: number;
  program: CounterProgram;
  state: CounterState;
  /** Stage at which it was admitted. */
  admitted: number;
  /** Stage at which it was seen to halt, or null. */
  found: number | null;
}

/** The enumeration in progress. */
export class Dovetailer {
  stage = 0;
  readonly entries: DovetailEntry[] = [];
  /** Indices of halting programs, in the order they were found. */
  readonly found: number[] = [];

  constructor(readonly maxPrograms = 400) {}

  /** Run one stage: admit the next program (up to maxPrograms) and step every running one once. */
  advance(): void {
    this.stage++;
    if (this.entries.length < this.maxPrograms) {
      const index = this.entries.length;
      const program = parseCounterProgram(programText(index));
      const state = counterStart(program, { a: INPUT_A });
      this.entries.push({ index, program, state, admitted: this.stage, found: null });
    }
    for (const e of this.entries) {
      if (e.found !== null) continue;
      if (!e.state.halted) counterRun(e.program, e.state, 1);
      if (e.state.halted) {
        e.found = this.stage;
        this.found.push(e.index);
      }
    }
  }

  /** Run `n` stages. */
  run(n: number): this {
    for (let k = 0; k < n; k++) this.advance();
    return this;
  }

  /** Programs admitted and still running. */
  get running(): number {
    return this.entries.length - this.found.length;
  }
}
