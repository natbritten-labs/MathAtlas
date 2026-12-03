/**
 * Turing machines: the model of computation in which "time" means the
 * number of steps and P versus NP is stated.
 *
 * A machine has a finite set of states, a tape of cells infinite in both
 * directions, and a table that says, for the current state and the symbol
 * under the head, what to write, which way to move and which state to enter.
 * The table may list several options for one (state, symbol) pair, which
 * makes the machine nondeterministic.
 */

export const BLANK = '_';

export type Move = 'L' | 'R' | 'S';

export interface Transition {
  write: string;
  move: Move;
  next: string;
}

export interface TuringMachine {
  name: string;
  description: string;
  start: string;
  accept: string;
  reject: string;
  /** rules[state][symbol] lists the options; one option makes that step deterministic. */
  rules: Record<string, Record<string, Transition[]>>;
  /** Symbols allowed in the input. */
  inputAlphabet: string[];
}

export interface Configuration {
  state: string;
  /** Tape contents by cell index; missing cells are blank. */
  tape: Map<number, string>;
  head: number;
  steps: number;
}

export function initialConfiguration(machine: TuringMachine, input: string): Configuration {
  const tape = new Map<number, string>();
  for (let i = 0; i < input.length; i++) tape.set(i, input[i]);
  return { state: machine.start, tape, head: 0, steps: 0 };
}

export function readSymbol(config: Configuration): string {
  return config.tape.get(config.head) ?? BLANK;
}

export function isHalted(machine: TuringMachine, config: Configuration): boolean {
  return config.state === machine.accept || config.state === machine.reject;
}

/** The options available in a configuration. A missing rule means reject. */
export function options(machine: TuringMachine, config: Configuration): Transition[] {
  if (isHalted(machine, config)) return [];
  return machine.rules[config.state]?.[readSymbol(config)] ?? [{ write: readSymbol(config), move: 'S', next: machine.reject }];
}

/** Apply one transition, returning a new configuration. */
export function applyTransition(config: Configuration, t: Transition): Configuration {
  const tape = new Map(config.tape);
  if (t.write === BLANK) tape.delete(config.head);
  else tape.set(config.head, t.write);
  const head = config.head + (t.move === 'R' ? 1 : t.move === 'L' ? -1 : 0);
  return { state: t.next, tape, head, steps: config.steps + 1 };
}

/** One step of a deterministic machine (the first option is taken). */
function step(machine: TuringMachine, config: Configuration): Configuration {
  const opts = options(machine, config);
  return opts.length === 0 ? config : applyTransition(config, opts[0]);
}

export interface RunResult {
  accepted: boolean;
  halted: boolean;
  steps: number;
  /** Number of distinct tape cells the head visited. */
  space: number;
  final: Configuration;
}

/** Run a deterministic machine until it halts or `maxSteps` is reached. */
export function run(machine: TuringMachine, input: string, maxSteps = 100000): RunResult {
  let config = initialConfiguration(machine, input);
  let lo = 0;
  let hi = 0;
  while (!isHalted(machine, config) && config.steps < maxSteps) {
    config = step(machine, config);
    lo = Math.min(lo, config.head);
    hi = Math.max(hi, config.head);
  }
  return {
    accepted: config.state === machine.accept,
    halted: isHalted(machine, config),
    steps: config.steps,
    space: hi - lo + 1,
    final: config,
  };
}

/** Every configuration of a deterministic run, in order (for drawing a space-time tableau). */
export function history(machine: TuringMachine, input: string, maxSteps = 2000): Configuration[] {
  const out = [initialConfiguration(machine, input)];
  while (!isHalted(machine, out[out.length - 1]) && out.length <= maxSteps) {
    out.push(step(machine, out[out.length - 1]));
  }
  return out;
}

/** The tape between two cell indices as a string, blanks included. */
function tapeWindow(config: Configuration, from: number, to: number): string {
  let s = '';
  for (let i = from; i <= to; i++) s += config.tape.get(i) ?? BLANK;
  return s;
}

/** The non-blank portion of the tape as a string. */
export function tapeContents(config: Configuration): string {
  if (config.tape.size === 0) return '';
  const keys = [...config.tape.keys()];
  return tapeWindow(config, Math.min(...keys), Math.max(...keys));
}

export interface NondeterministicResult {
  accepted: boolean;
  /** Number of configurations explored, over all branches. */
  explored: number;
  /** The sequence of option indices along one accepting branch, if any. */
  acceptingChoices: number[] | null;
  /** True if the search was cut off before every branch halted. */
  truncated: boolean;
}

/**
 * Decide whether some branch of a nondeterministic machine accepts within
 * `maxDepth` steps, by breadth-first search over all branches.
 */
