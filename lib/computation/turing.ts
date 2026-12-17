/**
 * Turing machines (Turing, "On computable numbers, with an application to the
 * Entscheidungsproblem", Proc. London Math. Soc., 1936), single- and multi-tape, with a plain-text
 * rule format that readers can edit.
 *
 * Text format, one rule per line:
 *
 *     state read -> next write move
 *
 * e.g. `carry 1 -> carry 0 L`. For a k-tape machine, `read` and `write` have k characters and
 * `move` has k letters: `copy a_ -> copy aa RR`. Moves are L, R or S (stay). `_` is the blank
 * (unless the machine sets another). In a read pattern `*` matches any symbol; in a write `*`
 * leaves the symbol alone. Optional header lines: `start: q0`, `accept: yes`, `reject: no`,
 * `blank: 0`. A machine halts when no rule applies; it accepts if it halts in an accept state.
 */

export type Move = 'L' | 'R' | 'S';

export interface TmRule {
  state: string;
  read: string;
  next: string;
  write: string;
  moves: Move[];
  /** 1-based line in the source text, for highlighting. */
  line: number;
}

export interface TuringMachine {
  tapes: number;
  start: string;
  accept: string[];
  reject: string[];
  blank: string;
  rules: TmRule[];
  /** Every state named in the rules, in order of first appearance. */
  states: string[];
}

export class TmError extends Error {
  constructor(
    message: string,
    readonly line: number,
  ) {
    super(message);
  }
}

const MAX_RULES = 400;

