/**
 * One function, five models of computation. Addition and multiplication of natural numbers,
 * computed by a Turing machine (in unary), a register machine (Shepherdson and Sturgis 1963,
 * Lambek 1961), Minsky's two-counter machine (the register machine compiled by
 * compileToTwoCounter), μ-recursive definitions (recursive.ts) and the λ-calculus (Church
 * numerals, lambda.ts). Each runs for real with a step cap; the answers must agree.
 */

import { compileToTwoCounter, counterRun, counterStart, COUNTER_PRESETS, godelPack, godelUnpack, parseCounterProgram, type CounterProgram, type CounterState } from './counter';
import { normalise, parseLambda, readNumeral } from './lambda';
import { evalRec, parseRecursive, RECURSIVE_PRESET } from './recursive';
import { parseTM, TM_PRESETS, TmRun } from './turing';

export type Op = 'add' | 'mult';
export type Model = 'tm' | 'register' | 'twoCounter' | 'mu' | 'lambda';

export const MODELS: readonly { id: Model; label: string }[] = [
  { id: 'tm', label: 'Turing machine' },
  { id: 'register', label: 'Register machine' },
  { id: 'twoCounter', label: 'Two-counter machine' },
  { id: 'mu', label: 'μ-recursive' },
  { id: 'lambda', label: 'λ-term' },
];

/**
 * Unary multiplication: 1ᵃx1ᵇ becomes 1ᵃᵇ. Mark each 1 of a in turn (A); for each, mark each 1 of
 * b (B) and append a 1 after the = sign; unmark b; finally erase everything up to the =.
 */
export const TM_MULTIPLY = `start: s
accept: done
s 1 -> s 1 R
s x -> s x R
s _ -> rw = L
rw 1 -> rw 1 L
rw x -> rw x L
rw = -> rw = L
rw A -> rw A L
rw _ -> a _ R
a A -> a A R
a 1 -> b A R
a x -> ea _ L
b 1 -> b 1 R
b x -> c x R
c B -> c B R
c 1 -> d B R
c = -> r = L
d 1 -> d 1 R
d = -> d = R
d _ -> e 1 L
e 1 -> e 1 L
e = -> e = L
e B -> c B R
r B -> r 1 L
r x -> rw x L
ea A -> ea _ L
ea _ -> cl _ R
cl _ -> cl _ R
cl 1 -> cl _ R
cl = -> done _ R`;

const TM_ADD = TM_PRESETS.find((p) => p.id === 'addition')!.text;

export const tmInput = (op: Op, a: number, b: number) => `${'1'.repeat(a)}${op === 'add' ? '+' : 'x'}${'1'.repeat(b)}`;

export const REGISTER_PROGRAM: Record<Op, string> = { add: COUNTER_PRESETS.add, mult: COUNTER_PRESETS.multiply };
/** The register holding the answer. */
const RESULT_REGISTER: Record<Op, string> = { add: 'a', mult: 'c' };

export const LAMBDA_TERM = (op: Op, a: number, b: number) => `${op === 'add' ? 'PLUS' : 'MULT'} ${a} ${b}`;

export interface ModelResult {
  value: number | null;
  steps: number;
  /** 'done', or 'cap' if the step cap was reached first. */
  stop: 'done' | 'cap';
}

/** A two-counter run in progress, so a demo can run it in chunks. */
export interface TwoCounterRun {
  program: CounterProgram;
  source: CounterProgram;
  state: CounterState;
  /** The packed starting value 2^… 3^… of the source registers. */
  start: bigint;
}

let compiled: Partial<Record<Op, { source: CounterProgram; program: CounterProgram }>> = {};

/** Minsky's construction applied to the register program for op. */
export function twoCounterProgram(op: Op): { source: CounterProgram; program: CounterProgram } {
  if (!compiled[op]) {
    const source = parseCounterProgram(REGISTER_PROGRAM[op]);
    compiled = { ...compiled, [op]: { source, program: compileToTwoCounter(source) } };
  }
  return compiled[op]!;
}

export function startTwoCounter(op: Op, a: number, b: number): TwoCounterRun {
  const { source, program } = twoCounterProgram(op);
  const inputs: Record<string, number> = { a, b };
  const start = godelPack(source.registers.map((r) => inputs[r] ?? 0));
  return { program, source, state: counterStart(program, { x: start, y: 0 }), start };
}

/** Read the answer from a finished two-counter run: the exponent of the result register's prime. */
export function twoCounterValue(op: Op, run: TwoCounterRun): number | null {
  if (!run.state.halted) return null;
  const values = godelUnpack(run.state.regs.x, run.source.registers.length);
  return Number(values[run.source.registers.indexOf(RESULT_REGISTER[op])]);
}

/** Run one model to the end or the cap. */
export function runModel(model: Model, op: Op, a: number, b: number, cap = 5_000_000): ModelResult {
  switch (model) {
    case 'tm': {
      const run = new TmRun(parseTM(op === 'add' ? TM_ADD : TM_MULTIPLY), tmInput(op, a, b));
      run.run(cap);
      return { value: run.halted ? run.marks(0, '1') : null, steps: run.steps, stop: run.halted ? 'done' : 'cap' };
    }
    case 'register': {
      const p = parseCounterProgram(REGISTER_PROGRAM[op]);
      const s = counterRun(p, counterStart(p, { a, b }), cap);
      return { value: s.halted ? Number(s.regs[RESULT_REGISTER[op]]) : null, steps: s.steps, stop: s.halted ? 'done' : 'cap' };
    }
    case 'twoCounter': {
      const run = startTwoCounter(op, a, b);
      counterRun(run.program, run.state, cap);
      return { value: twoCounterValue(op, run), steps: run.state.steps, stop: run.state.halted ? 'done' : 'cap' };
    }
    case 'mu': {
      const prog = parseRecursive(RECURSIVE_PRESET);
      const r = evalRec(prog.byName.get(op)!, [a, b], cap);
      return { value: r.value, steps: r.steps, stop: r.stop === 'done' ? 'done' : 'cap' };
    }
    case 'lambda': {
      const r = normalise(parseLambda(LAMBDA_TERM(op, a, b)), 'normal', Math.min(cap, 100_000));
      return { value: r.stop === 'normal' ? readNumeral(r.term) : null, steps: r.steps, stop: r.stop === 'normal' ? 'done' : 'cap' };
    }
  }
}
