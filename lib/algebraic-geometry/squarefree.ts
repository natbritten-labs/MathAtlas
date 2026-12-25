/**
 * Taking repeated factors out of a polynomial in several letters.
 *
 * f = g² has the same zeros as g, but it never changes sign and its gradient vanishes on the whole
 * surface, so neither a search for sign changes nor the shading can work with it. A line in general
 * position shows whether anything repeats, and what degree is left. If something does, the reduced
 * polynomial s is found from s · Df = r · f, which is linear in the coefficients of s and r. That is
 * solved modulo primes and then checked exactly.
 */
import { add, degree, diff, equal, make, mul, primitive, scale, substitute, terms, type Poly } from './poly';
import { q, type Q } from './rational';
import { squarefreeParts, udeg } from './univariate';

const LINES = [[3, 7, -11, 5, 13, 2], [-5, 2, 9, 11, -3, 7], [8, -13, 1, 4, 5, -9]];
const PRIMES = [67108859, 67108837, 67108819, 67108777];
const WEIGHTS = [[3, 5, -7], [11, -2, 5]];

/** The degree that is left on a general line once repeats are gone. */
function reducedDegree(p: Poly): number {
  const d = degree(p);
  let best = 0;
  for (const l of LINES) {
    const at = Array.from({ length: p.n }, (_, i) => make(1, [{ e: [0], c: q(l[i]) }, { e: [1], c: q(l[i + 3]) }]));
    const u: bigint[] = new Array<bigint>(d + 1).fill(BigInt(0));
    for (const t of terms(primitive(substitute(p, at)))) u[t.e[0]] = t.c.n;
    if (u[d] === BigInt(0)) continue; // a special line
    best = Math.max(best, squarefreeParts(u).reduce((s, f) => s + udeg(f.factor), 0));
    if (best === d) return d;
  }
  return best || d;
}

function monomials(n: number, d: number): number[][] {
  if (n === 1) return Array.from({ length: d + 1 }, (_, k) => [k]);
  return Array.from({ length: d + 1 }, (_, k) => monomials(n - 1, d - k).map((m) => [k, ...m])).flat();
}
const inverse = (v: number, P: number) => {
  let [r, b, k] = [1, v % P, P - 2];
  for (; k > 0; k = Math.floor(k / 2)) {
    if (k % 2) r = (r * b) % P;
    b = (b * b) % P;
  }
  return r;
};

/** The solution of the linear system modulo P, scaled to have a 1 at its free place; null unless it is unique. */
function kernel(rows: number[][], n: number, P: number): { free: number; v: number[] } | null {
  const pivots: number[] = [];
  let r = 0;
  let free = -1;
  for (let c = 0; c < n; c++) {
    let k = r;
    while (k < rows.length && !rows[k][c]) k++;
    if (k === rows.length) {
      if (free >= 0) return null;
      free = c;
      continue;
    }
    [rows[r], rows[k]] = [rows[k], rows[r]];
    const inv = inverse(rows[r][c], P);
    const top = rows[r];
    for (let j = c; j < n; j++) top[j] = (top[j] * inv) % P;
    for (let i = 0; i < rows.length; i++) {
      const f = i === r ? 0 : rows[i][c];
      if (f) for (let j = c; j < n; j++) if (top[j]) rows[i][j] = (rows[i][j] + (P - f) * top[j]) % P;
    }
    pivots.push(c);
    r++;
  }
  if (free < 0) return null;
  const v = new Array<number>(n).fill(0);
  v[free] = 1;
  pivots.forEach((c, i) => (v[c] = (P - rows[i][free]) % P));
  return { free, v };
}

/** The fraction with a small top and bottom that leaves the remainder a modulo m. */
function fraction(a: bigint, m: bigint): Q | null {
  let [r0, r1, t0, t1] = [m, a, BigInt(0), BigInt(1)];
  while (BigInt(2) * r1 * r1 > m) {
    const k = r0 / r1;
    [r0, r1, t0, t1] = [r1, r0 - k * r1, t1, t0 - k * t1];
  }
  return t1 === BigInt(0) || BigInt(2) * t1 * t1 > m ? null : q(r1, t1);
}

/** The same zeros with every factor taken once. Returns p itself when nothing repeats. */
export function withoutRepeats(p: Poly): Poly {
  const d = degree(p);
  if (d < 2) return p;
  const e = reducedDegree(p);
  if (e >= d) return p;
  const f = primitive(p);
  const [S, R] = [monomials(p.n, e), monomials(p.n, e - 1)];
  const size = S.length + R.length;
  for (const w of WEIGHTS) {
    const D = Array.from({ length: p.n }, (_, i) => scale(diff(f, i), q(w[i]))).reduce(add);
    let [mod, sum, free] = [BigInt(1), [] as bigint[], -1];
    for (const P of PRIMES) {
      const residue = (c: bigint) => Number(((c % BigInt(P)) + BigInt(P)) % BigInt(P));
      const index = new Map<string, number[]>();
      const put = (g: Poly, by: number[][], from: number, sign: 1 | -1) => {
        for (const t of terms(g)) {
          const c = residue(BigInt(sign) * t.c.n);
          by.forEach((m, j) => {
            const key = m.map((v, i) => v + t.e[i]).join();
            let row = index.get(key);
            if (!row) index.set(key, (row = new Array<number>(size).fill(0)));
            row[from + j] = (row[from + j] + c) % P;
          });
        }
      };
      put(D, S, 0, 1);
      put(f, R, S.length, -1);
      const k = kernel([...index.values()], size, P);
      if (!k || (free >= 0 && k.free !== free)) break;
      free = k.free;
      // Chinese remainders, one prime at a time
      const step = BigInt(inverse(residue(mod), P));
      sum = k.v.map((v, i) => {
        const old = sum[i] ?? BigInt(0);
        return old + mod * ((((BigInt(v) - old) * step) % BigInt(P) + BigInt(P)) % BigInt(P));
      });
      mod *= BigInt(P);
      const c = sum.map((v) => fraction(v, mod));
      if (c.some((v) => !v)) continue;
      const s = make(p.n, S.map((m, i) => ({ e: m, c: c[i]! })));
      const r = make(p.n, R.map((m, i) => ({ e: m, c: c[S.length + i]! })));
      if (degree(s) === e && equal(mul(s, D), mul(r, f))) return primitive(s);
    }
  }
  return p;
}