/** Parse machine text. Throws TmError (with a 1-based line) on bad input. */
export function parseTM(text: string): TuringMachine {
  const rules: TmRule[] = [];
  let start: string | null = null;
  let accept: string[] = [];
  let reject: string[] = [];
  let blank = '_';
  let tapes = 0;
  const states: string[] = [];
  const note = (s: string) => !states.includes(s) && states.push(s);
  const lines = text.split('\n');
  for (let k = 0; k < lines.length; k++) {
    const line = lines[k].replace(/#.*$/, '').trim();
    if (!line) continue;
    const header = /^(start|accept|reject|blank)\s*:\s*(.*)$/i.exec(line);
    if (header) {
      const value = header[2].trim();
      const key = header[1].toLowerCase();
      if (key === 'start') start = value;
      else if (key === 'accept') accept = value.split(/[\s,]+/).filter(Boolean);
      else if (key === 'reject') reject = value.split(/[\s,]+/).filter(Boolean);
      else {
        if ([...value].length !== 1) throw new TmError('the blank must be one character', k + 1);
        blank = value;
      }
      continue;
    }
    const m = /^(\S+)\s+(\S+)\s*(?:->|→)\s*(\S+)\s+(\S+)\s+(\S+)$/.exec(line);
    if (!m) throw new TmError('a rule looks like: state read -> next write move', k + 1);
    const [, state, read, next, write, move] = m;
    const width = [...read].length;
    if (tapes === 0) tapes = width;
    if (width !== tapes || [...write].length !== tapes || move.length !== tapes) {
      throw new TmError(`every rule needs ${tapes} symbol${tapes > 1 ? 's' : ''} read, written and moved`, k + 1);
    }
    if (tapes > 4) throw new TmError('at most 4 tapes', k + 1);
    const moves = [...move.toUpperCase()].map((c) => (c === 'N' ? 'S' : c));
    if (!moves.every((c) => c === 'L' || c === 'R' || c === 'S')) throw new TmError('moves are L, R or S', k + 1);
    rules.push({ state, read, next, write, moves: moves as Move[], line: k + 1 });
    note(state);
    note(next);
    if (rules.length > MAX_RULES) throw new TmError(`at most ${MAX_RULES} rules`, k + 1);
  }
  if (rules.length === 0) throw new TmError('type at least one rule', 1);
  for (const s of [...accept, ...reject]) note(s);
  const startState = start ?? rules[0].state;
  note(startState);
  return { tapes, start: startState, accept, reject, blank, rules, states };
}

/** Rule text for a machine (the inverse of parseTM, up to spacing and comments). */
export function tmToText(m: TuringMachine): string {
  const head = [`start: ${m.start}`];
  if (m.accept.length) head.push(`accept: ${m.accept.join(' ')}`);
  if (m.reject.length) head.push(`reject: ${m.reject.join(' ')}`);
  if (m.blank !== '_') head.push(`blank: ${m.blank}`);
  return [...head, ...m.rules.map((r) => `${r.state} ${r.read} -> ${r.next} ${r.write} ${r.moves.join('')}`)].join('\n');
}

/** One tape that grows in both directions. Cells hold single characters. */
class Tape {
  cells: string[];
  /** Index in `cells` of position 0. */
  origin: number;
  head = 0;
  constructor(
    readonly blank: string,
    input = '',
  ) {
    this.cells = [...input];
    this.origin = 0;
    if (this.cells.length === 0) this.cells.push(blank);
  }
  read(): string {
    return this.cells[this.head + this.origin] ?? this.blank;
  }
  write(c: string) {
    this.ensure(this.head);
    this.cells[this.head + this.origin] = c;
  }
  ensure(pos: number) {
    while (pos + this.origin < 0) {
      this.cells.unshift(this.blank);
      this.origin++;
    }
    while (pos + this.origin >= this.cells.length) this.cells.push(this.blank);
  }
  at(pos: number): string {
    return this.cells[pos + this.origin] ?? this.blank;
  }
  /** Leftmost and rightmost non-blank positions, or null for a blank tape. */
  extent(): [number, number] | null {
    let lo = -1;
    let hi = -1;
    for (let i = 0; i < this.cells.length; i++) {
      if (this.cells[i] !== this.blank) {
        if (lo < 0) lo = i;
        hi = i;
      }
    }
    return lo < 0 ? null : [lo - this.origin, hi - this.origin];
  }
  contents(): string {
    const e = this.extent();
    if (!e) return '';
    let s = '';
    for (let p = e[0]; p <= e[1]; p++) s += this.at(p);
    return s;
  }
}

export interface TmSnapshot {
  state: string;
  steps: number;
  heads: number[];
  /** For each tape, the window of cells [from, from + cells.length). */
  windows: { from: number; cells: string[] }[];
  halted: boolean;
  /** The rule about to be used (null if none applies). */
  rule: TmRule | null;
}

/** A machine running on an input. */
export class TmRun {
  readonly tapes: Tape[];
  state: string;
  steps = 0;
  halted = false;
  /** Rules grouped by state, exact patterns first. */
  private byState: Map<string, TmRule[]>;

  constructor(
    readonly machine: TuringMachine,
    input: string | string[] = '',
  ) {
    const inputs = Array.isArray(input) ? input : [input];
    this.tapes = Array.from({ length: machine.tapes }, (_, i) => new Tape(machine.blank, inputs[i] ?? ''));
    this.state = machine.start;
    this.byState = new Map();
    for (const r of machine.rules) {
      const list = this.byState.get(r.state) ?? [];
      list.push(r);
      this.byState.set(r.state, list);
    }
    // Exact patterns before wildcards, so a specific rule wins over a catch-all.
    for (const list of this.byState.values()) list.sort((a, b) => wild(a.read) - wild(b.read));
    this.halted = this.ruleFor() === null;
  }

  /** The rule that applies now, or null (the machine halts). */
  ruleFor(): TmRule | null {
    const list = this.byState.get(this.state);
    if (!list) return null;
    const syms = this.tapes.map((t) => t.read());
    for (const r of list) {
      let ok = true;
      const read = [...r.read];
      for (let i = 0; i < syms.length; i++) {
        if (read[i] !== '*' && read[i] !== syms[i]) {
          ok = false;
          break;
        }
      }
      if (ok) return r;
    }
    return null;
  }

  /** Take one step. Returns false if the machine had already halted. */
  step(): boolean {
    if (this.halted) return false;
    const r = this.ruleFor();
    if (!r) {
      this.halted = true;
      return false;
    }
    const write = [...r.write];
    this.tapes.forEach((t, i) => {
      if (write[i] !== '*') t.write(write[i]);
      t.head += r.moves[i] === 'L' ? -1 : r.moves[i] === 'R' ? 1 : 0;
      t.ensure(t.head);
    });
    this.state = r.next;
    this.steps++;
    if (this.ruleFor() === null) this.halted = true;
    return true;
  }

  /** Run up to `n` steps; returns the number taken. */
  run(n: number): number {
    let k = 0;
    while (k < n && this.step()) k++;
    return k;
  }

  get accepted(): boolean {
    return this.halted && this.machine.accept.includes(this.state);
  }

  get rejected(): boolean {
    return this.halted && (this.machine.reject.includes(this.state) || (this.machine.accept.length > 0 && !this.machine.accept.includes(this.state)));
  }

  /** The non-blank contents of a tape. */
  output(tape = 0): string {
    return this.tapes[tape].contents();
  }

  /** Symbol at a position of a tape. */
  cell(tape: number, pos: number): string {
    return this.tapes[tape].at(pos);
  }

  head(tape = 0): number {
    return this.tapes[tape].head;
  }

  /** Number of non-blank cells on a tape. */
  marks(tape = 0, symbol?: string): number {
    const t = this.tapes[tape];
    return t.cells.filter((c) => (symbol === undefined ? c !== t.blank : c === symbol)).length;
  }

  /** A window of `width` cells on each tape centred to keep the written part and the head in view. */
  snapshot(width = 21): TmSnapshot {
    const windows = this.tapes.map((t) => {
      const e = t.extent();
      let from = t.head - Math.floor(width / 2);
      if (e && e[1] - e[0] + 1 <= width) {
        const lo = Math.min(e[0], t.head);
        const hi = Math.max(e[1], t.head);
        if (hi - lo + 1 <= width) from = lo - Math.floor((width - (hi - lo + 1)) / 2);
      }
      return { from, cells: Array.from({ length: width }, (_, j) => t.at(from + j)) };
    });
    return { state: this.state, steps: this.steps, heads: this.tapes.map((t) => t.head), windows, halted: this.halted, rule: this.halted ? null : this.ruleFor() };
  }
}

const wild = (read: string) => [...read].filter((c) => c === '*').length;

export interface TmResult {
  halted: boolean;
  accepted: boolean;
  steps: number;
  output: string;
  state: string;
}

/** Run to a halt or a step cap. */
export function runTM(m: TuringMachine, input: string | string[] = '', maxSteps = 100_000): TmResult {
  const run = new TmRun(m, input);
  run.run(maxSteps);
  return { halted: run.halted, accepted: run.accepted, steps: run.steps, output: run.output(), state: run.state };
}

export interface SimulationCost {
  /** Steps of the k-tape machine. */
  multiSteps: number;
  /** Head moves of the one-tape simulation. */
  singleSteps: number;
  halted: boolean;
}

/**
 * The cost of simulating a k-tape machine on one tape with k tracks (Hartmanis and Stearns 1965;
 * Hopcroft and Ullman's textbook construction). The single head starts each simulated step at the
 * leftmost head marker, sweeps right to the rightmost marker to read what every head sees, then
 * sweeps back writing and moving each marker (two extra moves per marker that moves). The k-tape
 * machine is run for real; the one-tape head moves are counted exactly for that sweep schedule.
 */
export function singleTapeSimulationCost(m: TuringMachine, input: string | string[], maxSteps = 200_000): SimulationCost {
  const run = new TmRun(m, input);
  let single = 0;
  while (!run.halted && run.steps < maxSteps) {
    const before = run.tapes.map((t) => t.head);
    const lo = Math.min(...before);
    const hi = Math.max(...before);
    if (!run.step()) break;
    const after = run.tapes.map((t) => t.head);
    const moved = after.filter((h, i) => h !== before[i]).length;
    single += hi - lo + (hi - Math.min(...after)) + 2 * moved;
  }
  return { multiSteps: run.steps, singleSteps: single, halted: run.halted };
}

/** Convert a two-symbol machine in bbchallenge notation (e.g. "1RB1LB_1LA1RZ") to rule text. */
export function bbToText(code: string): string {
  const groups = code.trim().split('_');
  if (groups.length < 1 || groups.length > 8 || groups.some((g) => !/^([01][LR][A-Z]|---){2}$/.test(g))) {
    throw new TmError('not a machine in bbchallenge notation', 1);
  }
  const names = 'ABCDEFGH';
  const lines = ['start: A', 'accept: H', 'blank: 0'];
  groups.forEach((g, s) => {
    for (const sym of [0, 1]) {
      const t = g.slice(sym * 3, sym * 3 + 3);
      if (t === '---') continue;
      const nextLetter = t[2];
      const next = names.indexOf(nextLetter) >= 0 && names.indexOf(nextLetter) < groups.length ? nextLetter : 'H';
      lines.push(`${names[s]} ${sym} -> ${next} ${t[0]} ${t[1]}`);
    }
  });
  return lines.join('\n');
}

export interface TmPreset {
  id: string;
  label: string;
  text: string;
  /** A sensible first input. */
  input: string;
  note: string;
}

export const TM_PRESETS: readonly TmPreset[] = [
  {
    id: 'increment',
    label: 'Binary increment',
    input: '1011',
    note: 'Adds one to a binary number: run to the right end, then turn trailing 1s into 0s until a 0 or blank becomes 1.',
    text: `start: right
accept: done
right 0 -> right 0 R
right 1 -> right 1 R
right _ -> carry _ L
carry 1 -> carry 0 L
carry 0 -> done 1 L
carry _ -> done 1 L`,
  },
  {
    id: 'palindrome',
    label: 'Palindromes',
    input: 'abba',
    note: 'Accepts palindromes over a and b: erase the first symbol, remember it in the state, run to the far end and check the last symbol matches, erase it, return, repeat.',
    text: `start: start
accept: yes
reject: no
start a -> haveA _ R
start b -> haveB _ R
start _ -> yes _ R
haveA a -> haveA a R
haveA b -> haveA b R
haveA _ -> checkA _ L
haveB a -> haveB a R
haveB b -> haveB b R
haveB _ -> checkB _ L
checkA a -> back _ L
checkA b -> no b S
checkA _ -> yes _ S
checkB b -> back _ L
checkB a -> no a S
checkB _ -> yes _ S
back a -> back a L
back b -> back b L
back _ -> start _ R`,
  },
  {
    id: 'addition',
    label: 'Unary addition',
    input: '111+11',
    note: 'Adds numbers written in unary: replace the + with a 1, then erase the last 1. Three ones plus two ones leaves five.',
    text: `start: scan
accept: done
scan 1 -> scan 1 R
scan + -> scan 1 R
scan _ -> erase _ L
erase 1 -> done _ L
erase _ -> done _ S`,
  },
  {
    id: 'copy',
    label: 'Copy',
    input: '111',
    note: 'Copies a block of ones: mark a 1 as X, carry it to the far end, come back for the next, and finally turn the Xs back into 1s. 1ⁿ becomes 1ⁿ01ⁿ.',
    text: `start: init
accept: done
init 1 -> init 1 R
init _ -> rewind 0 L
rewind 1 -> rewind 1 L
rewind _ -> pick _ R
pick 1 -> carry X R
pick 0 -> restore 0 L
carry 1 -> carry 1 R
carry 0 -> carry 0 R
carry _ -> back 1 L
back 1 -> back 1 L
back 0 -> back 0 L
back X -> pick X R
restore X -> restore 1 L
restore _ -> done _ R`,
  },
];

/** A two-tape palindrome checker: copy, rewind one head, compare forwards against backwards. */
export const TWO_TAPE_PALINDROME = `start: copy
accept: yes
reject: no
copy a_ -> copy aa RR
copy b_ -> copy bb RR
copy __ -> rew __ LL
rew a* -> rew ** LS
rew b* -> rew ** LS
rew _* -> cmp ** RS
cmp aa -> cmp ** RL
cmp bb -> cmp ** RL
cmp ab -> no ** SS
cmp ba -> no ** SS
cmp _* -> yes ** SS`;
