/**
 * Matrix mortality: given a finite set of square integer matrices, does some product of them (in
 * any order, with repeats) equal the zero matrix? Michael Paterson proved it undecidable for 3×3
 * integer matrices ("Unsolvability in 3 × 3 matrices", Studies in Applied Mathematics 49, 1970),
 * by encoding Post's correspondence problem.
 *
 * This module searches products breadth-first, shortest first, so the first zero found is a
 * shortest one; distinct products are kept once, and the search gives up at a cap. One case is
 * settled outright: if every matrix has non-zero determinant, no product can be zero, because the
 * determinant of a product is the product of the determinants.
 */

export type Matrix = number[][];

class MatrixError extends Error {}

/** Parse one matrix per line, rows separated by ";" and entries by spaces or commas. */
export function parseMatrices(text: string): Matrix[] {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) throw new MatrixError('type one matrix per line, like 1 0; 0 0');
  if (lines.length > 6) throw new MatrixError('at most 6 matrices');
  const ms = lines.map((line, k) => {
    const rows = line
      .replace(/[[\]]/g, '')
      .split(';')
      .map((r) => r.trim())
      .filter(Boolean)
      .map((r) =>
        r.split(/[\s,]+/).map((x) => {
          const v = Number(x.replace(/[−–]/g, '-'));
          if (!Number.isInteger(v)) throw new MatrixError(`line ${k + 1}: “${x}” is not a whole number`);
          if (Math.abs(v) > 99) throw new MatrixError(`line ${k + 1}: keep entries between −99 and 99`);
          return v;
        }),
      );
    const n = rows.length;
    if (n < 2 || n > 3 || rows.some((r) => r.length !== n)) throw new MatrixError(`line ${k + 1}: a 2×2 or 3×3 matrix, rows separated by ;`);
    return rows;
  });
  if (ms.some((m) => m.length !== ms[0].length)) throw new MatrixError('all the matrices must be the same size');
  return ms;
}

export function multiply(a: Matrix, b: Matrix): Matrix {
  const n = a.length;
  return a.map((row) => Array.from({ length: n }, (_, j) => row.reduce((s, x, k) => s + x * b[k][j], 0)));
}

export function determinant(m: Matrix): number {
  if (m.length === 2) return m[0][0] * m[1][1] - m[0][1] * m[1][0];
  return (
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  );
}

const isZero = (m: Matrix) => m.every((r) => r.every((x) => x === 0));

export interface MortalityProgress {
  status: 'searching' | 'mortal' | 'immortal' | 'gave-up';
  /** Length of the products being examined now. */
  depth: number;
  /** Distinct products found so far. */
  explored: number;
  /** A shortest product equal to zero, as indices into the matrices. */
  product: number[] | null;
  /** Set when the determinant argument settled it: the determinants. */
  determinants: number[];
}

/** Breadth-first search over products, in chunks. */
export class MortalitySearch {
  private readonly keys = new Set<string>();
  private readonly mats: Matrix[] = [];
  /** For each product kept: the product it extends (−1 for a single matrix) and the matrix added. */
  private readonly parent: number[] = [];
  private readonly via: number[] = [];
  private readonly depthOf: number[] = [];
  private head = 0;
  private status: MortalityProgress['status'] = 'searching';
  private product: number[] | null = null;
  private capped = false;
  readonly determinants: number[];

  constructor(
    readonly matrices: readonly Matrix[],
    readonly maxProducts = 50_000,
    readonly maxEntry = 1e9,
  ) {
    this.determinants = matrices.map(determinant);
    if (this.determinants.every((d) => d !== 0)) {
      this.status = 'immortal';
      return;
    }
    matrices.forEach((m, i) => this.add(m, -1, i));
  }

  private word(from: number, last: number): number[] {
    const out = [last];
    for (let k = from; k >= 0; k = this.parent[k]) out.push(this.via[k]);
    return out.reverse();
  }

  private add(m: Matrix, from: number, i: number) {
    if (this.status !== 'searching') return;
    if (isZero(m)) {
      this.product = this.word(from, i);
      this.status = 'mortal';
      return;
    }
    if (m.some((r) => r.some((x) => Math.abs(x) > this.maxEntry))) {
      this.capped = true;
      return;
    }
    const key = m.map((r) => r.join(',')).join(';');
    if (this.keys.has(key)) return;
    if (this.keys.size >= this.maxProducts) {
      this.capped = true;
      return;
    }
    this.keys.add(key);
    this.mats.push(m);
    this.parent.push(from);
    this.via.push(i);
    this.depthOf.push(from < 0 ? 1 : this.depthOf[from] + 1);
  }

  advance(budget = 2000): MortalityProgress {
    let work = 0;
    while (this.status === 'searching' && work < budget) {
      if (this.head >= this.mats.length) {
        // Every product was a repeat: the set of products is finite and contains no zero.
        this.status = this.capped ? 'gave-up' : 'immortal';
        break;
      }
      const from = this.head++;
      const m = this.mats[from];
      for (let i = 0; i < this.matrices.length && this.status === 'searching'; i++) {
        work++;
        this.add(multiply(m, this.matrices[i]), from, i);
      }
    }
    return this.progress();
  }

  progress(): MortalityProgress {
    const depth = this.product ? this.product.length : this.head < this.depthOf.length ? this.depthOf[this.head] : (this.depthOf[this.depthOf.length - 1] ?? 0);
    return { status: this.status, depth, explored: this.keys.size, product: this.product, determinants: this.determinants };
  }
}

export interface MortalityPreset {
  id: string;
  label: string;
  text: string;
}

export const MORTALITY_PRESETS: MortalityPreset[] = [
  { id: 'short', label: 'Mortal in 3', text: '1 0; 0 0\n0 1; 1 0' },
  { id: 'invertible', label: 'All invertible', text: '1 1; 0 1\n1 0; 1 1' },
  { id: 'stuck', label: 'Never zero?', text: '1 0; 0 0\n1 1; 0 1' },
  // Found by a random search over pairs of 3×3 matrices with entries −1, 0, 1; the tests confirm
  // that the shortest zero product has 18 factors.
  { id: 'long', label: 'Mortal in 18', text: '0 0 -1; 0 1 -1; 1 0 0\n1 -1 -1; 1 -1 0; -1 1 0' },
];
