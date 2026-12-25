import type { Rng } from './random';
import { below, shuffled } from './random';
import { field } from './designs';

/** Latin squares: n symbols on an n × n board, each once in every row and column. −1 marks an empty cell. */
export type Square = readonly (readonly number[])[];

export const isLatin = (s: Square): boolean => {
  const n = s.length;
  return s.every((r) => new Set(r).size === n) && Array.from({ length: n }, (_, c) => new Set(s.map((r) => r[c])).size === n).every(Boolean) && s.flat().every((v) => v >= 0 && v < n);
};

/** The number of different ordered pairs when two squares are laid on each other. n² means orthogonal. */
export const pairsSeen = (a: Square, b: Square): number => new Set(a.flatMap((r, i) => r.map((v, j) => v * a.length + b[i][j]))).size;

/**
 * An order-10 pair of the kind that refuted Euler: seven symbols turn, three stay put, as in
 * Parker's first example of 1959. This one was found by our own search. Entries of row 0, then of
 * the last three columns and the last three rows at 0.
 */
const TEN = { row: [0, 7, 8, 9, 1, 3, 5], right: [2, 4, 6], below: [1, 2, 3] };

function tenByTen(): [number[][], number[][]] {
  const a = Array.from({ length: 10 }, () => new Array<number>(10).fill(0));
  const b = a.map((r) => [...r]);
  const turned = (v: number, k: number) => (v >= 7 ? v : (v + k) % 7);
  for (let i = 0; i < 7; i++) {
    for (let j = 0; j < 7; j++) a[i][j] = turned(TEN.row[(j - i + 7) % 7], i);
    for (let k = 0; k < 3; k++) {
      a[i][7 + k] = turned(TEN.right[k], i);
      a[7 + k][i] = turned(TEN.below[k], i);
    }
  }
  // The second square is the first one reflected, except for the corner block, where a pair of order 3 goes.
  for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) b[i][j] = a[j][i];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    a[7 + i][7 + j] = 7 + ((i + j) % 3);
    b[7 + i][7 + j] = 7 + ((2 * i + j) % 3);
  }
  return [a, b];
}

/** Two orthogonal squares of order n, or null for the orders where there are none (2 and 6) or none is stored. */
export function orthogonalPair(n: number): [number[][], number[][]] | null {
  if ([3, 4, 5, 7, 8, 9].includes(n)) {
    const { add, mul } = field(n);
    const square = (m: number) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => add[mul[m][i]][j]));
    return [square(1), square(2)];
  }
  return n === 10 ? tenByTen() : null;
}

/* Filling in a square. */

/** Cells that share a row or column with an equal symbol. */
export function clashes(s: Square): Set<number> {
  const n = s.length;
  const out = new Set<number>();
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    if (s[i][j] < 0) continue;
    for (let k = 0; k < n; k++) if ((k !== j && s[i][k] === s[i][j]) || (k !== i && s[k][j] === s[i][j])) out.add(i * n + j);
  }
  return out;
}

/** The number of ways to complete a partly filled square, row by row, remembering which symbols each column has used. */
export function completions(s: Square): bigint {
  const n = s.length;
  if (clashes(s).size) return BigInt(0);
  let now = new Map<string, bigint>([[String.fromCharCode(...new Array<number>(n).fill(0)), BigInt(1)]]);
  // What each column still needs from given symbols lower down.
  const later = Array.from({ length: n + 1 }, () => new Array<number>(n).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = 0; j < n; j++) later[i][j] = later[i + 1][j] | (s[i][j] >= 0 ? 1 << s[i][j] : 0);
  for (let i = 0; i < n; i++) {
    const next = new Map<string, bigint>();
    for (const [key, ways] of now) {
      const used = Array.from(key, (c) => c.charCodeAt(0));
      const place = (j: number, row: number) => {
        if (j === n) {
          const k = String.fromCharCode(...used);
          next.set(k, (next.get(k) ?? BigInt(0)) + ways);
          return;
        }
        const given = s[i][j];
        for (let v = 0; v < n; v++) {
          const bit = 1 << v;
          if (row & bit || used[j] & bit || (given >= 0 ? v !== given : later[i + 1][j] & bit)) continue;
          used[j] |= bit;
          place(j + 1, row | bit);
          used[j] &= ~bit;
        }
      };
      place(0, 0);
    }
    now = next;
  }
  let total = BigInt(0);
  for (const v of now.values()) total += v;
  return total;
}

