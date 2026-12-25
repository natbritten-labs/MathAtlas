/**
 * Which entries of a 2 × 2 product can be put together from a list of products? Each product is a sum of entries of
 * A times a sum of entries of B, so it is a 4 × 4 table of coefficients, and the question is whether the table for
 * an entry of C is a combination of those tables. Solved exactly with fractions.
 */
import type { Scheme } from './scheme';

/** Coefficients of a11, a12, a21, a22, then of b11, b12, b21, b22. */
export interface Factors {
  a: readonly number[];
  b: readonly number[];
}
export type Fraction = readonly [top: number, bottom: number];

const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : Math.abs(x));
function fraction(top: number, bottom: number): Fraction {
  const g = (gcd(top, bottom) || 1) * (bottom < 0 ? -1 : 1);
  return [top / g || 0, bottom / g];
}
const minus = (x: Fraction, y: Fraction) => fraction(x[0] * y[1] - y[0] * x[1], x[1] * y[1]);
const times = (x: Fraction, y: Fraction) => fraction(x[0] * y[0], x[1] * y[1]);
const over = (x: Fraction, y: Fraction) => fraction(x[0] * y[1], x[1] * y[0]);

/** For each entry of C, the multiple of each product to add up, or null if no combination gives it. */
export function combinations(products: readonly Factors[]): (Fraction[] | null)[] {
  const r = products.length;
  // One row for each pair (a, b): the products' coefficients, then what c11, c12, c21 and c22 need.
  const rows: Fraction[][] = Array.from({ length: 16 }, (_, t) => {
    const [a, b] = [t >> 2, t & 3];
    const need = (c: number) => ((a & 1) === b >> 1 && c === (a >> 1) * 2 + (b & 1) ? 1 : 0);
    return [...products.map((p) => fraction(p.a[a] * p.b[b], 1)), ...[0, 1, 2, 3].map((c) => fraction(need(c), 1))];
  });
  const pivots: number[] = [];
  for (let col = 0; col < r; col++) {
    const at = pivots.length;
    const found = rows.findIndex((row, i) => i >= at && row[col][0] !== 0);
    if (found < 0) continue;
    [rows[at], rows[found]] = [rows[found], rows[at]];
    const lead = rows[at][col];
    rows[at] = rows[at].map((x) => over(x, lead));
    rows.forEach((row, i) => {
      const m = row[col];
      if (i !== at && m[0]) rows[i] = row.map((x, k) => minus(x, times(m, rows[at][k])));
    });
    pivots.push(col);
  }
  return [0, 1, 2, 3].map((c) => {
    if (rows.some((row, i) => i >= pivots.length && row[r + c][0] !== 0)) return null;
    const out: Fraction[] = products.map(() => [0, 1]);
    pivots.forEach((col, i) => (out[col] = rows[i][r + c]));
    return out;
  });
}

/** The products and the combinations as a scheme, when every entry can be made with whole-number multiples. */
export function schemeFrom(products: readonly Factors[]): Scheme | null {
  const parts = combinations(products);
  if (parts.some((p) => !p || p.some(([, bottom]) => bottom !== 1))) return null;
  return { m: 2, n: 2, p: 2, u: products.map((p) => [...p.a]), v: products.map((p) => [...p.b]), w: products.map((_, k) => parts.map((p) => p![k][0])) };
}
