/**
 * The Cook–Levin theorem as code that runs.
 *
 * Three pieces:
 *  1. Tableaux. A run of a Turing machine written as a grid, one row per
 *     step, and the set of legal 2 × 3 windows that says when such a grid is
 *     a genuine computation.
 *  2. The compiler from (machine, input, time bound) to a CNF formula that
 *     is satisfiable exactly when some branch of the machine accepts within
 *     the bound, and the decoder from a satisfying assignment back to a run.
 *  3. The practical form: a verifier as a circuit, the Tseitin encoding of a
 *     circuit as clauses, and clause splitting down to three literals.
 *
 * A small resumable DPLL solver is included because the demos show the
 * search while it happens; `lib/complexity/dpll.ts` runs to completion in
 * one call and is used in the tests as the reference.
 */

import type { Assignment, Clause, Formula } from '../complexity/cnf';
import type { Graph } from './graphs';
import {
  BLANK,
  applyTransition,
  initialConfiguration,
  isHalted,
  options,
  statesOf,
  symbolsOf,
  type Configuration,
  type Transition,
  type TuringMachine,
} from './turing';

// ---------------------------------------------------------------------------
// Tableaux
// ---------------------------------------------------------------------------

/**
 * What one tableau cell holds: a tape symbol (one character), or, on the cell
 * under the head, the state and the symbol together, written "state:symbol".
 */
export type Cell = string;

export function headCell(state: string, symbol: string): Cell {
  return `${state}:${symbol}`;
}

export function isHeadCell(cell: Cell): boolean {
  return cell.length > 1;
}

/** The tape symbol in a cell, whether or not the head is on it. */
export function cellSymbol(cell: Cell): string {
  return cell[cell.length - 1];
}

/** The state shown in a head cell, or null for a plain symbol. */
export function cellState(cell: Cell): string | null {
  return cell.length > 1 ? cell.slice(0, -2) : null;
}

/**
 * A space–time tableau: rows[t][c] is the content of tape cell lo + c at
 * time t. Cells outside the grid are understood to be blank.
 */
export interface Tableau {
  lo: number;
  rows: Cell[][];
}

/** The options of a machine in a given state reading a given symbol (none once halted). */
export function transitionsOf(machine: TuringMachine, state: string, symbol: string): Transition[] {
  const tape = new Map<number, string>();
  if (symbol !== BLANK) tape.set(0, symbol);
  return options(machine, { state, tape, head: 0, steps: 0 });
}

/** One configuration as a tableau row covering tape cells lo..hi. */
function configurationRow(config: Configuration, lo: number, hi: number): Cell[] {
  const row: Cell[] = [];
  for (let i = lo; i <= hi; i++) {
    const symbol = config.tape.get(i) ?? BLANK;
    row.push(i === config.head ? headCell(config.state, symbol) : symbol);
  }
  return row;
}

export interface RunTableauOptions {
  /** Which option to take at each step; missing entries mean the first option. */
  choices?: readonly number[];
  /** Exactly this many steps (a halted machine repeats its last row). Default: run until it halts. */
  steps?: number;
  /** Tape cells to show. Default: the input and every cell the head visits. */
  lo?: number;
  hi?: number;
}

/** The tableau of one run: deterministic, or one branch picked out by `choices`. */
export function runTableau(machine: TuringMachine, input: string, opts: RunTableauOptions = {}): Tableau {
  const { choices = [], steps } = opts;
  const limit = steps ?? 2000;
  const configs = [initialConfiguration(machine, input)];
  while (configs.length <= limit) {
    const last = configs[configs.length - 1];
    if (isHalted(machine, last)) {
      if (steps === undefined) break;
      configs.push(last);
      continue;
    }
    const opts2 = options(machine, last);
    const choice = choices[configs.length - 1] ?? 0;
    configs.push(applyTransition(last, opts2[Math.min(choice, opts2.length - 1)]));
  }
  const heads = configs.map((c) => c.head);
  const lo = opts.lo ?? Math.min(0, ...heads);
  const hi = opts.hi ?? Math.max(input.length - 1, 0, ...heads);
  return { lo, rows: configs.map((c) => configurationRow(c, lo, hi)) };
}

/**
 * The 2 × 3 window whose middle column is grid column `col`, between rows t
 * and t + 1: [top-left, top-middle, top-right, bottom-left, bottom-middle,
 * bottom-right]. Columns outside the grid read as blank.
 */