/** The number of Latin squares of order n, 1 to 11 (OEIS A002860). Order 11 is due to McKay and Wanless, 2005. */
export const LATIN_COUNTS: readonly bigint[] = [
  BigInt(1), BigInt(1), BigInt(2), BigInt(12), BigInt(576), BigInt(161280), BigInt(812851200), BigInt(61479419904000), BigInt('108776032459082956800'), BigInt('5524751496156892842531225600'),
  BigInt('9982437658213039871725064756920320000'), BigInt('776966836171770144107444346734230682311065600000'),
];

/* The next row, by matching columns to symbols. */

/**
 * Completes one row under the rows above it, keeping the entries already chosen. If it cannot,
 * returns a set of columns that between them have too few symbols left (Hall's condition).
 */
export function completeRow(rows: Square, start: readonly number[], rng?: Rng): { row: number[] } | { columns: number[]; symbols: number[] } {
  const n = start.length;
  const taken = new Set(start.filter((v) => v >= 0));
  const open = start.map((v, j) => (v >= 0 ? [] : (rng ? shuffled(n, rng) : Array.from({ length: n }, (_, k) => k)).filter((x) => !taken.has(x) && !rows.some((r) => r[j] === x))));
  const owner = new Array<number>(n).fill(-1);
  const columns = start.flatMap((v, j) => (v < 0 ? [j] : []));
  if (rng) columns.sort(() => rng() - 0.5);
  for (const j of columns) {
    const seen = new Set<number>();
    const tryColumn = (c: number): boolean => {
      for (const v of open[c]) {
        if (seen.has(v)) continue;
        seen.add(v);
        if (owner[v] < 0 || tryColumn(owner[v])) {
          owner[v] = c;
          return true;
        }
      }
      return false;
    };
    // The columns reached from j compete for the symbols seen, one fewer than there are columns.
    if (!tryColumn(j)) return { columns: [j, ...[...seen].map((v) => owner[v])].sort((a, b) => a - b), symbols: [...seen].sort((a, b) => a - b) };
  }
  const row = [...start];
  owner.forEach((c, v) => c >= 0 && (row[c] = v));
  return { row };
}

/* Officers on a square. Officer k has rank k mod n and regiment ⌊k / n⌋. */

/** Repeats of rank or regiment in the rows and columns, summed. Zero means solved. */
export function officerFaults(n: number, board: readonly number[]): { total: number; cells: Set<number> } {
  let total = 0;
  const cells = new Set<number>();
  const line = (at: (k: number) => number) => {
    for (const trait of [(o: number) => o % n, (o: number) => Math.floor(o / n)]) {
      const first = new Map<number, number>();
      for (let k = 0; k < n; k++) {
        const c = at(k);
        const t = trait(board[c]);
        if (first.has(t)) {
          total++;
          cells.add(c).add(first.get(t)!);
        } else first.set(t, c);
      }
    }
  };
  for (let i = 0; i < n; i++) {
    line((k) => i * n + k);
    line((k) => k * n + i);
  }
  return { total, cells };
}

/** Searches by swapping pairs of officers, mostly downhill. Each call to `run` continues; the best board so far is kept. */
export class OfficerSearch {
  board: number[];
  best: number[];
  bestFaults: number;
  swaps = 0;
  private faults: number;
  private heat = 1;
  private readonly ranks: Int16Array;
  private readonly corps: Int16Array;
  constructor(readonly n: number, start: readonly number[], private readonly rng: Rng) {
    this.board = [...start];
    this.best = [...start];
    this.ranks = new Int16Array(2 * n * n);
    this.corps = new Int16Array(2 * n * n);
    this.board.forEach((o, c) => this.shift(c, o, 1));
    this.faults = officerFaults(n, start).total;
    this.bestFaults = this.faults;
  }
  /** Adds or removes an officer and returns the change in the number of repeats. */
  private shift(cell: number, officer: number, by: 1 | -1): number {
    const { n } = this;
    const [r, c] = [Math.floor(cell / n), cell % n];
    let change = 0;
    for (const [table, trait] of [[this.ranks, officer % n], [this.corps, Math.floor(officer / n)]] as const) for (const line of [r, n + c]) {
      const k = line * n + trait;
      if (by === 1) change += table[k]++ > 0 ? 1 : 0;
      else change -= --table[k] > 0 ? 1 : 0;
    }
    return change;
  }
  run(steps: number): void {
    const { n, board, rng } = this;
    for (let s = 0; s < steps && this.faults > 0; s++) {
      const a = below(n * n, rng);
      const b = below(n * n, rng);
      if (a === b) continue;
      const change = this.shift(a, board[a], -1) + this.shift(b, board[b], -1) + this.shift(a, board[b], 1) + this.shift(b, board[a], 1);
      if (change <= 0 || rng() < Math.exp(-change / this.heat)) {
        [board[a], board[b]] = [board[b], board[a]];
        this.faults += change;
        this.swaps++;
      } else {
        this.shift(a, board[b], -1);
        this.shift(b, board[a], -1);
        this.shift(a, board[a], 1);
        this.shift(b, board[b], 1);
      }
      // Cool slowly, then warm up and start again.
      this.heat = this.heat < 0.16 ? 0.9 : this.heat * 0.999985;
      if (this.faults < this.bestFaults) {
        this.bestFaults = this.faults;
        this.best = [...board];
      }
    }
  }
}