export function runNondeterministic(
  machine: TuringMachine,
  input: string,
  maxDepth = 200,
  maxExplored = 200000,
): NondeterministicResult {
  let frontier: Array<{ config: Configuration; choices: number[] }> = [
    { config: initialConfiguration(machine, input), choices: [] },
  ];
  let explored = 1;
  let truncated = false;
  for (let depth = 0; depth <= maxDepth && frontier.length > 0; depth++) {
    const next: typeof frontier = [];
    for (const { config, choices } of frontier) {
      if (config.state === machine.accept) return { accepted: true, explored, acceptingChoices: choices, truncated };
      if (config.state === machine.reject) continue;
      if (depth === maxDepth) {
        truncated = true;
        continue;
      }
      const opts = options(machine, config);
      for (let i = 0; i < opts.length; i++) {
        if (explored >= maxExplored) {
          truncated = true;
          break;
        }
        next.push({ config: applyTransition(config, opts[i]), choices: [...choices, i] });
        explored++;
      }
    }
    frontier = next;
  }
  return { accepted: false, explored, acceptingChoices: null, truncated };
}

type RuleSpec = Record<string, Record<string, string | string[]>>;

/** Build a machine from compact rules: "write move next", e.g. "x R scan". */
export function machine(
  name: string,
  description: string,
  inputAlphabet: string[],
  start: string,
  spec: RuleSpec,
): TuringMachine {
  const rules: TuringMachine['rules'] = {};
  for (const [state, bySymbol] of Object.entries(spec)) {
    rules[state] = {};
    for (const [symbol, value] of Object.entries(bySymbol)) {
      rules[state][symbol] = (Array.isArray(value) ? value : [value]).map((s) => {
        const [write, move, next] = s.split(' ');
        return { write, move: move as Move, next };
      });
    }
  }
  return { name, description, start, accept: 'accept', reject: 'reject', rules, inputAlphabet };
}

/** Accepts strings of 0s and 1s that read the same in both directions. About n²/2 steps. */
export const PALINDROME = machine('Palindromes', 'Accepts a string of 0s and 1s that reads the same backwards.', ['0', '1'], 'start', {
  start: { '0': '_ R have0', '1': '_ R have1', _: '_ S accept' },
  have0: { '0': '0 R have0', '1': '1 R have0', _: '_ L check0' },
  have1: { '0': '0 R have1', '1': '1 R have1', _: '_ L check1' },
  check0: { '0': '_ L back', _: '_ S accept' },
  check1: { '1': '_ L back', _: '_ S accept' },
  back: { '0': '0 L back', '1': '1 L back', _: '_ R start' },
});

/** Adds 1 to a binary number written most significant bit first. Linear time. */
export const INCREMENT = machine('Add one', 'Adds 1 to a binary number.', ['0', '1'], 'right', {
  right: { '0': '0 R right', '1': '1 R right', _: '_ L carry' },
  carry: { '1': '0 L carry', '0': '1 S accept', _: '1 S accept' },
});

/** Accepts aⁿbⁿ: some a's followed by the same number of b's. */
export const EQUAL_BLOCKS = machine('Equal blocks', 'Accepts some a’s followed by exactly as many b’s.', ['a', 'b'], 'start', {
  start: { a: 'x R findB', y: 'y R tail', _: '_ S accept' },
  findB: { a: 'a R findB', y: 'y R findB', b: 'y L back' },
  back: { a: 'a L back', y: 'y L back', x: 'x R start' },
  tail: { y: 'y R tail', _: '_ S accept' },
});

/**
 * A nondeterministic machine: accepts a string of 0s and 1s containing the
 * same symbol three places apart, by guessing where the pair starts.
 */
export const GUESS_PAIR = machine(
  'Guess a matching pair',
  'Accepts if some symbol equals the one three cells to its right. It guesses where.',
  ['0', '1'],
  'scan',
  {
    scan: { '0': ['0 R scan', '0 R zeroA'], '1': ['1 R scan', '1 R oneA'] },
    zeroA: { '0': '0 R zeroB', '1': '1 R zeroB' },
    zeroB: { '0': '0 R zeroC', '1': '1 R zeroC' },
    zeroC: { '0': '0 S accept' },
    oneA: { '0': '0 R oneB', '1': '1 R oneB' },
    oneB: { '0': '0 R oneC', '1': '1 R oneC' },
    oneC: { '1': '1 S accept' },
  },
);

export const MACHINES: readonly TuringMachine[] = [PALINDROME, INCREMENT, EQUAL_BLOCKS, GUESS_PAIR];

/** All states mentioned by a machine, start first. */
export function statesOf(m: TuringMachine): string[] {
  const set = new Set<string>([m.start]);
  for (const [state, bySymbol] of Object.entries(m.rules)) {
    set.add(state);
    for (const opts of Object.values(bySymbol)) for (const t of opts) set.add(t.next);
  }
  set.add(m.accept);
  set.add(m.reject);
  return [...set];
}

/** All tape symbols a machine can read or write, blank included. */
export function symbolsOf(m: TuringMachine): string[] {
  const set = new Set<string>([BLANK, ...m.inputAlphabet]);
  for (const bySymbol of Object.values(m.rules)) {
    for (const [symbol, opts] of Object.entries(bySymbol)) {
      set.add(symbol);
      for (const t of opts) set.add(t.write);
    }
  }
  return [...set];
}

export function isDeterministic(m: TuringMachine): boolean {
  return Object.values(m.rules).every((bySymbol) => Object.values(bySymbol).every((opts) => opts.length === 1));
}