export function windowAt(tab: Tableau, t: number, col: number): Cell[] {
  const out: Cell[] = [];
  for (const r of [t, t + 1]) {
    for (const c of [col - 1, col, col + 1]) out.push(tab.rows[r][c] ?? BLANK);
  }
  return out;
}

export function windowKey(window: readonly Cell[]): string {
  return window.join(' ');
}

/**
 * Every 2 × 3 window that can occur in a genuine computation of the machine,
 * as a map from `windowKey` to the six cells. A window is legal when some
 * single step, applied to a tape with one head, produces it; the head may be
 * in the window, next to it (and so able to step in), or nowhere near.
 */
export function legalWindows(machine: TuringMachine): Map<string, Cell[]> {
  const symbols = symbolsOf(machine);
  const states = statesOf(machine);
  const out = new Map<string, Cell[]>();
  const add = (w: Cell[]) => out.set(windowKey(w), w);

  // States a head can be in just after stepping right (it enters a window from the left) or left.
  const fromLeft = new Set<string>();
  const fromRight = new Set<string>();
  for (const q of states) {
    for (const s of symbols) {
      for (const t of transitionsOf(machine, q, s)) {
        if (t.move === 'R') fromLeft.add(t.next);
        if (t.move === 'L') fromRight.add(t.next);
      }
    }
  }

  for (const a of symbols) {
    for (const b of symbols) {
      for (const c of symbols) {
        // No head in the top row: nothing changes, except that a head may step in at either end.
        add([a, b, c, a, b, c]);
        for (const q of fromLeft) add([a, b, c, headCell(q, a), b, c]);
        for (const q of fromRight) add([a, b, c, a, b, headCell(q, c)]);
      }
    }
  }

  for (const q of states) {
    for (const s of symbols) {
      const h = headCell(q, s);
      const trans = transitionsOf(machine, q, s);
      for (const x of symbols) {
        for (const y of symbols) {
          if (trans.length === 0) {
            // A halted machine stays as it is.
            add([h, x, y, h, x, y]);
            add([x, h, y, x, h, y]);
            add([x, y, h, x, y, h]);
          }
          for (const t of trans) {
            const stay = headCell(t.next, t.write);
            // Head on the left cell of the window.
            if (t.move === 'R') add([h, x, y, t.write, headCell(t.next, x), y]);
            else if (t.move === 'L') add([h, x, y, t.write, x, y]);
            else add([h, x, y, stay, x, y]);
            // Head on the middle cell.
            if (t.move === 'R') add([x, h, y, x, t.write, headCell(t.next, y)]);
            else if (t.move === 'L') add([x, h, y, headCell(t.next, x), t.write, y]);
            else add([x, h, y, x, stay, y]);
            // Head on the right cell.
            if (t.move === 'L') add([x, y, h, x, headCell(t.next, y), t.write]);
            else if (t.move === 'R') add([x, y, h, x, y, t.write]);
            else add([x, y, h, x, y, stay]);
          }
        }
      }
    }
  }
  return out;
}

/** Positions [t, column] of the windows of a tableau that are not legal. */
export function illegalWindows(legal: ReadonlyMap<string, unknown>, tab: Tableau): Array<[number, number]> {
  const bad: Array<[number, number]> = [];
  const width = tab.rows[0]?.length ?? 0;
  for (let t = 0; t + 1 < tab.rows.length; t++) {
    for (let col = 0; col < width; col++) {
      if (!legal.has(windowKey(windowAt(tab, t, col)))) bad.push([t, col]);
    }
  }
  return bad;
}

/** True if row 0 of the tableau is the machine's start configuration on this input. */
export function startsCorrectly(machine: TuringMachine, input: string, tab: Tableau): boolean {
  const width = tab.rows[0].length;
  const hi = tab.lo + width - 1;
  if (tab.lo > 0 || hi < Math.max(0, input.length - 1)) return false;
  const start = configurationRow(initialConfiguration(machine, input), tab.lo, hi);
  return start.every((cell, c) => cell === tab.rows[0][c]);
}

/**
 * The local test for a computation: the first row is the start
 * configuration and every 2 × 3 window is legal. Nothing else is checked.
 */
export function isValidComputation(
  machine: TuringMachine,
  input: string,
  tab: Tableau,
  legal: ReadonlyMap<string, unknown> = legalWindows(machine),
): boolean {
  return startsCorrectly(machine, input, tab) && illegalWindows(legal, tab).length === 0;
}

/** True if the accepting state appears somewhere in the tableau. */
export function tableauAccepts(machine: TuringMachine, tab: Tableau): boolean {
  return tab.rows.some((row) => row.some((cell) => cellState(cell) === machine.accept));
}

