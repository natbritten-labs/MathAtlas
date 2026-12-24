/** Cellular automata: Conway's Life on a bounded sheet, and rules on a line. */
import { makeRandom } from '@/lib/quantum-mechanics/random';

export interface Sheet {
  width: number;
  height: number;
  cells: Uint8Array;
}

export const emptySheet = (width: number, height: number): Sheet => ({ width, height, cells: new Uint8Array(width * height) });

export const population = (s: Sheet) => {
  let n = 0;
  for (let k = 0; k < s.cells.length; k++) n += s.cells[k];
  return n;
};

/**
 * One generation of Life: born with three neighbours, survives with two or three. Cells beyond the
 * sheet count as dead, and the outermost ring is kept empty, so a glider that arrives there vanishes
 * instead of coming back round the other side.
 */
export function lifeStep({ width: w, height: h, cells }: Sheet): Sheet {
  const next = new Uint8Array(w * h);
  for (let j = 1; j < h - 1; j++) {
    // Running sums of three-cell columns.
    let k = j * w + 1;
    let left = cells[k - 1 - w] + cells[k - 1] + cells[k - 1 + w];
    let mid = cells[k - w] + cells[k] + cells[k + w];
    for (let i = 1; i < w - 1; i++, k++) {
      const right = cells[k + 1 - w] + cells[k + 1] + cells[k + 1 + w];
      const sum = left + mid + right;
      if (sum === 3 || (sum === 4 && cells[k])) next[k] = 1;
      left = mid;
      mid = right;
    }
  }
  // Whatever reached the last ring but one from outside patterns fades at the edge.
  for (let i = 0; i < w; i++) next[w + i] = next[(h - 2) * w + i] = 0;
  for (let j = 0; j < h; j++) next[j * w + 1] = next[j * w + w - 2] = 0;
  return { width: w, height: h, cells: next };
}

/** Live cells of a pattern in run-length form: b dead, o alive, $ next row, ! end. */
export function readRle(rle: string): { cells: [number, number][]; width: number; height: number } {
  const cells: [number, number][] = [];
  let [x, y, run, width] = [0, 0, '', 0];
  for (const c of rle) {
    if (c >= '0' && c <= '9') run += c;
    else {
      const n = run ? Number(run) : 1;
      run = '';
      if (c === 'o') for (let k = 0; k < n; k++) cells.push([x + k, y]);
      if (c === 'o' || c === 'b') x += n;
      if (c === 'o') width = Math.max(width, x);
      if (c === '$') {
        y += n;
        x = 0;
      }
      if (c === '!') break;
    }
  }
  return { cells, width, height: 1 + Math.max(0, ...cells.map((p) => p[1])) };
}

/** Put a pattern on a copy of the sheet with its middle at (cx, cy). */
export function place(sheet: Sheet, rle: string, cx: number, cy: number): Sheet {
  const { cells, width, height } = readRle(rle);
  const out = sheet.cells.slice();
  const [x0, y0] = [Math.round(cx - width / 2), Math.round(cy - height / 2)];
  for (const [x, y] of cells) {
    const [i, j] = [x0 + x, y0 + y];
    if (i > 1 && j > 1 && i < sheet.width - 2 && j < sheet.height - 2) out[j * sheet.width + i] = 1;
  }
  return { ...sheet, cells: out };
}

export function soup(width: number, height: number, density: number, seed: number, inset = 0.2): Sheet {
  const s = emptySheet(width, height);
  const rand = makeRandom(seed);
  for (let j = Math.floor(height * inset); j < height * (1 - inset); j++) for (let i = Math.floor(width * inset); i < width * (1 - inset); i++) if (rand() < density) s.cells[j * width + i] = 1;
  return s;
}

export type LifeKind = 'still' | 'oscillator' | 'spaceship' | 'gun' | 'long-lived';

export interface LifePattern {
  id: string;
  name: string;
  kind: LifeKind;
  rle: string;
  /** Period, or for a long-lived pattern the generation at which it settles. */
  period: number;
  /** Cells moved in one period, for a spaceship. */
  move?: readonly [number, number];
  note: string;
}

