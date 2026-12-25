/**
 * Tracing a real plane curve without guessing.
 *
 * The curve is first tilted a little, so that no vertical line touches it twice and nothing runs off
 * vertically. Then exact arithmetic does the counting: the discriminant says at which x something can
 * happen, Sturm's theorem traps those x between fractions and counts the strands in between, and the
 * multiplicity of each discriminant root says what happens there. Between two such x the strands
 * never meet, so joining the first to the first, the second to the second and so on is correct.
 * Floating point is used only to place the ink.
 */
import { substitute, variable, add, scale, degree, primitive, type Poly } from './poly';
import { bdivide, bgcdY, curveDegree, dy, fromBPoly, resultantY, sliceAt, toBPoly, type BPoly } from './bivariate';
import { horner, realRootsOf } from './numeric';
import { polyRoots } from '@/lib/complex/polynomial';
import { q, qnum, type Q } from './rational';
import { countRoots, realRoots, squarefreeParts, sturmChain, udeg, type RealRoot } from './univariate';

export type SpecialKind = 'node' | 'isolated' | 'cusp' | 'tacnode' | 'other';
export interface SingularPoint {
  x: number;
  y: number;
  kind: SpecialKind;
  /** How many of the curve's strands, counted with complex ones, meet a general line there. */
  multiplicity: number;
  /** The Milnor number: how many ordinary critical points the singularity holds. */
  milnor: number;
  /** Real strands leaving the point. */
  strands: number;
}
interface Critical {
  X: number;
  Y: number;
  /** strands below the point, passing it by */
  below: number;
  left: number;
  right: number;
}
export interface CurveTopology {
  degree: number;
  /** The equation without repeated factors. */
  reduced: Poly;
  singular: SingularPoint[];
  /** Pieces of the curve in the plane, by kind. A crossing joins two pieces into one. */
  closed: number;
  unbounded: number;
  isolated: number;
  /** Real points where the tilted vertical direction is tangent, and singular ones. */
  critical: Critical[];
  /** Strand counts between the critical values, from far left to far right. */
  counts: number[];
  /** Discriminant roots that are repeated, complex ones included: how many, and how often each repeats. */
  complexSingular: { count: number; perPoint: number }[];
  slant: number;
  tilted: BPoly;
  /** The number of exact Sturm counts made. */
  checks: number;
}

const SLANTS: Q[] = [q(5, 17), q(-7, 19), q(11, 13), q(-3, 23)];
export class CurveError extends Error {}

function clusterAt(coeffs: number[]): { Y: number; size: number; simple: number[] } | null {
  const roots = polyRoots(coeffs.map((re) => ({ re, im: 0 })));
  const scaleOf = Math.max(1e-3, ...roots.map((r) => Math.hypot(r.re, r.im)).sort((a, b) => a - b).slice(0, Math.ceil(roots.length / 2)));
  let best: { Y: number; size: number; simple: number[]; score: number } | null = null;
  for (const seed of roots) {
    const near = roots.map((r, i) => ({ i, d: Math.hypot(r.re - seed.re, r.im - seed.im) })).sort((a, b) => a.d - b.d);
    for (let k = 2; k <= roots.length; k++) {
      const ids = near.slice(0, k).map((v) => v.i);
      const [re, im] = [ids.reduce((s, i) => s + roots[i].re, 0) / k, ids.reduce((s, i) => s + roots[i].im, 0) / k];
      const r = Math.max(...ids.map((i) => Math.hypot(roots[i].re - re, roots[i].im - im)));
      const rest = roots.filter((_, i) => !ids.includes(i));
      const gap = Math.min(1e6, ...rest.map((z) => Math.hypot(z.re - re, z.im - im)));
      // rounding spreads a k-fold root over about ε^(1/k)
      const spread = 40 * 1e-15 ** (1 / k) * Math.max(scaleOf, Math.abs(re));
      if (r > spread || Math.abs(im) > spread) continue;
      const score = gap / (r + 1e-9);
      const real = rest.filter((z) => Math.abs(z.im) < 1e-7 * Math.max(1, Math.abs(z.re)) || Math.abs(z.im) < 1e-9 * scaleOf).map((z) => z.re);
      if (!best || score > best.score) best = { Y: re, size: k, simple: real, score };
    }
  }
  return best;
}