/**
 * Read a tableau as a run: the option taken at each step until the machine
 * halts, or null if some row does not follow from the one before by a rule.
 */
export function tableauChoices(machine: TuringMachine, input: string, tab: Tableau): number[] | null {
  const hi = tab.lo + tab.rows[0].length - 1;
  let config = initialConfiguration(machine, input);
  const same = (c: Configuration, row: Cell[]) => configurationRow(c, tab.lo, hi).every((cell, i) => cell === row[i]);
  if (!same(config, tab.rows[0])) return null;
  const choices: number[] = [];
  for (let t = 1; t < tab.rows.length; t++) {
    if (isHalted(machine, config)) {
      if (!same(config, tab.rows[t])) return null;
      continue;
    }
    const opts = options(machine, config);
    const pick = opts.findIndex((o) => same(applyTransition(config, o), tab.rows[t]));
    if (pick < 0) return null;
    choices.push(pick);
    config = applyTransition(config, opts[pick]);
  }
  return choices;
}

// ---------------------------------------------------------------------------
// The compiler: (machine, input, time bound) → CNF
// ---------------------------------------------------------------------------

export type ClauseGroup = 'start' | 'cell' | 'moves' | 'accept';

export const CLAUSE_GROUPS: readonly ClauseGroup[] = ['start', 'cell', 'moves', 'accept'];

export interface CompiledTableau {
  machine: TuringMachine;
  input: string;
  /** Time bound: the tableau has rows 0..time. */
  time: number;
  /** Leftmost tape cell and number of columns. */
  lo: number;
  width: number;
  /** Everything a cell can hold: the tape symbols, then every state-over-symbol pair. */
  contents: Cell[];
  formula: Formula;
  /** Clauses are emitted group by group: group g is clauses[from..to). */
  groups: Record<ClauseGroup, { from: number; to: number }>;
}

/** The contents a tableau cell can hold for this machine. */
export function cellContents(machine: TuringMachine): Cell[] {
  const symbols = symbolsOf(machine);
  const out: Cell[] = [...symbols];
  for (const q of statesOf(machine)) for (const s of symbols) out.push(headCell(q, s));
  return out;
}

/**
 * The tape cells a head can reach in `time` steps, extended to cover the
 * input. A machine that never moves left needs nothing left of cell 0.
 */
export function cellRange(machine: TuringMachine, inputLength: number, time: number): { lo: number; hi: number } {
  let left = false;
  let right = false;
  for (const bySymbol of Object.values(machine.rules)) {
    for (const opts of Object.values(bySymbol)) {
      for (const t of opts) {
        if (t.move === 'L') left = true;
        if (t.move === 'R') right = true;
      }
    }
  }
  return { lo: left ? -time : 0, hi: Math.max(inputLength - 1, right ? time : 0, 0) };
}

/** The variable "at time t, grid column c holds contents[k]" (1-based, as in DIMACS). */
export function tableauVariable(compiled: Pick<CompiledTableau, 'width' | 'contents'>, t: number, c: number, k: number): number {
  return 1 + (t * compiled.width + c) * compiled.contents.length + k;
}

/** The (time, column, content) a variable stands for. */
export function describeVariable(compiled: CompiledTableau, v: number): { t: number; col: number; content: Cell } {
  const size = compiled.contents.length;
  const cell = Math.floor((v - 1) / size);
  return { t: Math.floor(cell / compiled.width), col: cell % compiled.width, content: compiled.contents[(v - 1) % size] };
}

/** How a head content's options group by what they leave on the head's own cell. */
function headOutcomes(machine: TuringMachine, state: string, symbol: string) {
  const trans = transitionsOf(machine, state, symbol);
  /** Plain symbol left behind → the moves that leave it, as "L state" / "R state". */
  const moving = new Map<string, Set<string>>();
  /** Contents left by the options that keep the head where it is. */
  const staying = new Set<Cell>();
  const leftTargets = new Set<string>();
  const rightTargets = new Set<string>();
  for (const t of trans) {
    if (t.move === 'S') {
      staying.add(headCell(t.next, t.write));
      continue;
    }
    if (!moving.has(t.write)) moving.set(t.write, new Set());
    moving.get(t.write)!.add(`${t.move} ${t.next}`);
    (t.move === 'L' ? leftTargets : rightTargets).add(t.next);
  }
  return { halted: trans.length === 0, moving, staying, leftTargets, rightTargets };
}

