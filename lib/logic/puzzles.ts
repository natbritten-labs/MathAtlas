/** Everyday questions put to the SAT solver: sudoku, fitting tiles into a shape, random clauses, and two circuits compared. */
import { ClauseList, type Clause, type Lit, type SatAnswer, type SatOptions, Solver } from './sat';
import { mulberry32 } from './random';

/* ------------------------------------------------------------ sudoku */

/** 81 numbers, 0 for an empty cell. */
export type Grid = readonly number[];
const sudokuLit = (cell: number, digit: number): Lit => 2 * (9 * cell + digit - 1);
/** The rules alone: 729 switches. */
export const SUDOKU_RULES: readonly Clause[] = (() => {
  const out: Lit[][] = [];
  const one = (ls: Lit[]) => {
    out.push(ls);
    for (let i = 0; i < 9; i++) for (let j = 0; j < i; j++) out.push([ls[i] ^ 1, ls[j] ^ 1]);
  };
  const nine = [...Array(9).keys()];
  for (const a of nine)
    for (const b of nine) {
      one(nine.map((d) => sudokuLit(9 * a + b, d + 1)));
      one(nine.map((c) => sudokuLit(9 * a + c, b + 1)));
      one(nine.map((r) => sudokuLit(9 * r + a, b + 1)));
      one(nine.map((k) => sudokuLit(27 * Math.floor(a / 3) + 3 * (a % 3) + 9 * Math.floor(k / 3) + (k % 3), b + 1)));
    }
  return out;
})();
export const peers = (cell: number): number[] => {
  const [r, c] = [Math.floor(cell / 9), cell % 9];
  return [...Array(81).keys()].filter((x) => x !== cell && (Math.floor(x / 9) === r || x % 9 === c || (Math.floor(x / 27) === Math.floor(cell / 27) && Math.floor((x % 9) / 3) === Math.floor(c / 3))));
};
export interface SudokuReport {
  status: 'one' | 'many' | 'none' | 'gave-up';
  solution: number[] | null;
  /** A second solution, when there is one. */
  second: number[] | null;
  /** Cells that unit propagation alone fills, without a single guess, in the order it finds them. */
  forced: { cell: number; digit: number }[];
  conflicts: number;
  decisions: number;
}
const readGrid = (m: readonly boolean[]) => Array.from({ length: 81 }, (_, c) => 1 + [...Array(9).keys()].find((d) => m[9 * c + d])!);
export function solveSudoku(g: Grid): SudokuReport {
  const given: Clause[] = g.flatMap((d, c) => (d ? [[sudokuLit(c, d)]] : []));
  const s = new Solver(729, [...SUDOKU_RULES, ...given], { maxConflicts: 20_000 });
  // Follow what is forced before the first choice.
  const forced: SudokuReport['forced'] = [];
  const fixed = new Set(g.flatMap((d, c) => (d ? [c] : [])));
  while (s.status === 'running') {
    const before = s.trail.length;
    const e = s.step();
    if (e.kind === 'decide') break;
    for (const l of s.trail.slice(before)) if (!(l & 1)) forced.push({ cell: Math.floor((l >> 1) / 9), digit: 1 + ((l >> 1) % 9) });
  }
  const status = s.run();
  const base = { forced: forced.filter((f) => !fixed.has(f.cell)), conflicts: s.conflicts, decisions: s.decisions, second: null };
  if (status !== 'sat') return { ...base, status: status === 'unsat' ? 'none' : 'gave-up', solution: null };
  const solution = readGrid(s.model());
  const again = new Solver(729, [...SUDOKU_RULES, ...given, solution.map((d, c) => sudokuLit(c, d) ^ 1)], { maxConflicts: 20_000 });
  const more = again.run();
  return { ...base, solution, second: more === 'sat' ? readGrid(again.model()) : null, status: more === 'sat' ? 'many' : more === 'unsat' ? 'one' : 'gave-up' };
}

/* ------------------------------------------------------------ fitting tiles */