function analyse(rest: BPoly, slant: Q, reduced: Poly): CurveTopology | null {
  const [X, Y] = [variable(2, 0), variable(2, 1)];
  // new X = x + s·y, new Y = y, so x = X − s·Y
  const tilted = toBPoly(substitute(reduced, [add(X, scale(Y, q(-slant.n, slant.d))), Y]));
  const d = tilted.length - 1;
  if (d !== curveDegree(rest)) return null; // still something vertical: tilt another way
  const s = qnum(slant);
  const base: CurveTopology = { degree: d, reduced, singular: [], closed: 0, unbounded: 0, isolated: 0, critical: [], counts: [], complexSingular: [], slant: s, tilted, checks: 0 };
  if (d === 0) return { ...base, counts: [0] };
  if (d === 1) return { ...base, counts: [1], unbounded: 1 };
  const disc = resultantY(tilted, dy(tilted));
  if (!disc.length) return null;
  const parts = squarefreeParts(disc);
  const roots: (RealRoot & { m: number })[] = parts.flatMap(({ factor, multiplicity }) => realRoots(factor).map((r) => ({ ...r, m: multiplicity }))).sort((a, b) => a.value - b.value);
  // fractions strictly between neighbours
  const between: Q[] = [];
  const minus = (a: Q, k: number) => q(a.n - BigInt(k) * a.d, a.d);
  if (!roots.length) between.push(q(0));
  else {
    between.push(minus(roots[0].lo, 1));
    for (let i = 0; i + 1 < roots.length; i++) {
      const [a, b] = [roots[i].hi, roots[i + 1].lo];
      if (qnum(a) >= qnum(b) && a.n * b.d >= b.n * a.d) return null;
      between.push(q(a.n * b.d + b.n * a.d, BigInt(2) * a.d * b.d));
    }
    between.push(minus(roots[roots.length - 1].hi, -1));
  }
  const counts = between.map((x) => countRoots(sturmChain(sliceAt(tilted, x))));
  const cols = tilted.map((c) => c.map(Number));
  const big = Math.max(...cols.flat().map(Math.abs));
  const nums = cols.map((c) => c.map((v) => v / big));
  const critical: Critical[] = [];
  const singular: SingularPoint[] = [];
  for (let i = 0; i < roots.length; i++) {
    const X0 = roots[i].value;
    const found = clusterAt(nums.map((c) => horner(c, X0)));
    const [L, R] = [counts[i], counts[i + 1]];
    if (!found) {
      // the double point is complex: nothing real happens here
      if (L !== R) return null;
      critical.push({ X: X0, Y: NaN, below: 0, left: 0, right: 0 });
      continue;
    }
    const below = found.simple.filter((y) => y < found.Y).length;
    const above = found.simple.length - below;
    const [left, right] = [L - below - above, R - below - above];
    if (left < 0 || right < 0 || (left + right) % 2 || left > found.size || right > found.size) return null;
    critical.push({ X: X0, Y: found.Y, below, left, right });
    if (roots[i].m > 1) {
      const milnor = roots[i].m - found.size + 1;
      const strands = left + right;
      const kind: SpecialKind = strands === 0 ? 'isolated' : found.size > 2 ? 'other' : milnor === 1 ? 'node' : milnor === 2 ? 'cusp' : milnor === 3 ? 'tacnode' : 'other';
      singular.push({ x: X0 - s * found.Y, y: found.Y, kind, multiplicity: found.size, milnor, strands });
    }
  }
  // Join strands and points into pieces.
  const parent: number[] = [];
  const fresh = () => parent.push(parent.length) - 1;
  const root = (i: number): number => (parent[i] === i ? i : (parent[i] = root(parent[i])));
  const join = (a: number, b: number) => (parent[root(a)] = root(b));
  const strand = counts.map((c) => Array.from({ length: c }, fresh));
  const vertex = critical.map((c, i) => {
    if (Number.isNaN(c.Y)) {
      strand[i].forEach((a, k) => join(a, strand[i + 1][k]));
      return -1;
    }
    const v = fresh();
    strand[i].forEach((a, k) => {
      if (k < c.below) join(a, strand[i + 1][k]);
      else if (k < c.below + c.left) join(a, v);
      else join(a, strand[i + 1][k - c.left + c.right]);
    });
    for (let k = 0; k < c.right; k++) join(strand[i + 1][c.below + k], v);
    return v;
  });
  const open = new Set([...strand[0], ...strand[strand.length - 1]].map(root));
  const all = new Set([...strand.flat(), ...vertex.filter((v) => v >= 0)].map(root));
  const alone = new Set(critical.flatMap((c, i) => (vertex[i] >= 0 && c.left + c.right === 0 ? [root(vertex[i])] : [])));
  return {
    ...base,
    singular,
    critical,
    counts,
    unbounded: open.size,
    isolated: alone.size,
    closed: [...all].filter((r) => !open.has(r) && !alone.has(r)).length,
    complexSingular: parts.filter((p) => p.multiplicity > 1).map((p) => ({ count: udeg(p.factor), perPoint: p.multiplicity })),
    checks: counts.length,
  };
}