/**
 * Compile "some branch of this machine accepts this input within `time`
 * steps" into a CNF formula.
 *
 * Variables: one per (time, cell, content). Clauses, in four groups:
 *  - start:  row 0 is the start configuration (one unit clause per cell);
 *  - cell:   every cell holds at least one content and no two;
 *  - moves:  each row follows from the one above. For every cell: (a) a head
 *            does one of the things its rule allows, on its own cell and on
 *            the neighbour it steps to; (b) a symbol with no head on it stays
 *            put; (c) a head appears only where a rule could have sent it.
 *            Each clause mentions cells inside one 2 × 3 window, and together
 *            they hold exactly when every window is legal;
 *  - accept: the accepting state appears somewhere (one long clause).
 */
export function compileTableau(machine: TuringMachine, input: string, time: number): CompiledTableau {
  const { lo, hi } = cellRange(machine, input.length, time);
  const width = hi - lo + 1;
  const symbols = symbolsOf(machine);
  const states = statesOf(machine);
  const contents = cellContents(machine);
  const index = new Map(contents.map((c, k) => [c, k]));
  const size = contents.length;
  const X = (t: number, c: number, content: Cell) => 1 + (t * width + c) * size + index.get(content)!;
  const inGrid = (c: number) => c >= 0 && c < width;
  const halting = (q: string) => q === machine.accept || q === machine.reject;

  const clauses: Clause[] = [];
  const groups = {} as CompiledTableau['groups'];

  // Start.
  let from = 0;
  const start = configurationRow(initialConfiguration(machine, input), lo, hi);
  for (let c = 0; c < width; c++) clauses.push([X(0, c, start[c])]);
  groups.start = { from, to: clauses.length };

  // One thing per cell.
  from = clauses.length;
  for (let t = 0; t <= time; t++) {
    for (let c = 0; c < width; c++) {
      const base = 1 + (t * width + c) * size;
      clauses.push(Array.from({ length: size }, (_, k) => base + k));
      for (let j = 0; j < size; j++) for (let k = j + 1; k < size; k++) clauses.push([-(base + j), -(base + k)]);
    }
  }
  groups.cell = { from, to: clauses.length };

  // Legal moves. Precompute what depends only on the machine.
  from = clauses.length;
  const heads = states.flatMap((q) => symbols.map((s) => ({ q, s, cell: headCell(q, s), out: headOutcomes(machine, q, s) })));
  /** For a head content appearing at (t + 1, c): where it can have come from, as [column offset, content]. */
  const sources = new Map<Cell, Array<[number, Cell]>>();
  for (const q of states) for (const s of symbols) sources.set(headCell(q, s), halting(q) ? [[0, headCell(q, s)]] : []);
  for (const { q, s, cell } of heads) {
    if (halting(q)) continue;
    const seen = new Set<string>();
    for (const t of transitionsOf(machine, q, s)) {
      // A head that moved right arrives from the cell on its left, over whatever symbol was there.
      const targets = t.move === 'S' ? [headCell(t.next, t.write)] : symbols.map((x) => headCell(t.next, x));
      const offset = t.move === 'R' ? -1 : t.move === 'L' ? 1 : 0;
      for (const target of targets) {
        const key = `${target} ${offset}`;
        if (seen.has(key)) continue;
        seen.add(key);
        sources.get(target)!.push([offset, cell]);
      }
    }
  }

  for (let t = 0; t < time; t++) {
    for (let c = 0; c < width; c++) {
      // (a) A head follows its rule.
      for (const { cell, out } of heads) {
        const self = -X(t, c, cell);
        if (out.halted) {
          clauses.push([self, X(t + 1, c, cell)]);
          continue;
        }
        clauses.push([self, ...[...out.moving.keys(), ...out.staying].map((e) => X(t + 1, c, e))]);
        for (const [written, moves] of out.moving) {
          const lits = [self, -X(t + 1, c, written)];
          for (const move of moves) {
            const [dir, next] = move.split(' ');
            const to = c + (dir === 'R' ? 1 : -1);
            if (inGrid(to)) for (const x of symbols) lits.push(X(t + 1, to, headCell(next, x)));
          }
          clauses.push(lits);
        }
        for (const stay of out.staying) {
          for (const side of [c - 1, c + 1]) {
            if (inGrid(side)) clauses.push([self, -X(t + 1, c, stay), ...symbols.map((x) => X(t + 1, side, x))]);
          }
        }
        if (inGrid(c - 1) && inGrid(c + 1)) {
          for (const p of out.leftTargets) {
            for (const r of out.rightTargets) {
              for (const x of symbols) {
                for (const y of symbols) {
                  clauses.push([self, -X(t + 1, c - 1, headCell(p, x)), -X(t + 1, c + 1, headCell(r, y))]);
                }
              }
            }
          }
        }
      }
      // (b) A symbol with no head on it stays, with or without a head arriving.
      for (const s of symbols) {
        clauses.push([-X(t, c, s), X(t + 1, c, s), ...states.map((q) => X(t + 1, c, headCell(q, s)))]);
      }
      // (c) A head needs a source.
      for (const { cell } of heads) {
        const lits = [-X(t + 1, c, cell)];
        for (const [offset, source] of sources.get(cell)!) if (inGrid(c + offset)) lits.push(X(t, c + offset, source));
        clauses.push(lits);
      }
    }
  }
  groups.moves = { from, to: clauses.length };

  // Accept.
  from = clauses.length;
  const accept: Clause = [];
  for (let t = 0; t <= time; t++) {
    for (let c = 0; c < width; c++) for (const s of symbols) accept.push(X(t, c, headCell(machine.accept, s)));
  }
  clauses.push(accept);
  groups.accept = { from, to: clauses.length };

  return {
    machine,
    input,
    time,
    lo,
    width,
    contents,
    formula: { n: (time + 1) * width * size, clauses },
    groups,
  };
}

