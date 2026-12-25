/**
 * All mn meeting points of two plane curves: real, complex, at infinity and repeated.
 *
 * Both equations are made homogeneous and moved by a whole-number change of coordinates that puts every
 * meeting point in general position. One resultant, computed exactly, then has degree mn, and the
 * multiplicity of a root of it is the multiplicity of the meeting point above it.
 */
import { polyRoots } from '@/lib/complex/polynomial';
import { abs, add as cadd, mul as cmul, scale as cscale, type Complex } from '@/lib/complex/arithmetic';
import { compile, degree, diff, homogenize, make, primitive, substitute, terms, type Poly } from './poly';
import { resultantY, toBPoly } from './bivariate';
import { q, qnum, Q0, qadd, qmul } from './rational';
import { complexRoots, countRoots, squarefreeParts, sturmChain, trim, udeg, ugcd, uprimitive, type UPoly } from './univariate';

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

/** The directions in which both curves run to infinity, from the terms of highest degree. Which they are, and how many, is exact. */
function commonDirections(f: Poly, g: Poly): [Complex, Complex][] {
  const [a, b] = [f, g].map((p): UPoly => {
    const d = degree(p);
    const u: UPoly = new Array<bigint>(d + 1).fill(BigInt(0));
    const top = make(2, terms(p).filter((t) => t.e[0] + t.e[1] === d));
    for (const t of terms(primitive(top))) u[t.e[0]] = t.c.n;
    return u;
  });
  const out: [Complex, Complex][] = [];
  const [one, zero] = [{ re: 1, im: 0 }, { re: 0, im: 0 }];
  if (a[a.length - 1] === BigInt(0) && b[b.length - 1] === BigInt(0)) out.push([one, zero]);
  const shared = ugcd(uprimitive(trim(a)), uprimitive(trim(b)));
  for (const { factor } of squarefreeParts(shared)) for (const t of complexRoots(factor)) out.push([t, one]);
  return out;
}
/** How far a point is from the point (u : v : 0), as the size of their cross product. */
function awayFrom(p: readonly Complex[], [u, v]: [Complex, Complex]): number {
  const s = Math.hypot(abs(u), abs(v));
  const cross = cadd(cmul(p[0], v), cscale(cmul(p[1], u), -1));
  return (abs(cross) + abs(p[2]) * s) / s;
}

/** A few Newton steps in the original coordinates, kept only while they stay close and help. */
function polish(f: Poly, g: Poly, x: Complex, y: Complex): [Complex, Complex] {
  const [F, G, Fx, Fy, Gx, Gy] = [f, g, diff(f, 0), diff(f, 1), diff(g, 0), diff(g, 1)].map((p) => compile(p));
  let [a, b] = [x.re, y.re];
  for (let i = 0; i < 6; i++) {
    const [u, v, p, r, s, t] = [F(a, b), G(a, b), Fx(a, b), Fy(a, b), Gx(a, b), Gy(a, b)];
    const det = p * t - r * s;
    const [da, db] = [(u * t - v * r) / det, (v * p - u * s) / det];
    if (!Number.isFinite(da + db) || Math.hypot(a - da - x.re, b - db - y.re) > 1e-3 * (1 + Math.hypot(x.re, y.re))) return [x, y];
    [a, b] = [a - da, b - db];
  }
  return [{ re: a, im: 0 }, { re: b, im: 0 }];
}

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
  const realX = new Set<Meeting>();
  for (const { factor, multiplicity } of squarefreeParts(R)) {
    // Sturm's theorem says how many of these are real, so rounding does not have to
    const Xs = complexRoots(factor).sort((u, v) => Math.abs(u.im) / (1 + abs(u)) - Math.abs(v.im) / (1 + abs(v)));
    const reals = countRoots(sturmChain(factor));
    for (const [i, X] of Xs.entries()) {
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
      const found: Meeting = { at: p, multiplicity, kind: 'complex' };
      if (i < reals) realX.add(found);
      meetings.push(found);
    }
  }
  // Each common direction is one meeting at infinity; the nearest one is it.
  const far = new Set<Meeting>();
  for (const way of commonDirections(f, g)) {
    const left = meetings.filter((m) => !far.has(m));
    if (left.length) far.add(left.reduce((s, m) => (awayFrom(m.at, way) < awayFrom(s.at, way) ? m : s)));
  }
  for (const m of meetings) {
    const [isReal, infinite] = [realX.has(m), far.has(m)];
    m.kind = infinite ? (isReal ? 'infinite' : 'complex-infinite') : isReal ? 'real' : 'complex';
    if (infinite) continue;
    const w = 1 / (abs(m.at[2]) ** 2 || 1e-300);
    const over = (z: Complex) => cscale(cmul(z, { re: m.at[2].re, im: -m.at[2].im }), w);
    [m.x, m.y] = [over(m.at[0]), over(m.at[1])];
    if (isReal) {
      m.x.im = m.y.im = 0;
    }
  }
  const simple = meetings.filter((m) => m.kind === 'real' && m.multiplicity === 1);
  const better = simple.map((m) => polish(f, g, m.x!, m.y!));
  // two that end in one place were too close together to improve
  const alone = better.map(([x, y], i) => better.every(([u, v], j) => i === j || Math.hypot(x.re - u.re, y.re - v.re) > 1e-9 * (1 + Math.hypot(x.re, y.re))));
  simple.forEach((m, i) => alone[i] && ([m.x, m.y] = better[i]));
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
