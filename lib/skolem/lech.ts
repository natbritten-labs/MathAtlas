/**
 * Lech’s example (1953): the Skolem–Mahler–Lech theorem needs characteristic 0.
 *
 * Over the field F_p(x), the sequence u(n) = (1 + x)ⁿ − xⁿ − 1 satisfies a linear recurrence of
 * order 3 with characteristic roots 1 + x, x and 1, no two of which have a root of unity as their
 * ratio. Yet u(n) = 0 exactly when every binomial coefficient C(n, i) with 0 < i < n is divisible by
 * p, which happens exactly when n is a power of p. The zeros 1, p, p², … are not a finite set plus
 * arithmetic progressions.
 */

/** Row n of Pascal’s triangle modulo p, from row n − 1. */
export function nextRowModP(row: readonly number[], p: number): number[] {
  const out = new Array<number>(row.length + 1);
  out[0] = 1;
  out[row.length] = 1;
  for (let i = 1; i < row.length; i++) out[i] = (row[i - 1] + row[i]) % p;
  return out;
}

/** Rows 0…N of Pascal’s triangle modulo p. */
export function pascalModP(N: number, p: number): number[][] {
  const rows: number[][] = [[1]];
  for (let n = 1; n <= N; n++) rows.push(nextRowModP(rows[n - 1], p));
  return rows;
}

/** Is (1 + x)ⁿ − xⁿ − 1 the zero polynomial over F_p? (n ≥ 1) */
export function lechVanishes(row: readonly number[]): boolean {
  for (let i = 1; i < row.length - 1; i++) if (row[i] !== 0) return false;
  return row.length > 1;
}

/** The n in 1…N with (1 + x)ⁿ = xⁿ + 1 in F_p[x]. */
export function lechZeros(N: number, p: number): number[] {
  const rows = pascalModP(N, p);
  const out: number[] = [];
  for (let n = 1; n <= N; n++) if (lechVanishes(rows[n])) out.push(n);
  return out;
}

/** The powers of p up to N, for comparison. */
export function powersUpTo(p: number, N: number): number[] {
  const out: number[] = [];
  for (let q = 1; q <= N; q *= p) out.push(q);
  return out;
}