export interface TableauFormulaSize {
  rows: number;
  width: number;
  /** Number of contents a cell can hold; depends only on the machine. */
  contents: number;
  variables: number;
  clauses: Record<ClauseGroup, number>;
  total: number;
}

/**
 * The size of the compiled formula in closed form, without building it:
 * (cells) × (a constant that depends only on the machine).
 */
export function tableauFormulaSize(machine: TuringMachine, inputLength: number, time: number): TableauFormulaSize {
  const { lo, hi } = cellRange(machine, inputLength, time);
  const width = hi - lo + 1;
  const rows = time + 1;
  const symbols = symbolsOf(machine);
  const states = statesOf(machine);
  const size = symbols.length * (1 + states.length);

  // Per cell of the moves group: |Σ| clauses of kind (b), one of kind (c) per head content, and kind (a).
  let everyCell = symbols.length + symbols.length * states.length;
  let perNeighbour = 0; // clauses of (a) emitted once for each neighbour inside the grid
  let needsBoth = 0; // clauses of (a) emitted only when both neighbours are inside the grid
  for (const q of states) {
    for (const s of symbols) {
      const out = headOutcomes(machine, q, s);
      if (out.halted) {
        everyCell += 1;
        continue;
      }
      everyCell += 1 + out.moving.size;
      perNeighbour += out.staying.size;
      needsBoth += out.leftTargets.size * out.rightTargets.size * symbols.length ** 2;
    }
  }
  const moves = time * (width * everyCell + (2 * width - 2) * perNeighbour + Math.max(0, width - 2) * needsBoth);
  const clauses = {
    start: width,
    cell: rows * width * (1 + (size * (size - 1)) / 2),
    moves,
    accept: 1,
  };
  return {
    rows,
    width,
    contents: size,
    variables: rows * width * size,
    clauses,
    total: clauses.start + clauses.cell + clauses.moves + clauses.accept,
  };
}

/**
 * Read a tableau out of an assignment: each cell takes the one content whose
 * variable is true. A cell with no true variable or several is null (this
 * happens only for partial assignments, while a solver is still working).
 */
export function decodePartial(compiled: CompiledTableau, isTrue: (v: number) => boolean): Array<Array<Cell | null>> {
  const size = compiled.contents.length;
  const rows: Array<Array<Cell | null>> = [];
  for (let t = 0; t <= compiled.time; t++) {
    const row: Array<Cell | null> = [];
    for (let c = 0; c < compiled.width; c++) {
      const base = 1 + (t * compiled.width + c) * size;
      let found: Cell | null = null;
      let count = 0;
      for (let k = 0; k < size; k++) {
        if (isTrue(base + k)) {
          found = compiled.contents[k];
          count++;
        }
      }
      row.push(count === 1 ? found : null);
    }
    rows.push(row);
  }
  return rows;
}

/** Decode a satisfying assignment into the tableau it describes. */
export function decodeTableau(compiled: CompiledTableau, assignment: Assignment): Tableau {
  const rows = decodePartial(compiled, (v) => assignment[v]);
  if (rows.some((row) => row.some((cell) => cell === null))) {
    throw new Error('assignment does not give every cell exactly one content');
  }
  return { lo: compiled.lo, rows: rows as Cell[][] };
}

// ---------------------------------------------------------------------------
// A resumable DPLL solver
// ---------------------------------------------------------------------------

