/**
 * The determinant and the permanent: two polynomials in the entries of a square
 * matrix that differ only in signs. Both add up one product for every way to
 * pick one entry from each row and each column; the determinant gives half the
 * products a minus sign. Elimination computes the determinant with about 2n³/3
 * operations. No comparable method is known for the permanent.
 *
 * Exact rational arithmetic (BigInt) throughout, so that elimination leaves the
 * determinant exactly unchanged. Operation counts are measured by the same
 * routines that compute the values, and the closed forms are checked against
 * them in the tests.
 *
 * Sources: Ryser, Combinatorial Mathematics (1963), for the 2ⁿ formula; Valiant,
 * “Completeness classes in algebra” (STOC 1979), for the algebraic question.
 */

// BigInt literals need a newer compile target than this project uses.
const B0 = BigInt(0);
const B1 = BigInt(1);

export interface Frac {
  p: bigint;
  /** Positive, and coprime to p. */
  q: bigint;
}

export type Matrix = Frac[][];

function gcd(a: bigint, b: bigint): bigint {
  let x = a < B0 ? -a : a;
  let y = b < B0 ? -b : b;
  while (y) [x, y] = [y, x % y];
  return x;
}

export function frac(p: bigint | number, q: bigint | number = B1): Frac {
  let a = BigInt(p);
  let b = BigInt(q);
  if (b === B0) throw new Error('zero denominator');
  if (b < B0) [a, b] = [-a, -b];
  const g = gcd(a, b) || B1;
  return { p: a / g, q: b / g };
}

export const ZERO = frac(0);
const ONE = frac(1);

const add = (a: Frac, b: Frac) => frac(a.p * b.q + b.p * a.q, a.q * b.q);
const sub = (a: Frac, b: Frac) => frac(a.p * b.q - b.p * a.q, a.q * b.q);
const mul = (a: Frac, b: Frac) => frac(a.p * b.p, a.q * b.q);
const div = (a: Frac, b: Frac) => frac(a.p * b.q, a.q * b.p);
export const isZero = (a: Frac) => a.p === B0;
export const isNegative = (a: Frac) => a.p < B0;
export const magnitude = (a: Frac) => frac(isNegative(a) ? -a.p : a.p, a.q);
export const equal = (a: Frac, b: Frac) => a.p === b.p && a.q === b.q;

/** “−3/2”, with a true minus sign. */
export function formatFrac(a: Frac): string {
  const s = a.p < B0 ? `−${-a.p}` : `${a.p}`;
  return a.q === B1 ? s : `${s}/${a.q}`;
}

export function toMatrix(rows: readonly (readonly number[])[]): Matrix {
  return rows.map((row) => row.map((v) => frac(v)));
}

export interface Counted {
  value: Frac;
  /** Additions, subtractions, multiplications and divisions used. */
  operations: number;
}

/**
 * The two sums separately: products over even permutations and over odd ones.
 * The determinant is even − odd and the permanent is even + odd.
 */
export function signedSums(m: Matrix): { even: Frac; odd: Frac; terms: number; nonzero: number } {
  const n = m.length;
  let even = ZERO;
  let odd = ZERO;
  let terms = 0;
  let nonzero = 0;
  const used = new Array<boolean>(n).fill(false);
  const walk = (row: number, product: Frac, parity: number) => {
    if (row === n) {
      terms++;
      if (!isZero(product)) nonzero++;
      if (parity) odd = add(odd, product);
      else even = add(even, product);
      return;
    }
    let larger = 0;
    for (let c = n - 1; c >= 0; c--) {
      if (used[c]) {
        larger++;
        continue;
      }
      used[c] = true;
      walk(row + 1, mul(product, m[row][c]), (parity + larger) % 2);
      used[c] = false;
    }
  };
  walk(0, ONE, 0);
  return { even, odd, terms, nonzero };
}

export interface RowStep {
  matrix: Matrix;
  /** Row `target` had `factor` times row `source` added to it. */
  source: number;
  target: number;
  factor: Frac;
}

/**
 * One step of elimination: add a multiple of one row to another so that one more
 * entry below the diagonal becomes zero (or, when the pivot is zero, so that it
 * stops being zero). Null when the matrix is upper triangular. Adding a multiple
 * of a row to another never changes the determinant.
 */
export function eliminationStep(m: Matrix): RowStep | null {
  const n = m.length;
  for (let c = 0; c < n - 1; c++) {
    const target = m.findIndex((row, r) => r > c && !isZero(row[c]));
    if (target < 0) continue;
    const step = isZero(m[c][c])
      ? { source: target, target: c, factor: ONE }
      : { source: c, target, factor: div(frac(-m[target][c].p, m[target][c].q), m[c][c]) };
    return { ...step, matrix: addRow(m, step.source, step.target, step.factor) };
  }
  return null;
}

function addRow(m: Matrix, source: number, target: number, factor: Frac): Matrix {
  return m.map((row, r) => (r === target ? row.map((v, c) => add(v, mul(factor, m[source][c]))) : row));
}

/** The determinant by elimination, counting operations (row swaps are free). */
export function determinantByElimination(m: Matrix): Counted {
  const n = m.length;
  const a = m.map((row) => [...row]);
  let operations = 0;
  let value = ONE;
  for (let c = 0; c < n; c++) {
    const pivot = a.findIndex((row, r) => r >= c && !isZero(row[c]));
    if (pivot < 0) return { value: ZERO, operations };
    if (pivot !== c) {
      [a[pivot], a[c]] = [a[c], a[pivot]];
      value = frac(-value.p, value.q);
    }
    for (let r = c + 1; r < n; r++) {
      const factor = div(a[r][c], a[c][c]);
      operations++;
      for (let k = c + 1; k < n; k++) {
        a[r][k] = sub(a[r][k], mul(factor, a[c][k]));
        operations += 2;
      }
    }
    value = mul(value, a[c][c]);
    if (c > 0) operations++;
  }
  return { value, operations };
}

/** The permanent by Ryser’s formula, visiting column subsets in Gray-code order, counting operations. */
export function permanentByRyser(m: Matrix): Counted {
  const n = m.length;
  const sums: Frac[] = new Array(n).fill(ZERO);
  let total = ZERO;
  let operations = 0;
  let gray = 0;
  for (let i = 1; i < 2 ** n; i++) {
    const bit = Math.log2(i & -i);
    gray ^= 1 << bit;
    const enters = (gray >> bit) & 1;
    let product = ONE;
    for (let r = 0; r < n; r++) {
      sums[r] = enters ? add(sums[r], m[r][bit]) : sub(sums[r], m[r][bit]);
      operations++;
      product = mul(product, sums[r]);
      if (r > 0) operations++;
    }
    // The size of the subset has the parity of i, because each step changes it by one.
    total = i % 2 === n % 2 ? add(total, product) : sub(total, product);
    operations++;
  }
  return { value: total, operations };
}

/** Operations elimination uses on an n × n matrix with no zero pivots. */
export function eliminationOperations(n: number): number {
  let ops = n - 1;
  for (let k = 1; k < n; k++) ops += k * (1 + 2 * k);
  return ops;
}

/** Operations Ryser’s formula uses, as counted above: 2n for each non-empty set of columns. */
export function ryserOperations(n: number): number {
  return (2 ** n - 1) * 2 * n;
}

/** Operations for adding up all n! products one at a time. */
export function expansionOperations(n: number): number {
  let f = 1;
  for (let k = 2; k <= n; k++) f *= k;
  return f * n - 1;
}