/** The exact shape of the real curve p = 0. Throws a CurveError with a readable message if there is no curve or it is too hard. */
export function traceTopology(p: Poly): CurveTopology {
  if (p.t.size === 0) throw new CurveError('That is zero everywhere, so every point is a solution.');
  const d0 = degree(p);
  if (d0 === 0) throw new CurveError('That is a number that is never zero, so there is no curve.');
  let whole = toBPoly(p);
  // Repeated factors are easiest to remove after a tilt, when none of them is vertical.
  const [X, Y] = [variable(2, 0), variable(2, 1)];
  const t = q(4, 7);
  const leaning = toBPoly(substitute(p, [add(X, scale(Y, t)), Y]));
  const g = bgcdY(leaning, dy(leaning));
  let reduced = primitive(p);
  if (g.length > 1) {
    reduced = primitive(substitute(fromBPoly(bdivide(leaning, g)), [add(X, scale(Y, q(-4, 7))), Y]));
    whole = toBPoly(reduced);
  }
  for (const slant of SLANTS) {
    const found = analyse(whole, slant, reduced);
    if (found) return found;
  }
  throw new CurveError('This curve is too intricate to certify here.');
}

export interface View {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}
export interface Strand {
  points: [number, number][];
}

/** Polylines for the part of the curve near a window. `pixel` is the size of one pixel in curve units. */
export function strands(c: CurveTopology, view: View, pixel: number): Strand[] {
  const s = c.slant;
  const cornersX = [view.x0 + s * view.y0, view.x0 + s * view.y1, view.x1 + s * view.y0, view.x1 + s * view.y1];
  const [lo, hi] = [Math.min(...cornersX) - 2 * pixel, Math.max(...cornersX) + 2 * pixel];
  const margin = 0.05 * (view.y1 - view.y0) + 4 * pixel;
  const inside = ([x, y]: [number, number]) => x > view.x0 - margin && x < view.x1 + margin && y > view.y0 - margin && y < view.y1 + margin;
  const big = Math.max(...c.tilted.flat().map((v) => Math.abs(Number(v))));
  const cols = c.tilted.map((u) => u.map((v) => Number(v) / big));
  const roots = (X: number) => realRootsOf(cols.map((u) => horner(u, X)));
  const out: Strand[] = [];
  const crit = c.critical;
  for (let i = 0; i < c.counts.length; i++) {
    const n = c.counts[i];
    const [a, b] = [i ? crit[i - 1].X : -Infinity, i < crit.length ? crit[i].X : Infinity];
    const [from, to] = [Math.max(a, lo), Math.min(b, hi)];
    if (!n || from >= to) continue;
    const ends = [a >= lo, b <= hi];
    const at = (u: number) => {
      // slow down towards a critical value, where strands can turn vertical
      const e = ends[0] && ends[1] ? u * u * (3 - 2 * u) : ends[0] ? u * u : ends[1] ? 1 - (1 - u) * (1 - u) : u;
      return from + (to - from) * e;
    };
    const N = Math.min(60, Math.max(10, Math.ceil((to - from) / pixel / 12)));
    type Sample = { u: number; ys: number[] };
    const sample = (u: number): Sample | null => {
      const X = at(u);
      const ys = roots(X);
      return ys.length === n && X > a && X < b ? { u, ys } : null;
    };
    const base: Sample[] = [];
    for (let k = 0; k <= N; k++) {
      const v = sample(Math.min(1 - 1e-4, Math.max(1e-4, k / N)));
      if (v) base.push(v);
    }
    if (!base.length) continue;
    const point = (v: Sample, k: number): [number, number] => [at(v.u) - s * v.ys[k], v.ys[k]];
    for (let k = 0; k < n; k++) {
      const pts: [number, number][] = [];
      const end = (e: Critical | undefined, side: 'left' | 'right'): [number, number] | null =>
        e && Number.isFinite(e.Y) && k >= e.below && k < e.below + e[side] ? [e.X - s * e.Y, e.Y] : null;
      const start = ends[0] ? end(crit[i - 1], 'right') : null;
      const finish = ends[1] ? end(crit[i], 'left') : null;
      const refine = (p: Sample, r: Sample, depth: number) => {
        const [A, B] = [point(p, k), point(r, k)];
        const len = Math.hypot(A[0] - B[0], A[1] - B[1]);
        if (depth > 0 && len > 5 * pixel && (inside(A) || inside(B) || depth > 6)) {
          const m = sample((p.u + r.u) / 2);
          if (m) {
            refine(p, m, depth - 1);
            refine(m, r, depth - 1);
            return;
          }
        }
        pts.push(B);
      };
      if (start) {
        pts.push(start);
        // come out of the point along the strand, not straight to the first sample
        for (const u of [1e-6, 1e-5]) {
          const v = sample(u);
          if (v) pts.push(point(v, k));
        }
      }
      pts.push(point(base[0], k));
      for (let j = 1; j < base.length; j++) refine(base[j - 1], base[j], 9);
      if (finish) {
        for (const u of [1 - 1e-5, 1 - 1e-6]) {
          const v = sample(u);
          if (v) pts.push(point(v, k));
        }
        pts.push(finish);
      }
      let run: [number, number][] = [];
      let last: [number, number] | null = null;
      for (const p of pts) {
        if (inside(p)) {
          if (!run.length && last) run.push(last);
          run.push(p);
        } else if (run.length) {
          run.push(p);
          out.push({ points: run });
          run = [];
        }
        last = p;
      }
      if (run.length) out.push({ points: run });
    }
  }
  return out;
}