export type SolveStatus = 'running' | 'sat' | 'unsat';

export interface SatSolver {
  /**
   * Continue the search until it finishes, `maxAssignments` more variables
   * have been set, or `budgetMs` has passed.
   */
  run(maxAssignments?: number, budgetMs?: number): SolveStatus;
  status(): SolveStatus;
  /** 1 true, −1 false, 0 not yet assigned. */
  value(v: number): number;
  /** Branching decisions, assignments forced by unit propagation, and dead ends so far. */
  stats(): { decisions: number; propagations: number; conflicts: number };
  /** The satisfying assignment once status is 'sat' (unassigned variables false). */
  model(): Assignment | null;
}

/**
 * DPLL with unit propagation on two watched literals and chronological
 * backtracking. It branches on the lowest-numbered unassigned variable and
 * tries true first, which on a compiled tableau means it works forwards in
 * time. The search can be paused and resumed, so a demo can draw it.
 */
export function createSolver(formula: Formula): SatSolver {
  const n = formula.n;
  const val = new Int8Array(n + 1);
  const trail = new Int32Array(n + 1);
  let trailLen = 0;
  let head = 0;
  const cls: number[][] = [];
  const watches: number[][] = Array.from({ length: 2 * n + 2 }, () => []);
  const slot = (lit: number) => (lit > 0 ? 2 * lit : -2 * lit + 1);
  const litVal = (lit: number) => (lit > 0 ? val[lit] : -val[-lit]);
  const stack: Array<{ pos: number; lit: number; flipped: boolean }> = [];
  let status: SolveStatus = 'running';
  let decisions = 0;
  let propagations = 0;
  let conflicts = 0;
  let assigned = 0;

  const assign = (lit: number) => {
    val[Math.abs(lit)] = lit > 0 ? 1 : -1;
    trail[trailLen++] = lit;
    assigned++;
  };

  const units: number[] = [];
  for (const raw of formula.clauses) {
    const c: number[] = [];
    let tautology = false;
    for (const lit of raw) {
      if (c.includes(-lit)) tautology = true;
      else if (!c.includes(lit)) c.push(lit);
    }
    if (tautology) continue;
    if (c.length === 0) status = 'unsat';
    else if (c.length === 1) units.push(c[0]);
    else {
      watches[slot(c[0])].push(cls.length);
      watches[slot(c[1])].push(cls.length);
      cls.push(c);
    }
  }
  for (const lit of units) {
    const v = litVal(lit);
    if (v === -1) status = 'unsat';
    else if (v === 0) {
      assign(lit);
      propagations++;
    }
  }

  /** Process one assigned literal; false on a conflict. */
  const propagateNext = (): boolean => {
    const falsified = -trail[head++];
    const ws = watches[slot(falsified)];
    let keep = 0;
    let ok = true;
    let i = 0;
    for (; i < ws.length; i++) {
      const ci = ws[i];
      const c = cls[ci];
      if (c[0] === falsified) {
        c[0] = c[1];
        c[1] = falsified;
      }
      if (litVal(c[0]) === 1) {
        ws[keep++] = ci;
        continue;
      }
      let moved = false;
      for (let k = 2; k < c.length; k++) {
        if (litVal(c[k]) !== -1) {
          c[1] = c[k];
          c[k] = falsified;
          watches[slot(c[1])].push(ci);
          moved = true;
          break;
        }
      }
      if (moved) continue;
      ws[keep++] = ci;
      if (litVal(c[0]) === -1) {
        ok = false;
        i++;
        break;
      }
      assign(c[0]);
      propagations++;
    }
    for (; i < ws.length; i++) ws[keep++] = ws[i];
    ws.length = keep;
    return ok;
  };

  /** Undo to the most recent decision not yet tried both ways and flip it; false if there is none. */
  const backtrack = (): boolean => {
    while (stack.length > 0) {
      const d = stack[stack.length - 1];
      while (trailLen > d.pos) val[Math.abs(trail[--trailLen])] = 0;
      head = d.pos;
      if (!d.flipped) {
        d.flipped = true;
        d.lit = -d.lit;
        assign(d.lit);
        return true;
      }
      stack.pop();
    }
    return false;
  };

  const run = (maxAssignments = Infinity, budgetMs = Infinity): SolveStatus => {
    const began = performance.now();
    const target = assigned + maxAssignments;
    let ticks = 0;
    while (status === 'running' && assigned < target) {
      if ((++ticks & 127) === 0 && performance.now() - began > budgetMs) break;
      if (head < trailLen) {
        if (!propagateNext()) {
          conflicts++;
          if (!backtrack()) status = 'unsat';
        }
        continue;
      }
      // Everything below the newest decision's variable is already assigned.
      let v = stack.length > 0 ? Math.abs(stack[stack.length - 1].lit) + 1 : 1;
      while (v <= n && val[v] !== 0) v++;
      if (v > n) {
        status = 'sat';
        break;
      }
      stack.push({ pos: trailLen, lit: v, flipped: false });
      decisions++;
      assign(v);
    }
    return status;
  };

  return {
    run,
    status: () => status,
    value: (v) => val[v],
    stats: () => ({ decisions, propagations, conflicts }),
    model: () => (status === 'sat' ? [false, ...Array.from({ length: n }, (_, i) => val[i + 1] === 1)] : null),
  };
}

