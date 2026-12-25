/**
 * The complex curve f(x, y) = 0 seen as sheets over the x-plane. Following the solutions y round each
 * branch point shows how the sheets are joined. That gives the pieces of the curve and the genus of each,
 * by the Riemann–Hurwitz formula. Branch points come from an exact discriminant; the walking is numerical.
 */
import { abs, add, cx, div, mul, scale, sub, type Complex } from '@/lib/complex/arithmetic';
import { polyRoots } from '@/lib/complex/polynomial';
import { dy, reduceCurve, resultantY, type BPoly } from './bivariate';
import type { Poly } from './poly';
import { complexRoots, squarefreeParts, udeg } from './univariate';

export interface Sheets {
  /** Coefficients of y^k, as polynomials in x with real coefficients, scaled. */
  columns: number[][];
  /** Number of sheets. */
  n: number;
  branch: Complex[];
  base: Complex;
  /** The solutions y above the base point, in a fixed order. */
  start: Complex[];
}
export interface Walk {
  x: Complex[];
  /** For each step, the solutions, sheet by sheet. */
  y: Complex[][];
}

const columnAt = (c: number[], x: Complex): Complex => {
  let [re, im] = [0, 0];
  for (let i = c.length - 1; i >= 0; i--) {
    const t = re * x.re - im * x.im + c[i];
    im = re * x.im + im * x.re;
    re = t;
  }
  return { re, im };
};
export const slicePoly = (s: Pick<Sheets, 'columns'>, x: Complex) => s.columns.map((c) => columnAt(c, x));

function evalBoth(p: Complex[], y: Complex): [Complex, Complex] {
  let [v, d] = [cx(0), cx(0)];
  for (let i = p.length - 1; i >= 0; i--) {
    d = add(mul(d, y), v);
    v = add(mul(v, y), p[i]);
  }
  return [v, d];
}

/** Follows every solution along a path, shortening the steps until no two can be confused. Null if the path runs into a branch point. */
export function follow(s: Pick<Sheets, 'columns'>, from: Complex[], path: readonly Complex[], keep = false): { end: Complex[]; walk: Walk } | null {
  let ys = from;
  const walk: Walk = { x: [path[0]], y: [ys] };
  for (let k = 1; k < path.length; k++) {
    const [a, b] = [path[k - 1], path[k]];
    let [t, h, tries] = [0, 1, 0];
    while (t < 1) {
      if (++tries > 4000 || h < 1e-9) return null;
      const u = Math.min(1, t + h);
      const x = add(a, scale(sub(b, a), u));
      const p = slicePoly(s, x);
      let ok = true;
      const next = ys.map((y0, i) => {
        let y = y0;
        for (let it = 0; it < 12 && ok; it++) {
          const [v, d] = evalBoth(p, y);
          if (abs(d) === 0) {
            ok = abs(v) === 0;
            break;
          }
          const step = div(v, d);
          y = sub(y, step);
          if (abs(step) < 1e-13 * (1 + abs(y))) break;
          if (it === 11) ok = abs(step) < 1e-8 * (1 + abs(y));
        }
        // stay well clear of the other sheets
        let gap = Infinity;
        for (let j = 0; j < ys.length; j++) if (j !== i) gap = Math.min(gap, abs(sub(ys[j], y0)));
        if (!(abs(sub(y, y0)) < 0.22 * gap)) ok = false;
        return y;
      });
      if (ok) {
        ys = next;
        t = u;
        h = Math.min(1 - t || 1, h * 1.8);
        if (keep) {
          walk.x.push(x);
          walk.y.push(ys);
        }
      } else h /= 2.5;
    }
    if (!keep) {
      walk.x.push(b);
      walk.y.push(ys);
    }
  }
  return { end: ys, walk };
}

/** Which starting sheet each finished one has landed on: result[i] is where sheet i ends up. */
export function permutation(start: readonly Complex[], end: readonly Complex[]): number[] {
  return end.map((y) => start.reduce((m, z, j) => (abs(sub(z, y)) < abs(sub(start[m], y)) ? j : m), 0));
}
export const cyclesOf = (p: readonly number[]): number[][] => {
  const seen = new Set<number>();
  const out: number[][] = [];
  p.forEach((_, i) => {
    if (seen.has(i)) return;
    const c: number[] = [];
    for (let j = i; !seen.has(j); j = p[j]) {
      seen.add(j);
      c.push(j);
    }
    out.push(c);
  });
  return out;
};

const circle = (c: Complex, r: number, from: number, turns = 1, steps = 24): Complex[] => Array.from({ length: steps + 1 }, (_, k) => cx(c.re + r * Math.cos(from + (2 * Math.PI * turns * k) / steps), c.im + r * Math.sin(from + (2 * Math.PI * turns * k) / steps)));