export type Shape = readonly (readonly [row: number, col: number])[];
export const SHAPES: Record<string, { name: string; cells: Shape }> = {
  domino: { name: 'Domino', cells: [[0, 0], [0, 1]] },
  straight3: { name: 'Bar of three', cells: [[0, 0], [0, 1], [0, 2]] },
  corner3: { name: 'Corner of three', cells: [[0, 0], [0, 1], [1, 0]] },
  tee: { name: 'T of four', cells: [[0, 0], [0, 1], [0, 2], [1, 1]] },
  ell: { name: 'L of four', cells: [[0, 0], [1, 0], [2, 0], [2, 1]] },
  square: { name: 'Square', cells: [[0, 0], [0, 1], [1, 0], [1, 1]] },
};
/** All ways to turn and flip a shape. */
export function turns(s: Shape): Shape[] {
  const out = new Map<string, Shape>();
  for (let f = 0; f < 2; f++)
    for (let r = 0; r < 4; r++) {
      let c: [number, number][] = s.map(([y, x]) => [y, f ? -x : x]);
      for (let i = 0; i < r; i++) c = c.map(([y, x]) => [x, -y]);
      const [y0, x0] = [Math.min(...c.map((p) => p[0])), Math.min(...c.map((p) => p[1]))];
      c = c.map(([y, x]): [number, number] => [y - y0, x - x0]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      out.set(JSON.stringify(c), c);
    }
  return [...out.values()];
}
export interface Packing {
  placements: number[][];
  variables: number;
  clauses: Lit[][];
}
/** One switch for each place a tile could go; every open cell must be covered exactly once. */
export function packing(open: ReadonlySet<number>, width: number, tiles: readonly Shape[]): Packing {
  const placements: number[][] = [];
  for (const t of tiles.flatMap(turns))
    for (const c of open) {
      const [r0, c0] = [Math.floor(c / width), c % width - t[0][1]];
      const cells = t.map(([y, x]) => (c0 + x >= 0 && c0 + x < width ? (r0 + y) * width + c0 + x : -1));
      if (cells.every((x) => open.has(x))) placements.push(cells);
    }
  const cl = new ClauseList();
  const ls = placements.map(() => cl.fresh());
  for (const c of open) cl.exactlyOne(ls.filter((_, i) => placements[i].includes(c)));
  return { placements, variables: cl.count, clauses: cl.clauses };
}

/* ------------------------------------------------------------ random clauses of three */

export function random3Sat(n: number, m: number, seed: number): Lit[][] {
  const rand = mulberry32(seed);
  return Array.from({ length: m }, () => {
    const vs: number[] = [];
    while (vs.length < 3) {
      const x = Math.floor(rand() * n);
      if (!vs.includes(x)) vs.push(x);
    }
    return vs.map((x) => 2 * x + (rand() < 0.5 ? 1 : 0));
  });
}
export interface Sample {
  ratio: number;
  sat: boolean;
  /** Dead ends met, plus choices made: a measure of work that does not depend on the machine. */
  work: number;
}
export function sample3Sat(n: number, ratio: number, seed: number): Sample | null {
  const r = new Solver(n, random3Sat(n, Math.round(ratio * n), seed), { maxConflicts: 20_000 });
  const status = r.run();
  return status === 'gave-up' ? null : { ratio, sat: status === 'sat', work: r.conflicts + r.decisions };
}

/** The 95% range for a share, by Wilson’s formula, which stays sensible when nearly all or nearly none succeed. */
export function wilson(yes: number, tried: number): [number, number] {
  const z = 1.96;
  const p = yes / tried;
  const middle = p + (z * z) / (2 * tried);
  const spread = z * Math.sqrt((p * (1 - p)) / tried + (z * z) / (4 * tried * tried));
  const below = 1 + (z * z) / tried;
  return [Math.max(0, (middle - spread) / below), Math.min(1, (middle + spread) / below)];
}

/* ------------------------------------------------------------ two circuits */

export type GateKind = 'and' | 'or' | 'xor' | 'nand' | 'nor' | 'xnor';
interface Gate {
  kind: GateKind;
  a: number;
  b: number;
}
/** Wires 0 … inputs−1 are inputs; gate i drives wire inputs + i. */
export interface Circuit {
  inputs: number;
  gates: readonly Gate[];
  outputs: readonly number[];
}
const OPS: Record<GateKind, (a: number, b: number) => number> = { and: (a, b) => a & b, or: (a, b) => a | b, xor: (a, b) => a ^ b, nand: (a, b) => 1 - (a & b), nor: (a, b) => 1 - (a | b), xnor: (a, b) => 1 - (a ^ b) };
export function runCircuit(c: Circuit, input: readonly number[]): number[] {
  const w = [...input];
  for (const g of c.gates) w.push(OPS[g.kind](w[g.a], w[g.b]));
  return w;
}
/** Add two n-bit numbers and a carry, passing the carry along. Inputs: a₀…, b₀…, carry. */
export function rippleAdder(n: number): Circuit {
  const gates: Gate[] = [];
  const put = (kind: GateKind, a: number, b: number) => 2 * n + 1 + gates.push({ kind, a, b }) - 1;
  const outputs: number[] = [];
  let carry = 2 * n;
  for (let i = 0; i < n; i++) {
    const x = put('xor', i, n + i);
    outputs.push(put('xor', x, carry));
    carry = put('or', put('and', i, n + i), put('and', x, carry));
  }
  return { inputs: 2 * n + 1, gates, outputs: [...outputs, carry] };
}
/** The same sums with every carry worked out from “makes a carry” and “passes one on”. */
export function lookaheadAdder(n: number): Circuit {
  const gates: Gate[] = [];
  const put = (kind: GateKind, a: number, b: number) => 2 * n + 1 + gates.push({ kind, a, b }) - 1;
  const makes = Array.from({ length: n }, (_, i) => put('and', i, n + i));
  const passes = Array.from({ length: n }, (_, i) => put('or', i, n + i));
  const carries = [2 * n];
  for (let i = 0; i < n; i++) {
    // cᵢ₊₁ = gᵢ ∨ pᵢgᵢ₋₁ ∨ pᵢpᵢ₋₁gᵢ₋₂ ∨ … ∨ pᵢ…p₀c₀
    let out = makes[i];
    let run = passes[i];
    for (let j = i - 1; j >= -1; j--) {
      out = put('or', out, put('and', run, j >= 0 ? makes[j] : 2 * n));
      if (j >= 0) run = put('and', run, passes[j]);
    }
    carries.push(out);
  }
  const outputs = Array.from({ length: n }, (_, i) => put('xor', put('xor', i, n + i), carries[i]));
  return { inputs: 2 * n + 1, gates, outputs: [...outputs, carries[n]] };
}
export interface Comparison {
  status: 'same' | 'different' | 'gave-up';
  input: number[] | null;
  answer: SatAnswer;
  clauses: number;
  variables: number;
}
/** Ask for an input on which the circuits disagree. If there is none, they are the same function. */
export function compareCircuits(p: Circuit, q: Circuit, options: SatOptions = { maxConflicts: 30_000 }): Comparison {
  const cl = new ClauseList();
  const inputs = Array.from({ length: p.inputs }, () => cl.fresh());
  const xor = (a: Lit, b: Lit) => {
    const h = cl.fresh();
    cl.add(h ^ 1, a, b);
    cl.add(h ^ 1, a ^ 1, b ^ 1);
    cl.add(h, a ^ 1, b);
    cl.add(h, a, b ^ 1);
    return h;
  };
  const both = (a: Lit, b: Lit) => {
    const h = cl.fresh();
    cl.add(h ^ 1, a);
    cl.add(h ^ 1, b);
    cl.add(h, a ^ 1, b ^ 1);
    return h;
  };
  const wires = (c: Circuit) => {
    const w = [...inputs];
    for (const { kind, a, b } of c.gates) {
      const [x, y] = [w[a], w[b]];
      w.push(kind === 'xor' ? xor(x, y) : kind === 'xnor' ? xor(x, y) ^ 1 : kind === 'and' ? both(x, y) : kind === 'nand' ? both(x, y) ^ 1 : kind === 'or' ? both(x ^ 1, y ^ 1) ^ 1 : both(x ^ 1, y ^ 1));
    }
    return c.outputs.map((o) => w[o]);
  };
  const [a, b] = [wires(p), wires(q)];
  cl.add(...a.map((l, i) => xor(l, b[i])));
  const answer = cl.solve(options);
  const input = answer.model ? inputs.map((l) => (answer.model![l >> 1] ? 1 : 0)) : null;
  if (input) {
    const [u, w] = [runCircuit(p, input), runCircuit(q, input)];
    if (p.outputs.every((o, i) => u[o] === w[q.outputs[i]])) throw new Error('the input does not tell the circuits apart');
  }
  return { status: answer.status === 'sat' ? 'different' : answer.status === 'unsat' ? 'same' : 'gave-up', input, answer, clauses: cl.clauses.length, variables: cl.count };
}

/* ------------------------------------------------------------ two programs sharing one room */

export type Op =
  | { op: 'raise' | 'lower' }
  | { op: 'giveTurn' }
  /** Wait while the other's flag is up; with `turn`, only while it is also the other's turn. */
  | { op: 'wait'; turn: boolean }
  | { op: 'enter' };
interface RoomState {
  at: readonly [number, number];
  flag: readonly [boolean, boolean];
  turn: 0 | 1;
}
const roomKey = (s: RoomState) => `${s.at.join()}|${s.flag.map(Number).join('')}|${s.turn}`;
/** What happens if this program takes one step; null while it has to wait. */
function stepRoom(prog: readonly Op[], s: RoomState, who: 0 | 1): RoomState | null {
  const o = prog[s.at[who]];
  const them = (1 - who) as 0 | 1;
  if (o.op === 'wait' && s.flag[them] && (!o.turn || s.turn === them)) return null;
  const set = <T,>(p: readonly [T, T], x: T): [T, T] => (who === 0 ? [x, p[1]] : [p[0], x]);
  return {
    at: set(s.at, (s.at[who] + 1) % prog.length),
    flag: o.op === 'raise' ? set(s.flag, true) : o.op === 'lower' ? set(s.flag, false) : s.flag,
    turn: o.op === 'giveTurn' ? them : s.turn,
  };
}
export interface Exploration {
  states: RoomState[];
  edges: { from: number; to: number; who: 0 | 1 }[];
  /** The shortest way to both being inside, as state numbers, if there is one. */
  crash: number[] | null;
  /** The shortest way to a state where neither can move. */
  stuck: number[] | null;
}
/** Every state the two copies can reach, whatever the order of their steps. “Inside” means standing at the enter line. */
export function exploreRoom(prog: readonly Op[]): Exploration {
  const room = prog.findIndex((o) => o.op === 'enter');
  const start: RoomState = { at: [0, 0], flag: [false, false], turn: 0 };
  const ids = new Map([[roomKey(start), 0]]);
  const states = [start];
  const parent = [-1];
  const edges: Exploration['edges'] = [];
  let [crash, stuck] = [-1, -1];
  for (let i = 0; i < states.length; i++) {
    const s = states[i];
    if (crash < 0 && s.at[0] === room && s.at[1] === room) crash = i;
    let moved = false;
    for (const who of [0, 1] as const) {
      const t = stepRoom(prog, s, who);
      if (!t) continue;
      moved = true;
      let j = ids.get(roomKey(t));
      if (j === undefined) {
        j = states.push(t) - 1;
        ids.set(roomKey(t), j);
        parent.push(i);
      }
      edges.push({ from: i, to: j, who });
    }
    if (!moved && stuck < 0) stuck = i;
  }
  const path = (i: number) => {
    if (i < 0) return null;
    const out: number[] = [];
    for (let j = i; j >= 0; j = parent[j]) out.push(j);
    return out.reverse();
  };
  return { states, edges, crash: path(crash), stuck: path(stuck) };
}