/** Solve to completion. */
export function solve(formula: Formula): { satisfiable: boolean; solution: Assignment | null; decisions: number; propagations: number } {
  const solver = createSolver(formula);
  solver.run();
  const { decisions, propagations } = solver.stats();
  return { satisfiable: solver.status() === 'sat', solution: solver.model(), decisions, propagations };
}

// ---------------------------------------------------------------------------
// Circuits → CNF (Tseitin) → 3-SAT
// ---------------------------------------------------------------------------

export type WideOp = 'AND' | 'OR' | 'NAND' | 'XOR' | 'NOT';

/** A gate reading earlier wires. AND, OR and NAND take any number of inputs; XOR two; NOT one. */
export interface WideGate {
  op: WideOp;
  inputs: number[];
}

/**
 * A circuit with any number of inputs. Wires 0..inputs − 1 are the inputs;
 * gate g drives wire inputs + g; the last gate is the output.
 */
export interface WideCircuit {
  inputs: number;
  gates: WideGate[];
}

function gateValue(op: WideOp, values: boolean[]): boolean {
  switch (op) {
    case 'AND':
      return values.every(Boolean);
    case 'NAND':
      return !values.every(Boolean);
    case 'OR':
      return values.some(Boolean);
    case 'XOR':
      return values[0] !== values[1];
    case 'NOT':
      return !values[0];
  }
}

/** The value on every wire for the given inputs; the last entry is the output. */
export function evaluateWide(circuit: WideCircuit, inputs: readonly boolean[]): boolean[] {
  const wires = inputs.slice(0, circuit.inputs);
  for (const gate of circuit.gates) wires.push(gateValue(gate.op, gate.inputs.map((w) => wires[w])));
  return wires;
}

/**
 * The clauses that say "wire z equals this gate applied to its inputs".
 * Literals are variable numbers: wire w is variable w + 1.
 */
export function gateClauses(gate: WideGate, wire: number): Clause[] {
  const z = wire + 1;
  const ins = gate.inputs.map((w) => w + 1);
  switch (gate.op) {
    case 'AND':
      return [...ins.map((a) => [-z, a]), [z, ...ins.map((a) => -a)]];
    case 'NAND':
      return [...ins.map((a) => [z, a]), [-z, ...ins.map((a) => -a)]];
    case 'OR':
      return [...ins.map((a) => [z, -a]), [-z, ...ins]];
    case 'NOT':
      return [
        [z, ins[0]],
        [-z, -ins[0]],
      ];
    case 'XOR': {
      const [a, b] = ins;
      return [
        [-z, a, b],
        [-z, -a, -b],
        [z, -a, b],
        [z, a, -b],
      ];
    }
  }
}

export interface TseitinEncoding {
  /** One variable per wire: inputs first, then one per gate. */
  formula: Formula;
  /** ranges[g] = [from, to): the clauses that define gate g. The final clause asserts the output. */
  ranges: Array<[number, number]>;
}

/**
 * Tseitin's encoding: a formula, linear in the size of the circuit, whose
 * satisfying assignments are exactly the consistent wire values of the
 * circuit on inputs that make the output true.
 */
export function tseitin(circuit: WideCircuit): TseitinEncoding {
  const clauses: Clause[] = [];
  const ranges: Array<[number, number]> = [];
  circuit.gates.forEach((gate, g) => {
    const from = clauses.length;
    clauses.push(...gateClauses(gate, circuit.inputs + g));
    ranges.push([from, clauses.length]);
  });
  const n = circuit.inputs + circuit.gates.length;
  clauses.push([n]);
  return { formula: { n, clauses }, ranges };
}