/** A way from the base to a branch point, once round it, and back. */
export function lasso(s: Pick<Sheets, 'branch' | 'base'>, i: number): Complex[] {
  const b = s.branch[i];
  const near = Math.min(...s.branch.map((c, j) => (j === i ? Infinity : abs(sub(b, c)))), abs(sub(b, s.base)));
  const r = 0.35 * Math.min(near, 2);
  const d = sub(s.base, b);
  const angle = Math.atan2(d.im, d.re);
  const ring = circle(b, r, angle);
  return [s.base, ring[0], ...ring.slice(1), s.base];
}

export function sheetsOf(f: Poly): Sheets {
  const { rest } = reduceCurve(f);
  return sheetsOfB(rest);
}
function sheetsOfB(rest: BPoly): Sheets {
  const nums = rest.map((c) => c.map(Number));
  const big = Math.max(...nums.flat().map(Math.abs), 1e-300);
  const columns = nums.map((c) => c.map((v) => v / big));
  const n = columns.length - 1;
  const disc = n > 1 ? resultantY(rest, dy(rest)) : rest[rest.length - 1];
  const branch = squarefreeParts(disc).flatMap((p) => complexRoots(p.factor)).map((z) => (Math.abs(z.im) < 1e-9 * (1 + Math.abs(z.re)) ? cx(z.re) : z));
  const reach = Math.max(1, ...branch.map(abs)) * 1.35 + 0.3;
  // of several places on the big circle, the one whose straight roads keep furthest from other branch points
  let best: [number, Complex] = [-1, cx(0, -reach)];
  for (let k = 0; k < 24; k++) {
    const a = -Math.PI / 2 + 0.13 + (2 * Math.PI * k) / 24;
    const base = cx(reach * Math.cos(a), reach * Math.sin(a));
    let clear = Infinity;
    for (const b of branch) for (const c of branch) if (b !== c) {
      const d = sub(b, base);
      const t = Math.max(0, Math.min(1, ((c.re - base.re) * d.re + (c.im - base.im) * d.im) / (abs(d) ** 2 || 1)));
      clear = Math.min(clear, abs(sub(c, add(base, scale(d, t)))));
    }
    if (clear > best[0]) best = [clear, base];
  }
  const s = { columns, n, branch, base: best[1] };
  const start = polyRoots(slicePoly(s, best[1])).sort((a, b) => a.re - b.re || a.im - b.im);
  return { ...s, start };
}

export interface GenusReport {
  sheets: Sheets;
  /** The change of places at each branch point, null where the sheets could not be followed. */
  turns: number[][];
  infinity: number[];
  /** Complex pieces of the curve: which sheets, and the genus of each. */
  pieces: { sheets: number[]; genus: number }[];
  /** Vertical lines on the curve, complex ones included. They are not among the pieces. */
  vertical: number;
}
/** Pieces and genus of the complex curve. Null when the numerics cannot be trusted. */
export function genusReport(f: Poly): GenusReport | null {
  const { vertical, rest } = reduceCurve(f);
  const lines = Math.max(0, udeg(vertical));
  if (rest.length < 2) return { sheets: { columns: [], n: 0, branch: [], base: cx(0), start: [] }, turns: [], infinity: [], pieces: [], vertical: lines };
  const s = sheetsOfB(rest);
  if (s.n < 1 || s.start.length !== s.n) return null;
  const turns: number[][] = [];
  const isPermutation = (p: number[]) => new Set(p).size === p.length;
  for (let i = 0; i < s.branch.length; i++) {
    const r = follow(s, s.start, lasso(s, i));
    if (!r) return null;
    const p = permutation(s.start, r.end);
    if (!isPermutation(p)) return null;
    turns.push(p);
  }
  const big = follow(s, s.start, circle(cx(0), abs(s.base), Math.atan2(s.base.im, s.base.re), 1, 48));
  if (!big) return null;
  const infinity = permutation(s.start, big.end);
  if (!isPermutation(infinity)) return null;
  // sheets joined by any turn belong to one piece
  const parent = s.start.map((_, i) => i);
  const root = (i: number): number => (parent[i] === i ? i : (parent[i] = root(parent[i])));
  for (const p of [...turns, infinity]) p.forEach((j, i) => (parent[root(i)] = root(j)));
  const groups = new Map<number, number[]>();
  s.start.forEach((_, i) => groups.set(root(i), [...(groups.get(root(i)) ?? []), i]));
  const pieces = [...groups.values()].map((sheets) => {
    let lost = 0;
    for (const p of [...turns, infinity]) for (const c of cyclesOf(p)) if (sheets.includes(c[0])) lost += c.length - 1;
    return { sheets, genus: 1 - sheets.length + lost / 2 };
  });
  if (pieces.some((p) => !Number.isInteger(p.genus) || p.genus < 0)) return null;
  return { sheets: s, turns, infinity, pieces, vertical: lines };
}
