/** Blowing up a point of a plane curve, exactly, again and again until the curve is smooth. */
import { degree, make, substitute, terms, variable, mul, type Poly } from './poly';
import { B0, bgcd, q, qadd, Q0, qnum, qzero, type Q } from './rational';
import { recentre } from './intersect';
import { realRoots, squarefreeParts, trim, type UPoly } from './univariate';

/** The lowest degree of a term: how many times the curve passes through the origin. */
export const multiplicity = (f: Poly) => terms(f).reduce((m, t) => Math.min(m, t.e[0] + t.e[1]), Infinity);
export const lowest = (f: Poly) => make(2, terms(f).filter((t) => t.e[0] + t.e[1] === multiplicity(f)));

/** The curve after blowing up the origin, seen in one of the two charts, with the new line taken out. */
export function transform(f: Poly, chart: 'x' | 'y'): Poly {
  const [X, Y] = [variable(2, 0), variable(2, 1)];
  const m = multiplicity(f);
  // chart x: (x, y) = (x, x·y′), where the new line is x = 0. Chart y: (x, y) = (x′·y, y).
  const g = chart === 'x' ? substitute(f, [X, mul(X, Y)]) : substitute(f, [mul(X, Y), Y]);
  const i = chart === 'x' ? 0 : 1;
  return make(2, terms(g).map((t) => ({ e: t.e.map((v, k) => (k === i ? v - m : v)), c: t.c })));
}

export interface Direction {
  /** The slope y/x, or null for the vertical direction. */
  slope: Q | null;
  value: number;
  /** How many of the lowest-degree factors point this way. */
  times: number;
  exact: boolean;
}
/** The tangent directions at the origin. Real ones are listed; complex ones are only counted. */
export function directions(f: Poly): { real: Direction[]; complex: { count: number; times: number }[] } {
  const low = terms(lowest(f));
  const m = multiplicity(f);
  const den = low.reduce((d, t) => (d * t.c.d) / bgcd(d, t.c.d), BigInt(1));
  const u: UPoly = Array.from({ length: m + 1 }, () => B0);
  for (const t of low) u[t.e[1]] = (t.c.n * den) / t.c.d;
  const p = trim(u);
  const real: Direction[] = [];
  const complex: { count: number; times: number }[] = [];
  for (const { factor, multiplicity: k } of squarefreeParts(p)) {
    const d = factor.length - 1;
    const roots = realRoots(factor);
    for (const r of roots) {
      const s = d === 1 ? q(-factor[0], factor[1]) : fraction(factor, r.value);
      real.push({ slope: s, value: r.value, times: k, exact: !!s });
    }
    if (d > roots.length) complex.push({ count: d - roots.length, times: k });
  }
  const up = m - (p.length - 1);
  if (up > 0) real.push({ slope: null, value: Infinity, times: up, exact: true });
  return { real: real.sort((a, b) => a.value - b.value), complex };
}
/** The root near x as a fraction, when it is one. */
function fraction(p: UPoly, x: number): Q | null {
  for (let d = 1; d <= 60; d++) {
    const r = q(Math.round(x * d), d);
    let [v, k] = [Q0, q(1)];
    for (const c of p) {
      v = qadd(v, q(c * k.n, k.d));
      k = q(k.n * r.n, k.d * r.d);
    }
    if (qzero(v) && Math.abs(qnum(r) - x) < 1e-6) return r;
  }
  return null;
}

export interface Stage {
  /** The curve near this point, which has been moved to the origin. */
  curve: Poly;
  multiplicity: number;
  /** How this point was reached. */
  chart: 'x' | 'y' | null;
  slope: Q | null;
  children: Stage[];
  /** Tangent directions along which the next curve is already smooth, real and complex. */
  smooth: { real: number; complex: number };
  /** Directions that could not be followed exactly. */
  lost: number;
}
/** Follows a point of the curve through blow-up after blow-up until every branch is smooth. */
export function resolve(f: Poly, depth = 0, from: Pick<Stage, 'chart' | 'slope'> = { chart: null, slope: null }): Stage {
  const m = multiplicity(f);
  const stage: Stage = { curve: f, multiplicity: m, ...from, children: [], smooth: { real: 0, complex: 0 }, lost: 0 };
  if (m <= 1 || !Number.isFinite(m)) return stage;
  if (depth > 14) return { ...stage, lost: 1 };
  const { real, complex } = directions(f);
  for (const d of real) {
    // met once by the new line: smooth there already
    if (d.times === 1) stage.smooth.real++;
    else if (!d.exact) stage.lost++;
    else {
      const chart = d.slope ? 'x' : 'y';
      const g = transform(f, chart);
      stage.children.push(resolve(d.slope ? recentre(g, Q0, d.slope) : g, depth + 1, { chart, slope: d.slope }));
    }
  }
  for (const c of complex) {
    if (c.times === 1) stage.smooth.complex += c.count;
    else stage.lost += c.count;
  }
  return stage;
}
export interface Summary {
  multiplicities: number[];
  /** Local branches, complex ones included. */
  branches: number;
  /** What the point costs in the genus budget: the sum of m(m − 1)/2. */
  delta: number;
  exact: boolean;
  blowups: number;
}
export function summary(s: Stage): Summary {
  const inner = s.children.map(summary);
  const own = s.multiplicity > 1;
  return {
    multiplicities: [s.multiplicity, ...inner.flatMap((v) => v.multiplicities)],
    branches: own ? s.smooth.real + s.smooth.complex + inner.reduce((n, v) => n + v.branches, 0) : 1,
    delta: (s.multiplicity * (s.multiplicity - 1)) / 2 + inner.reduce((n, v) => n + v.delta, 0),
    exact: s.lost === 0 && inner.every((v) => v.exact),
    blowups: +own + inner.reduce((n, v) => n + v.blowups, 0),
  };
}
export const passesOrigin = (f: Poly) => degree(f) > 0 && multiplicity(f) >= 1;