/**
 * Break one clause of more than three literals into a chain of three-literal
 * clauses linked by fresh variables firstFresh, firstFresh + 1, …:
 * (a ∨ b ∨ y₁)(¬y₁ ∨ c ∨ y₂)…(¬yₖ ∨ d ∨ e). Shorter clauses come back unchanged.
 */
export function splitClause(clause: Clause, firstFresh: number): { pieces: Clause[]; fresh: number[] } {
  if (clause.length <= 3) return { pieces: [clause.slice()], fresh: [] };
  const fresh = Array.from({ length: clause.length - 3 }, (_, i) => firstFresh + i);
  const pieces: Clause[] = [[clause[0], clause[1], fresh[0]]];
  for (let i = 1; i < fresh.length; i++) pieces.push([-fresh[i - 1], clause[i + 1], fresh[i]]);
  pieces.push([-fresh[fresh.length - 1], clause[clause.length - 2], clause[clause.length - 1]]);
  return { pieces, fresh };
}

export interface ThreeSatConversion {
  formula: Formula;
  /** The clauses that had to be split, with the chain each became. */
  chains: Array<{ original: Clause; pieces: Clause[]; fresh: number[] }>;
}

/** Split every long clause; the result has at most three literals per clause. */
export function toThreeSat(formula: Formula): ThreeSatConversion {
  let n = formula.n;
  const clauses: Clause[] = [];
  const chains: ThreeSatConversion['chains'] = [];
  for (const clause of formula.clauses) {
    const { pieces, fresh } = splitClause(clause, n + 1);
    n += fresh.length;
    clauses.push(...pieces);
    if (fresh.length > 0) chains.push({ original: clause, pieces, fresh });
  }
  return { formula: { n, clauses }, chains };
}

interface ColouringVerifier {
  circuit: WideCircuit;
  /** vertexGate[v]: the gate checking that vertex v does not carry the fourth colour. */
  vertexGate: number[];
  /** edgeGates[e]: for edge e, the two XOR gates comparing the colour bits and the OR joining them. */
  edgeGates: Array<{ high: number; low: number; differ: number }>;
}

/**
 * The checker for "is this a proper 3-colouring?" as a circuit. Each vertex
 * has two input bits (wire 2v is the high bit, 2v + 1 the low bit) naming
 * colour 0, 1 or 2; the pattern 11 is a fourth colour, which is ruled out.
 * The output is one AND over every vertex check and every edge check.
 */
function colouringVerifier(g: Graph): ColouringVerifier {
  const inputs = 2 * g.n;
  const gates: WideGate[] = [];
  const push = (gate: WideGate) => gates.push(gate) - 1;
  const wire = (gate: number) => inputs + gate;
  const vertexGate = Array.from({ length: g.n }, (_, v) => push({ op: 'NAND', inputs: [2 * v, 2 * v + 1] }));
  const edgeGates = g.edges.map(([u, v]) => {
    const high = push({ op: 'XOR', inputs: [2 * u, 2 * v] });
    const low = push({ op: 'XOR', inputs: [2 * u + 1, 2 * v + 1] });
    const differ = push({ op: 'OR', inputs: [wire(high), wire(low)] });
    return { high, low, differ };
  });
  push({ op: 'AND', inputs: [...vertexGate.map(wire), ...edgeGates.map((e) => wire(e.differ))] });
  return { circuit: { inputs, gates }, vertexGate, edgeGates };
}

export interface ColouringPipeline {
  verifier: ColouringVerifier;
  cnf: TseitinEncoding;
  threeSat: ThreeSatConversion;
}

/** Graph → verifier circuit → CNF → 3-SAT. */
export function colouringToSat(g: Graph): ColouringPipeline {
  const verifier = colouringVerifier(g);
  const cnf = tseitin(verifier.circuit);
  return { verifier, cnf, threeSat: toThreeSat(cnf.formula) };
}

/** The colouring named by the input variables of a satisfying assignment. */
export function colouringFromAssignment(g: Graph, assignment: Assignment): number[] {
  return Array.from({ length: g.n }, (_, v) => (assignment[2 * v + 1] ? 2 : 0) + (assignment[2 * v + 2] ? 1 : 0));
}

/**
 * Sizes of the colouring pipeline in closed form, for a graph with n
 * vertices and m edges: everything is linear in n + m.
 */
export function colouringSizes(n: number, m: number) {
  const long = Math.max(0, n + m + 1 - 3);
  const gates = n + 3 * m + 1;
  const variables = 2 * n + gates;
  const clauses = 3 * n + 11 * m + (n + m + 1) + 1;
  return { gates, variables, clauses, threeSatVariables: variables + long, threeSatClauses: clauses + long };
}
