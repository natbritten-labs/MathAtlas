/**
 * All mn meeting points of two plane curves: real, complex, at infinity and repeated.
 *
 * Both equations are made homogeneous and moved by a whole-number change of coordinates that puts every
 * meeting point in general position. One resultant, computed exactly, then has degree mn, and the
 * multiplicity of a root of it is the multiplicity of the meeting point above it.
 */
import { polyRoots } from '@/lib/complex/polynomial';
import { abs, add as cadd, mul as cmul, scale as cscale, type Complex } from '@/lib/complex/arithmetic';
import { degree, homogenize, make, substitute, terms, type Poly } from './poly';
import { resultantY, toBPoly } from './bivariate';
import { q, qnum, Q0, qadd, qmul } from './rational';
import { complexRoots, squarefreeParts, udeg } from './univariate';

export interface Meeting {
  /** Coordinates x : y : z, scaled so that the largest has size 1. */
  at: [Complex, Complex, Complex];
  multiplicity: number;
  kind: 'real' | 'complex' | 'infinite' | 'complex-infinite';
  /** x/z and y/z, for a point that is not at infinity. */
  x?: Complex;
  y?: Complex;
}
export type Intersection = { shared: true } | { shared: false; expected: number; meetings: Meeting[]; total: number };

type M3 = [number, number, number][];
const MOVES: M3[] = [
  [[11, 23, 4], [17, 5, -29], [3, -13, 31]],
  [[29, -7, 13], [8, 37, 5], [-19, 11, 41]],
  [[5, 43, -17], [-31, 9, 23], [14, 19, 47]],
];

function move(p: Poly, m: M3): Poly {
  const rows = m.map((r) => make(3, r.map((c, i) => ({ e: [0, 1, 2].map((k) => +(k === i)), c: q(c) }))));
  return substitute(homogenize(p), rows);
}
const flat = (p: Poly): Poly => make(2, terms(p).map((t) => ({ e: t.e.slice(0, 2), c: t.c })));

const real = (z: Complex, tol: number) => Math.abs(z.im) < tol;

function solve(f: Poly, g: Poly, m: M3): Intersection | null {
  const [F, G] = [toBPoly(flat(move(f, m))), toBPoly(flat(move(g, m)))];
  const [df, dg] = [degree(f), degree(g)];
  if (F.length - 1 !== df || G.length - 1 !== dg) return null;
  const R = resultantY(F, G);
  if (!R.length) return { shared: true };
  if (udeg(R) !== df * dg) return null;
  const cols = [F, G].map((b) => {
    const nums = b.map((u) => u.map(Number));
    const big = Math.max(...nums.flat().map(Math.abs));
    return nums.map((u) => u.map((v) => v / big));
  });
  const at = (b: number[][], x: Complex) => b.map((u) => u.reduceRight<Complex>((v, c) => cadd(cmul(v, x), { re: c, im: 0 }), { re: 0, im: 0 }));
  const meetings: Meeting[] = [];
  for (const { factor, multiplicity } of squarefreeParts(R))
    for (const X of complexRoots(factor)) {
      const [a, b] = cols.map((c) => at(c, X));
      const [ya, yb] = [polyRoots(a), polyRoots(b)];
      // The common root: the closest pair of roots, one from each curve.
      let best: [number, Complex] = [Infinity, { re: 0, im: 0 }];
      for (const u of ya) for (const v of yb) {
        const d = Math.hypot(u.re - v.re, u.im - v.im);
        if (d < best[0]) best = [d, { re: (u.re + v.re) / 2, im: (u.im + v.im) / 2 }];
      }
      const Y = best[1];
      const raw = m.map((r) => cadd(cadd(cscale(X, r[0]), cscale(Y, r[1])), { re: r[2], im: 0 }));
      const top = raw.reduce((s, z) => (abs(z) > abs(s) ? z : s));
      const inv = { re: top.re / abs(top) ** 2, im: -top.im / abs(top) ** 2 };
      const p = raw.map((z) => cmul(z, inv)) as [Complex, Complex, Complex];
      const tol = multiplicity > 1 ? 2e-4 : 1e-6;
      const isReal = real(X, 1e-7 * Math.max(1, Math.abs(X.re)));
      const infinite = abs(p[2]) < tol;
      const w = 1 / (abs(p[2]) ** 2 || 1);
      const over = (z: Complex) => cscale(cmul(z, { re: p[2].re, im: -p[2].im }), w);
      meetings.push({
        at: p,
        multiplicity,
        kind: infinite ? (isReal ? 'infinite' : 'complex-infinite') : isReal ? 'real' : 'complex',
        ...(infinite ? {} : { x: over(p[0]), y: over(p[1]) }),
      });
    }
  return { shared: false, expected: df * dg, meetings, total: meetings.reduce((s, v) => s + v.multiplicity, 0) };
}