/* Sudoku: a Latin square of order nine with nine boxes besides. 0 marks an empty cell. */

export function sudokuClashes(cells: readonly number[]): Set<number> {
  const out = new Set<number>();
  cells.forEach((v, a) => v && cells.forEach((u, b) => {
    if (a === b || u !== v) return;
    const [r, c, s, d] = [Math.floor(a / 9), a % 9, Math.floor(b / 9), b % 9];
    if (r === s || c === d || (Math.floor(r / 3) === Math.floor(s / 3) && Math.floor(c / 3) === Math.floor(d / 3))) out.add(a);
  }));
  return out;
}

/** Counts completions up to `cap`, looking at the most constrained cell first. `finished` is false if the work ran out. */
export function sudokuSolutions(cells: readonly number[], cap: number, budget = 400_000): { count: number; first: number[] | null; finished: boolean } {
  if (sudokuClashes(cells).size) return { count: 0, first: null, finished: true };
  const row = new Int16Array(9);
  const col = new Int16Array(9);
  const box = new Int16Array(9);
  const grid = [...cells];
  const empty: number[] = [];
  const boxOf = (k: number) => Math.floor(k / 27) * 3 + Math.floor((k % 9) / 3);
  grid.forEach((v, k) => {
    if (!v) empty.push(k);
    else for (const [t, i] of [[row, Math.floor(k / 9)], [col, k % 9], [box, boxOf(k)]] as const) t[i] |= 1 << v;
  });
  const bits = (m: number) => {
    let c = 0;
    for (let v = m; v; v &= v - 1) c++;
    return c;
  };
  let count = 0;
  let steps = 0;
  let first: number[] | null = null;
  const go = (left: number): boolean => {
    if (left === 0) {
      first ??= [...grid];
      return ++count < cap;
    }
    if (++steps > budget) return false;
    let best = 0;
    let fewest = 10;
    let options = 0;
    for (let i = 0; i < left; i++) {
      const k = empty[i];
      const free = 1022 & ~(row[Math.floor(k / 9)] | col[k % 9] | box[boxOf(k)]);
      const b = bits(free);
      if (b < fewest) {
        [best, fewest, options] = [i, b, free];
        if (b <= 1) break;
      }
    }
    if (!fewest) return true;
    const k = empty[best];
    empty[best] = empty[left - 1];
    empty[left - 1] = k;
    let go_on = true;
    for (let v = 1; v <= 9 && go_on; v++) {
      const bit = 1 << v;
      if (!(options & bit)) continue;
      const [r, c, b] = [Math.floor(k / 9), k % 9, boxOf(k)];
      row[r] |= bit;
      col[c] |= bit;
      box[b] |= bit;
      grid[k] = v;
      go_on = go(left - 1);
      row[r] &= ~bit;
      col[c] &= ~bit;
      box[b] &= ~bit;
    }
    grid[k] = 0;
    empty[left - 1] = empty[best];
    empty[best] = k;
    return go_on;
  };
  const whole = go(empty.length);
  return { count, first, finished: whole || count >= cap };
}

/** A full grid made from a cyclic pattern by shuffling symbols, bands, rows and columns. Not every grid is reachable. */
export function shuffledSudoku(rng: Rng): number[] {
  const symbols = shuffled(9, rng);
  const lines = () => shuffled(3, rng).flatMap((b) => shuffled(3, rng).map((i) => 3 * b + i));
  const [rows, cols] = [lines(), lines()];
  return rows.flatMap((r) => cols.map((c) => symbols[(3 * (r % 3) + Math.floor(r / 3) + c) % 9] + 1));
}

/** Removes clues in random order as long as the solution stays the only one, down to `keep` clues if possible. */
export function sudokuPuzzle(full: readonly number[], keep: number, rng: Rng): number[] {
  const out = [...full];
  let left = 81;
  for (const k of shuffled(81, rng)) {
    if (left <= keep) break;
    const v = out[k];
    out[k] = 0;
    const s = sudokuSolutions(out, 2);
    if (s.count === 1 && s.finished) left--;
    else out[k] = v;
  }
  return out;
}
