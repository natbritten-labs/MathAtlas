/** Exact polynomials for sums and products of algebraic numbers, and Cantor's list of them. */
import { rootsOf } from './sky';

const B0 = BigInt(0);
const B1 = BigInt(1);

/** Coefficients of det(xI − M), constant term first (Faddeev and LeVerrier's method, exact for whole numbers). */
export function characteristic(m: readonly (readonly bigint[])[]): bigint[] {
  const n = m.length;
  const c = Array<bigint>(n + 1).fill(B0);
  c[n] = B1;
  let a: bigint[][] = m.map((r) => r.map(() => B0));
  for (let k = 1; k <= n; k++) {
    // a := m·a + c[n−k+1]·I
    const next = m.map((r) => a[0].map((_, j) => r.reduce((s, v, i) => s + v * a[i][j], B0)));
    for (let i = 0; i < n; i++) next[i][i] += c[n - k + 1];
    a = next;
    let trace = B0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) trace += m[i][j] * a[j][i];
    c[n - k] = -trace / BigInt(k);
  }
  return c;
}

/** The matrix of "multiply by α" in the powers of α, for α a root of a monic polynomial. */
const companion = (p: readonly bigint[]): bigint[][] => {
  const n = p.length - 1;
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (j === n - 1 ? -p[i] : i === j + 1 ? B1 : B0)));
};

/** The polynomial whose roots are all the sums (or products) of a root of p and a root of q. Both must be monic. */
export function combinePolynomials(p: readonly bigint[], q: readonly bigint[], op: '+' | '×'): bigint[] {
  const [a, b] = [companion(p), companion(q)];
  const [n, m] = [a.length, b.length];
  const big = Array.from({ length: n * m }, (_, r) => Array.from({ length: n * m }, (_, s) => {
    const [i, k, j, l] = [Math.floor(r / m), r % m, Math.floor(s / m), s % m];
    return op === '×' ? a[i][j] * b[k][l] : (k === l ? a[i][j] : B0) + (i === j ? b[k][l] : B0);
  }));
  return characteristic(big);
}

export interface Listed {
  value: number;
  poly: number[];
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));

/**
 * Cantor's list of the real algebraic numbers, cut down to those between 0 and 1. Polynomials come in order of
 * degree − 1 plus the sizes of all coefficients, and only finitely many share the same total.
 */
export function cantorList(count: number): Listed[] {
  const out: Listed[] = [];
  for (let total = 1; out.length < count && total < 12; total++) {
    for (let degree = 1; degree <= total; degree++) {
      const left = total - (degree - 1);
      const c = Array<number>(degree + 1).fill(0);
      const fill = (k: number, rest: number) => {
        if (k < 0) {
          if (rest) return;
          if (c.reduce(gcd, 0) !== 1) return;
          const z = rootsOf(c);
          if (!z) return;
          for (let i = 0; i < degree; i++) {
            const x = z[2 * i];
            if (Math.abs(z[2 * i + 1]) > 1e-9 || x <= 1e-9 || x >= 1 - 1e-9 || out.some((e) => Math.abs(e.value - x) < 1e-10)) continue;
            out.push({ value: x, poly: [...c] });
          }
          return;
        }
        for (let v = 0; v <= rest; v++) {
          for (const s of v && k < degree ? [-1, 1] : [1]) {
            if (k === degree && !v) continue;
            c[k] = s * v;
            fill(k - 1, rest - v);
          }
        }
        c[k] = 0;
      };
      fill(degree, left);
    }
  }
  return out.slice(0, count);
}