export function meet(f: Poly, g: Poly): Intersection {
  let found: Intersection | null = null;
  for (const m of MOVES) {
    const now = solve(f, g, m);
    if (!now) continue;
    if (now.shared) return now;
    // Two points above one another would pass for one: believe the view that separates the most.
    if (!found || found.shared || now.meetings.length > found.meetings.length) found = now;
    if (found.meetings.every((v) => v.multiplicity === 1)) break;
  }
  if (!found) throw new Error('no general position found');
  return found;
}

/**
 * A basis of the local ring at the origin: monomials that stay independent once everything the two
 * equations generate is set to zero, near the origin only. Its size is the intersection multiplicity.
 * Null when the multiplicity is above `cap`, as it is when the curves share a piece through the origin.
 */
export function localBasis(f: Poly, g: Poly, cap = 40): [number, number][] | null {
  const run = (N: number): [number, number][] => {
    // Work with power series cut off at degree N; each row is a multiple of f or g.
    const mono: [number, number][] = [];
    for (let d = 0; d < N; d++) for (let i = d; i >= 0; i--) mono.push([i, d - i]);
    const index = new Map(mono.map((m, i) => [m.join(), i]));
    const P = 2147483629;
    const mod = (a: number, b: number) => Number((BigInt(a) * BigInt(b)) % BigInt(P));
    const inverse = (a: number) => {
      let [r, base, e] = [1, a, P - 2];
      while (e) {
        if (e & 1) r = mod(r, base);
        base = mod(base, base);
        e = Math.floor(e / 2);
      }
      return r;
    };
    const residue = (n: bigint, d: bigint) => {
      const p = BigInt(P);
      const [a, b] = [Number(((n % p) + p) % p), Number(((d % p) + p) % p)];
      return mod(a, inverse(b));
    };
    const rows: Map<number, number>[] = [];
    for (const h of [f, g]) {
      const ts = terms(h).map((t) => ({ e: t.e, c: residue(t.c.n, t.c.d) }));
      for (const [a, b] of mono) {
        const row = new Map<number, number>();
        for (const { e, c } of ts) {
          const k = index.get(`${e[0] + a},${e[1] + b}`);
          if (k !== undefined && c) row.set(k, c);
        }
        if (row.size) rows.push(row);
      }
    }
    // Eliminate from the lowest-degree monomial up, so the pivots are leading terms of the local kind.
    const pivots = new Map<number, Map<number, number>>();
    for (const row of rows) {
      while (row.size) {
        const k = Math.min(...row.keys());
        const by = pivots.get(k);
        if (!by) {
          const inv = inverse(row.get(k)!);
          for (const [i, c] of row) row.set(i, mod(c, inv));
          pivots.set(k, row);
          break;
        }
        const c = row.get(k)!;
        for (const [i, v] of by) {
          const s = ((row.get(i) ?? 0) + P - mod(c, v)) % P;
          if (s) row.set(i, s);
          else row.delete(i);
        }
      }
    }
    return mono.filter((_, i) => !pivots.has(i));
  };
  for (const N of [6, 10, 16]) {
    const b = run(N);
    // Settled once nothing of top degree is left over.
    if (b.every(([i, j]) => i + j < N - 1)) return b.length <= cap ? b : null;
  }
  return null;
}

/** The value of p moved so that (a, b) becomes the origin. */
export function recentre(p: Poly, a: Parameters<typeof qnum>[0], b: Parameters<typeof qnum>[0]): Poly {
  const shift = (i: number, c: typeof a) => make(2, [{ e: [+(i === 0), +(i === 1)], c: q(1) }, { e: [0, 0], c: qadd(Q0, qmul(c, q(1))) }]);
  return substitute(p, [shift(0, a), shift(1, b)]);
}
