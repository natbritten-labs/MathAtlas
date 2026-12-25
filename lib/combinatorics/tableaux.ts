import { factorial } from './exact';
import type { Partition } from './partitions';
import { conjugate, size } from './partitions';
import type { Rng } from './random';
import { below } from './random';

/** A tableau: rows of numbers that increase along each row and down each column. */
export type Tableau = readonly (readonly number[])[];

export interface Bump {
  row: number;
  col: number;
  /** The number placed, and the one it pushed out, if any. */
  put: number;
  out: number | null;
}

/** Schensted's insertion of one number: it takes the place of the first larger number in the row, which moves to the next row. */
export function insert(t: Tableau, value: number): { tableau: number[][]; bumps: Bump[] } {
  const tableau = t.map((r) => [...r]);
  const bumps: Bump[] = [];
  let v = value;
  for (let row = 0; ; row++) {
    if (!tableau[row]) tableau.push([]);
    const col = tableau[row].findIndex((x) => x > v);
    if (col < 0) {
      tableau[row].push(v);
      bumps.push({ row, col: tableau[row].length - 1, put: v, out: null });
      return { tableau, bumps };
    }
    const out = tableau[row][col];
    tableau[row][col] = v;
    bumps.push({ row, col, put: v, out });
    v = out;
  }
}

/** The pair of tableaux of a permutation (numbers 1 to n), with the bumps of every step. */
export function robinsonSchensted(p: readonly number[]): { P: number[][]; Q: number[][]; steps: Bump[][] } {
  let P: number[][] = [];
  const Q: number[][] = [];
  const steps: Bump[][] = [];
  p.forEach((v, i) => {
    const r = insert(P, v);
    P = r.tableau;
    const last = r.bumps[r.bumps.length - 1];
    (Q[last.row] ??= []).push(i + 1);
    steps.push(r.bumps);
  });
  return { P, Q, steps };
}

/** The permutation back from its two tableaux. */
export function reverseSchensted(P: Tableau, Q: Tableau): number[] {
  const p = P.map((r) => [...r]);
  const q = Q.map((r) => [...r]);
  const n = size(p.map((r) => r.length));
  const out = new Array<number>(n);
  for (let i = n; i >= 1; i--) {
    const row = q.findIndex((r) => r[r.length - 1] === i);
    q[row].pop();
    let v = p[row].pop()!;
    for (let r = row - 1; r >= 0; r--) {
      let c = p[r].length - 1;
      while (p[r][c] > v) c--;
      [v, p[r][c]] = [p[r][c], v];
    }
    out[i - 1] = v;
  }
  return out;
}

/** A longest increasing run of picks, as positions, found by patience sorting. */
export function longestIncreasing(p: readonly number[]): number[] {
  const tops: number[] = [];
  const back = new Array<number>(p.length).fill(-1);
  p.forEach((v, i) => {
    let [lo, hi] = [0, tops.length];
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (p[tops[mid]] < v) lo = mid + 1;
      else hi = mid;
    }
    if (lo) back[i] = tops[lo - 1];
    tops[lo] = i;
  });
  const out: number[] = [];
  for (let i = tops.length ? tops[tops.length - 1] : -1; i >= 0; i = back[i]) out.unshift(i);
  return out;
}

export const longestDecreasing = (p: readonly number[]): number[] => longestIncreasing(p.map((v) => -v));

/* Hook lengths. */

/** For each cell, itself plus the cells to its right and below it. */
export function hooks(shape: Partition): number[][] {
  const down = conjugate(shape);
  return shape.map((len, r) => Array.from({ length: len }, (_, c) => len - c + down[c] - r - 1));
}

/** The number of standard tableaux of a shape, by the hook length formula of Frame, Robinson and Thrall (1954). */
export const standardCount = (shape: Partition): bigint =>
  factorial(size(shape)) / hooks(shape).flat().reduce((a, h) => a * BigInt(h), BigInt(1));

/** Every standard tableau of a small shape, by taking the largest number out of each corner in turn. */
export function standardTableaux(shape: Partition): number[][][] {
  const n = size(shape);
  if (n === 0) return [[]];
  return shape.flatMap((len, r) => {
    if (len <= (shape[r + 1] ?? 0)) return [];
    const smaller = shape.map((v, i) => (i === r ? v - 1 : v)).filter((v) => v > 0);
    return standardTableaux(smaller).map((t) => {
      const copy = t.map((row) => [...row]);
      (copy[r] ??= []).push(n);
      return copy;
    });
  });
}

