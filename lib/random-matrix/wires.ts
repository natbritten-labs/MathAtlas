/**
 * Places for birds on a wire: the eigenvalues of random tables, and places of pure chance to hold against them.
 *
 * Everything is scaled as in `ensembles.ts`, so that the spectrum of a large table fills [−2, 2].
 * A table can slide smoothly towards a second one and back, and the largest tables come ready made from
 * `wires-sample.ts`, which `bigSpectrum` can work out again number by number.
 */
import { tridiagonalEigenvalues } from './eigen';
import { drawEntry, type Random } from './ensembles';
import { mulberry32 } from '@/lib/rl/random';

/** What the table is filled with */
export type Fill = 'gaussian' | 'rademacher' | 'uniform';
/** The strength of the push. 0 stands for independent places. */
export type Push = 0 | 1 | 2 | 4;

/**
 * Turns a symmetric matrix, stored row by row, into a tridiagonal one with the same eigenvalues, by
 * Householder reflections. It works in place and looks only at the lower half.
 */
function tridiagonal(a: Float64Array, n: number): { diagonal: number[]; off: number[] } {
  const diagonal = new Array<number>(n);
  const off = new Array<number>(Math.max(0, n - 1)).fill(0);
  const p = new Float64Array(n);
  for (let i = n - 1; i > 0; i--) {
    const row = i * n;
    let norm = 0;
    for (let k = 0; k < i; k++) norm += a[row + k] * a[row + k];
    diagonal[i] = a[row + i];
    const last = a[row + i - 1];
    // Nothing to reflect when the row is already empty to the left of its last entry
    if (norm - last * last <= 1e-300) { off[i - 1] = last; continue; }
    const g = last > 0 ? -Math.sqrt(norm) : Math.sqrt(norm);
    off[i - 1] = g;
    // v is the row with its last entry changed, and h is half its squared length
    const h = norm - last * g;
    a[row + i - 1] = last - g;
    p.fill(0, 0, i);
    for (let j = 0; j < i; j++) {
      const vj = a[row + j];
      const rj = j * n;
      let sum = a[rj + j] * vj;
      for (let k = 0; k < j; k++) {
        sum += a[rj + k] * a[row + k];
        p[k] += a[rj + k] * vj;
      }
      p[j] += sum;
    }
    let vp = 0;
    for (let j = 0; j < i; j++) { p[j] /= h; vp += a[row + j] * p[j]; }
    const half = vp / (2 * h);
    for (let j = 0; j < i; j++) p[j] -= half * a[row + j];
    for (let j = 0; j < i; j++) {
      const [vj, pj] = [a[row + j], p[j]];
      const rj = j * n;
      for (let k = 0; k <= j; k++) a[rj + k] -= vj * p[k] + pj * a[row + k];
    }
  }
  diagonal[0] = a[0];
  return { diagonal, off };
}

/** Eigenvalues of a symmetric matrix stored row by row, which is used up */
function spectrumOf(a: Float64Array, n: number): number[] {
  const { diagonal, off } = tridiagonal(a, n);
  return tridiagonalEigenvalues(diagonal, off);
}

/** A table that can slide. With push 2 or 4 each entry off the diagonal is made of 2 or 4 numbers. */
export interface Table {
  n: number;
  push: Push;
  /** `push` numbers for each entry, row by row, as drawn. Only the lower half and the diagonal are used. */
  first: Float64Array;
  /** Where the numbers slide to */
  second: Float64Array;
  /** What a hand has added */
  added: Float64Array;
}

const parts = (push: Push) => Math.max(1, push);

/**
 * Draws a table. Bell-curve numbers have twice the variance on the diagonal, which makes them the three
 * classical ensembles; the others are plain, so that a table of coin flips holds nothing but 1 and −1.
 * With push 0 only the diagonal is filled, with independent numbers from the half circle itself.
 */
export function makeTable(n: number, push: Push, fill: Fill, random: Random): Table {
  const b = parts(push);
  const [first, second] = [new Float64Array(n * n * b), new Float64Array(n * n * b)];
  for (let i = 0; i < n; i++) {
    if (push === 0) {
      // A point anywhere in a disc: its shadow on the line follows the half circle, and still does when the disc turns
      const [r, turn] = [2 * Math.sqrt(random()), 2 * Math.PI * random()];
      first[i * n + i] = r * Math.cos(turn) * Math.sqrt(n);
      second[i * n + i] = r * Math.sin(turn) * Math.sqrt(n);
      continue;
    }
    for (let j = 0; j <= i; j++) {
      const at = (i * n + j) * b;
      for (let c = 0; c < (i === j ? 1 : b); c++) {
        const size = i === j ? (fill === 'gaussian' ? Math.SQRT2 : 1) : 1;
        first[at + c] = drawEntry(fill, random) * size;
        second[at + c] = drawEntry(fill, random) * size;
      }
    }
  }
  return { n, push, first, second, added: new Float64Array(n * n * b) };
}

/** One number of the table after it has slid through an angle: at 0 the first number, at a quarter turn the second */
export const numberAt = (t: Table, k: number, angle: number) => t.first[k] * Math.cos(angle) + t.second[k] * Math.sin(angle) + t.added[k];

/** Multiplies the numbers of a table to bring its eigenvalues to the scale of [−2, 2] */
export const scaleOf = (t: Pick<Table, 'n' | 'push'>) => 1 / Math.sqrt(t.n * parts(t.push));