/** Periods, moves and settling times are recomputed in the tests. */
export const LIFE_PATTERNS: readonly LifePattern[] = [
  { id: 'glider', name: 'glider', kind: 'spaceship', rle: 'bob$2bo$3o!', period: 4, move: [1, 1], note: 'Five cells that crawl one cell diagonally every four generations.' },
  { id: 'lwss', name: 'lightweight spaceship', kind: 'spaceship', rle: 'bo2bo$o4b$o3bo$4o!', period: 4, move: [-2, 0], note: 'Moves two cells sideways every four generations.' },
  { id: 'copperhead', name: 'copperhead', kind: 'spaceship', rle: 'b2o2b2o$3b2o$3b2o$obo2bobo$o6bo2$o6bo$b2o2b2o$2b4o2$3b2o$3b2o!', period: 10, move: [0, -1], note: 'Found in 2016, more than forty years after the first spaceships: one cell every ten generations.' },
  { id: 'pulsar', name: 'pulsar', kind: 'oscillator', rle: '2b3o3b3o2b2$o4bobo4bo$o4bobo4bo$o4bobo4bo$2b3o3b3o2b2$2b3o3b3o2b$o4bobo4bo$o4bobo4bo$o4bobo4bo2$2b3o3b3o!', period: 3, note: 'The commonest oscillator of period 3.' },
  { id: 'pentadecathlon', name: 'pentadecathlon', kind: 'oscillator', rle: '2bo4bo$2ob4ob2o$2bo4bo!', period: 15, note: 'Repeats after fifteen generations.' },
  { id: 'queen-bee', name: 'queen bee shuttle', kind: 'oscillator', rle: '9bo$7bobo$6bobo$2o3bo2bo11b2o$2o4bobo11b2o$7bobo$9bo!', period: 30, note: 'A shuttle between two blocks, thirty generations there and back. Two of them make the gun.' },
  { id: 'gun', name: 'Gosper gun', kind: 'gun', rle: '24bo$22bobo$12b2o6b2o12b2o$11bo3bo4b2o12b2o$2o8bo5bo3b2o$2o8bo3bob2o4bobo$10bo5bo7bo$11bo3bo$12b2o!', period: 30, note: 'Bill Gosper, 1970: a new glider every thirty generations, and the first proof that a pattern can grow without limit.' },
  { id: 'r-pentomino', name: 'R-pentomino', kind: 'long-lived', rle: 'b2o$2o$bo!', period: 1103, note: 'Five cells that take 1103 generations to settle.' },
  { id: 'acorn', name: 'acorn', kind: 'long-lived', rle: 'bo5b$3bo3b$2o2b3o!', period: 5206, note: 'Seven cells that take 5206 generations to settle on an unlimited sheet.' },
  { id: 'diehard', name: 'diehard', kind: 'long-lived', rle: '6bob$2o6b$bo3b3o!', period: 130, note: 'Seven cells that vanish completely after 130 generations.' },
];

/** One step of an elementary rule: bit 4l + 2c + r of `rule` is the new cell. The row is a loop. */
export function elementaryStep(rule: number, row: Uint8Array): Uint8Array {
  const n = row.length;
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) out[i] = (rule >> (4 * row[(i + n - 1) % n] + 2 * row[i] + row[(i + 1) % n])) & 1;
  return out;
}

/** `steps` rows below the first, with a row wide enough that a single seed never meets itself. */
export function elementaryHistory(rule: number, first: Uint8Array, steps: number): Uint8Array[] {
  const rows = [first];
  for (let k = 0; k < steps; k++) rows.push(elementaryStep(rule, rows[k]));
  return rows;
}

/** Rows 0 … count − 1 of Pascal's triangle, each entry reduced modulo m as it is added, so nothing grows. */
export function pascalMod(count: number, m: number): Uint8Array[] {
  const rows = [Uint8Array.of(1 % m)];
  for (let n = 1; n < count; n++) {
    const prev = rows[n - 1];
    const row = new Uint8Array(n + 1);
    for (let k = 0; k <= n; k++) row[k] = ((k > 0 ? prev[k - 1] : 0) + (k < n ? prev[k] : 0)) % m;
    rows.push(row);
  }
  return rows;
}

/** Entries among the first pᵏ rows that p does not divide: (p(p + 1)/2)ᵏ, by Lucas's theorem. */
export const lucasCount = (p: number, k: number) => ((p * (p + 1)) / 2) ** k;

/** Two histories from rows that differ in one cell: where they disagree, and how wide the disagreement is at each step. */
export function damage(rule: number, first: Uint8Array, at: number, steps: number): { a: Uint8Array[]; b: Uint8Array[]; width: number[]; count: number[] } {
  const other = first.slice();
  other[at] ^= 1;
  const a = elementaryHistory(rule, first, steps);
  const b = elementaryHistory(rule, other, steps);
  const n = first.length;
  const width: number[] = [];
  const count: number[] = [];
  for (let t = 0; t <= steps; t++) {
    let [lo, hi, c] = [Infinity, -Infinity, 0];
    for (let i = 0; i < n; i++) {
      if (a[t][i] === b[t][i]) continue;
      // Signed distance from the changed cell, the short way round.
      const d = ((i - at + n + Math.floor(n / 2)) % n) - Math.floor(n / 2);
      lo = Math.min(lo, d);
      hi = Math.max(hi, d);
      c++;
    }
    width.push(c ? hi - lo + 1 : 0);
    count.push(c);
  }
  return { a, b, width, count };
}

export function randomRow(n: number, seed: number, density = 0.5): Uint8Array {
  const rand = makeRandom(seed);
  return Uint8Array.from({ length: n }, () => (rand() < density ? 1 : 0));
}