/**
 * One hook walk of Greene, Nijenhuis and Wilf (1979): start on a random cell and jump to a random
 * other cell of its hook until a corner is reached.
 */
export function hookWalk(shape: Partition, rng: Rng): [number, number][] {
  const down = conjugate(shape);
  let k = below(size(shape), rng);
  let r = 0;
  while (k >= shape[r]) k -= shape[r++];
  let c = k;
  const walk: [number, number][] = [[r, c]];
  for (;;) {
    const arm = shape[r] - c - 1;
    const leg = down[c] - r - 1;
    if (arm + leg === 0) return walk;
    const j = below(arm + leg, rng);
    if (j < arm) c += j + 1;
    else r += j - arm + 1;
    walk.push([r, c]);
  }
}

/** A standard tableau of the shape, all equally likely: the corners reached by hook walks take n, n − 1, … in turn. */
export function randomTableau(shape: Partition, rng: Rng): number[][] {
  const left = [...shape];
  const out = shape.map((v) => new Array<number>(v).fill(0));
  for (let n = size(shape); n > 0; n--) {
    const walk = hookWalk(left.filter((v) => v > 0), rng);
    const [r, c] = walk[walk.length - 1];
    out[r][c] = n;
    left[r]--;
  }
  return out;
}

/* Shapes of large random permutations. */

/** Grows the first tableau of a random permutation one number at a time; only the rows are kept. */
export class GrowingShape {
  readonly rows: number[][] = [];
  count = 0;
  constructor(private readonly rng: Rng) {}

  /** Insert one uniformly random number and report the row that grew. */
  step(): number {
    let v = this.rng();
    this.count++;
    for (let r = 0; ; r++) {
      const row = this.rows[r];
      if (!row) {
        this.rows.push([v]);
        return r;
      }
      let [lo, hi] = [0, row.length];
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (row[mid] <= v) lo = mid + 1;
        else hi = mid;
      }
      if (lo === row.length) {
        row.push(v);
        return r;
      }
      [v, row[lo]] = [row[lo], v];
    }
  }

  get shape(): number[] {
    return this.rows.map((r) => r.length);
  }
}

/** The limit curve of Logan–Shepp and Vershik–Kerov (1977), turned by 45° and scaled so that it touches |u| at ±2. */
export const limitProfile = (u: number): number => (Math.abs(u) >= 2 ? Math.abs(u) : (2 / Math.PI) * (u * Math.asin(u / 2) + Math.sqrt(4 - u * u)));

/** Growth in which every open corner is equally likely to take the next square. */
export class CornerGrowth {
  readonly shape: number[] = [];
  count = 0;
  constructor(private readonly rng: Rng) {}
  step(): number {
    // Corners lie where a row is shorter than the one above, and below the last row.
    const open: number[] = [];
    for (let r = 0; r <= this.shape.length; r++) if (r === 0 || (this.shape[r] ?? 0) < this.shape[r - 1]) open.push(r);
    const r = open[below(open.length, this.rng)];
    this.shape[r] = (this.shape[r] ?? 0) + 1;
    this.count++;
    return r;
  }
}
/** Its limit, √x + √y = 6^¼ in units of √n, turned by 45° (Rost, 1981). */
export const cornerProfile = (u: number): number => (Math.abs(u) >= Math.sqrt(6) ? Math.abs(u) : (6 + u * u) / (2 * Math.sqrt(6)));

/** The upper edge of a diagram turned by 45°, as points (column − row, column + row), from far left to far right. */
export function turnedEdge(shape: Partition): [number, number][] {
  const out: [number, number][] = [[-shape.length, shape.length]];
  for (let r = shape.length - 1; r >= 0; r--) {
    const from = shape[r + 1] ?? 0;
    // Step along the bottom of the cells that row r has beyond row r + 1, then up its right side.
    if (shape[r] > from) out.push([shape[r] - r - 1, shape[r] + r + 1]);
    out.push([shape[r] - r, shape[r] + r]);
  }
  return out;
}