/** Real 1, 2 by 2 or 4 by 4 blocks that multiply like real numbers, complex numbers and quaternions: which part, and its sign */
const BLOCKS: Record<1 | 2 | 4, [number, number][][]> = {
  1: [[[0, 1]]],
  2: [[[0, 1], [1, -1]], [[1, 1], [0, 1]]],
  4: [[[0, 1], [1, -1], [2, -1], [3, -1]], [[1, 1], [0, 1], [3, -1], [2, 1]], [[2, 1], [3, 1], [0, 1], [1, -1]], [[3, 1], [2, -1], [1, 1], [0, 1]]],
};

/** The table as a real symmetric matrix, in which every eigenvalue appears `push` times */
export function realForm(t: Table, angle: number): Float64Array {
  const b = parts(t.push) as 1 | 2 | 4;
  const size = t.n * b;
  const a = new Float64Array(size * size);
  const scale = scaleOf(t);
  const block = BLOCKS[b];
  for (let i = 0; i < t.n; i++) {
    for (let j = 0; j <= i; j++) {
      const at = (i * t.n + j) * b;
      for (let p = 0; p < b; p++) {
        for (let q = 0; q < b; q++) {
          const [part, sign] = block[p][q];
          const x = part && i === j ? 0 : numberAt(t, at + part, angle) * sign * scale;
          a[(i * b + p) * size + j * b + q] = x;
          a[(j * b + q) * size + i * b + p] = x;
        }
      }
    }
  }
  return a;
}

/**
 * The places that a table gives, from left to right. With push 0 they come in the order of the diagonal
 * instead, because those walk past each other.
 */
export function places(t: Table, angle = 0): number[] {
  if (t.push === 0) return Array.from({ length: t.n }, (_, i) => numberAt(t, i * t.n + i, angle) * scaleOf(t));
  const b = t.push;
  return spectrumOf(realForm(t, angle), t.n * b).filter((_, i) => i % b === 0);
}

/**
 * Where birds stand while a hand pulls one of them: one step towards the likeliest places, given the pull.
 *
 * The odds of a set of places x for a bell-curve table are exp(−push·E) with E = (n/4)Σx² − Σ log|x_i − x_j|.
 * The hand adds a spring to one bird. The energy has a single valley, so Newton’s method walks down it, in
 * steps too short for any bird to reach the next.
 */
export function yieldTo(x: readonly number[], held: number, hand: number, stiff: number): number[] {
  const n = x.length;
  const force = new Float64Array(n);
  const h = new Float64Array(n * n);
  for (let i = 0; i < n; i++) {
    const pull = i === held ? stiff : 0;
    force[i] = (-n * x[i]) / 2 + pull * (hand - x[i]);
    h[i * n + i] += n / 2 + pull;
    for (let j = 0; j < i; j++) {
      const d = x[i] - x[j];
      force[i] += 1 / d;
      force[j] -= 1 / d;
      const k = 1 / (d * d);
      h[i * n + i] += k;
      h[j * n + j] += k;
      h[i * n + j] = h[j * n + i] = -k;
    }
  }
  // Cholesky: the matrix is positive definite
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = h[i * n + j];
      for (let k = 0; k < j; k++) sum -= h[i * n + k] * h[j * n + k];
      h[i * n + j] = i === j ? Math.sqrt(sum) : sum / h[j * n + j];
    }
  }
  const step = force;
  for (let i = 0; i < n; i++) { for (let k = 0; k < i; k++) step[i] -= h[i * n + k] * step[k]; step[i] /= h[i * n + i]; }
  for (let i = n - 1; i >= 0; i--) { for (let k = i + 1; k < n; k++) step[i] -= h[k * n + i] * step[k]; step[i] /= h[i * n + i]; }
  let share = 1;
  for (let i = 0; i + 1 < n; i++) {
    const closing = step[i] - step[i + 1];
    if (closing > 0) share = Math.min(share, (0.5 * (x[i + 1] - x[i])) / closing);
  }
  return x.map((v, i) => v + step[i] * share);
}

/** Each bird takes the lowest wire on which its own narrow stretch is still free. Gives the number of its wire, from 0. */
export function stack(x: ArrayLike<number>, stretch: number): Uint16Array {
  const taken = new Map<number, number>();
  return Uint16Array.from(x, (v) => {
    const k = Math.floor(v / stretch + 0.5);
    const row = taken.get(k) ?? 0;
    taken.set(k, row + 1);
    return row;
  });
}

/** How many birds the half circle law puts in a stretch at the middle, where they are thickest */
export const tallest = (birds: number, stretch: number) => (birds * stretch) / Math.PI;

/** The lower half of a large random table, row by row. This is the matrix behind `bigSpectrum`. */
export function bigTable(n: number, fill: Fill, seed: number): Float64Array {
  const random = mulberry32(seed);
  const a = new Float64Array(n * n);
  const scale = 1 / Math.sqrt(n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) a[i * n + j] = drawEntry(fill, random) * scale * (i === j && fill === 'gaussian' ? Math.SQRT2 : 1);
  }
  return a;
}

export const bigSpectrum = (n: number, fill: Fill, seed: number) => spectrumOf(bigTable(n, fill, seed), n);

/** The finest step that the sample keeps: a 15,000th part of the wire’s unit */
const FINE = 15000;
const DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/** Numbers in [−2.18, 2.18], three letters each */
export const pack = (x: readonly number[]) => x.map((v) => {
  const k = Math.round(v * FINE) + 32768;
  return DIGITS[k >> 12] + DIGITS[(k >> 6) & 63] + DIGITS[k & 63];
}).join('');

export function unpack(text: string): Float64Array {
  const digit = (i: number) => DIGITS.indexOf(text[i]);
  return Float64Array.from({ length: text.length / 3 }, (_, i) => ((digit(3 * i) << 12) + (digit(3 * i + 1) << 6) + digit(3 * i + 2) - 32768) / FINE);
}
