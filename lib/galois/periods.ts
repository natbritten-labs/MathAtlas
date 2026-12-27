/** Gauss’s periods: the p-th roots of unity sorted into halves, or thirds, again and again. All arithmetic is in whole numbers. */
import { cx, add, polar, type Complex } from '@/lib/complex/arithmetic';

export function primitiveRoot(p: number): number {
  for (let g = 2; g < p; g++) { let [k, x] = [1, g]; while (x !== 1) { x = (x * g) % p; k++; } if (k === p - 1) return g; }
  return 1;
}
export function primeFactors(n: number): number[] { const out: number[] = []; for (let q = 2; q * q <= n; q++) while (n % q === 0) { out.push(q); n /= q; } if (n > 1) out.push(n); return out; }
/** The exponents in the k-th of e periods. */
export function period(p: number, e: number, k: number, g = primitiveRoot(p)): number[] {
  const out: number[] = [];
  let x = 1;
  for (let j = 0; j < p - 1; j++) { if (j % e === ((k % e) + e) % e) out.push(x); x = (x * g) % p; }
  return out;
}
export const sumOf = (p: number, exps: readonly number[]): Complex => exps.reduce((s, j) => add(s, polar(1, (2 * Math.PI * j) / p)), cx(0));
/** c₀ + c₁η₀ + … as counts of the powers of ζ: index j holds the coefficient of ζʲ. */
type Counts = number[];
const conv = (p: number, a: Counts, b: Counts): Counts => { const out = new Array<number>(p).fill(0); a.forEach((x, i) => { if (x) b.forEach((y, j) => { if (y) out[(i + j) % p] += x * y; }); }); return out; };
export interface Split {
  /** Number of periods before and after. */
  from: number;
  to: number;
  /** Which period is being split, and into which. */
  k: number;
  children: number[];
  /** Elementary symmetric functions of the children: a whole number and a whole multiple of each old period. */
  symmetric: { constant: number; of: number[] }[];
}
/** Splitting one of e periods into q pieces: the equation for the pieces has coefficients made of the old periods. */
export function split(p: number, e: number, q: number, k: number): Split {
  const g = primitiveRoot(p);
  const children = Array.from({ length: q }, (_, i) => k + i * e);
  const as = (list: readonly number[]): Counts => { const c = new Array<number>(p).fill(0); list.forEach((j) => c[j]++); return c; };
  // Π (1 + yηᵢ), collected by powers of y.
  let poly: Counts[] = [as([0])];
  for (const c of children) {
    const v = as(period(p, e * q, c, g));
    const next = [...poly.map((x) => x.slice()), new Array<number>(p).fill(0)];
    poly.forEach((x, i) => conv(p, x, v).forEach((y, j) => (next[i + 1][j] += y)));
    poly = next;
  }
  const names = Array.from({ length: e }, (_, i) => period(p, e, i, g));
  const symmetric = poly.slice(1).map((c) => {
    const of = names.map((n) => c[n[0]]);
    names.forEach((n, i) => { if (n.some((j) => c[j] !== of[i])) throw new Error('The coefficients are not made of the old periods'); });
    // 1 = −(sum of all roots), so take the smallest numbers.
    const low = Math.min(...of);
    return e === 1 ? { constant: c[0] - of[0], of: [0] } : { constant: c[0] - low, of: of.map((v) => v - low) };
  });
  return { from: e, to: e * q, k, children, symmetric };
}
/** The chain of splittings from one period to p − 1, by prime factors of p − 1, twos first. */
export function chainOf(p: number): number[] { return primeFactors(p - 1); }
export const isFermatPolygon = (n: number): boolean => { while (n % 2 === 0) n /= 2; for (const f of [3, 5, 17, 257, 65537]) if (n % f === 0) n /= f; return n === 1; };
export function totient(n: number): number { let out = n; for (const q of new Set(primeFactors(n))) out -= out / q; return out; }

/**
 * For a prime p and a prime n dividing p − 1: the n periods as an expression with one n-th root. The number under the
 * root is a whole-number combination of powers of ζ_n, given here constant term first with ζ_n^(n−1) eliminated.
 */
export function gaussResolvent(p: number, n: number): { under: number[]; sums: Complex[]; line: Complex; periods: Complex[] } {
  const g = primitiveRoot(p);
  const parts = Array.from({ length: n }, (_, k) => period(p, n, k, g));
  // An array of whole numbers indexed by powers of ζ_n and of ζ_p.
  const start = new Array<number>(n * p).fill(0);
  parts.forEach((list, k) => list.forEach((j) => (start[k * p + j] += 1)));
  let now = start.slice();
  const slim = (a: number[]) => {
    // Use both relations at every step, to keep the numbers small.
    for (let k = 0; k < n; k++) { const m = a[k * p + p - 1]; for (let j = 0; j < p; j++) a[k * p + j] -= m; }
    for (let j = 0; j < p; j++) { const m = a[(n - 1) * p + j]; for (let k = 0; k < n; k++) a[k * p + j] -= m; }
    return a;
  };
  for (let t = 1; t < n; t++) {
    const next = new Array<number>(n * p).fill(0);
    now.forEach((x, u) => { if (x) start.forEach((y, v) => { if (y) { const [k, j] = [(Math.floor(u / p) + Math.floor(v / p)) % n, ((u % p) + (v % p)) % p]; next[k * p + j] += x * y; } }); });
    now = slim(next);
  }
  const under = Array.from({ length: n - 1 }, (_, k) => now[k * p]);
  if (now.some((v, i) => i % p !== 0 && v !== 0)) throw new Error('The power is not a combination of the roots of unity');
  const periods = parts.map((l) => sumOf(p, l));
  const line = periods.reduce((s, z, k) => { const w = polar(1, (2 * Math.PI * k) / n); return add(s, { re: z.re * w.re - z.im * w.im, im: z.re * w.im + z.im * w.re }); }, cx(0));
  return { under, sums: Array.from({ length: n }, (_, k) => polar(1, (2 * Math.PI * k) / n)), line, periods };
}
