/** Operations on ideals in two letters, and the real picture of what an ideal cuts out. */
import { bgcdY, content, fromBPoly, primitivePart, toBPoly } from './bivariate';
import { CurveError, traceTopology, type CurveTopology } from './curve';
import { groebner, isOne, normalForm } from './groebner';
import { meet } from './intersect';
import { add, compile, constant, degree, isZero, make, mul, primitive, scale, sub, terms, variable, type Poly } from './poly';
import { q } from './rational';
import { ugcd } from './univariate';

const widen = (p: Poly) => make(p.n + 1, terms(p).map((t) => ({ e: [0, ...t.e], c: t.c })));
const CAPS = { pairs: 250, terms: 200, digits: 120 };

export const sumOf = (I: readonly Poly[], J: readonly Poly[]) => tidy([...I, ...J]);
export const productOf = (I: readonly Poly[], J: readonly Poly[]) => tidy(I.flatMap((f) => J.map((g) => mul(f, g))));
export const tidy = (I: readonly Poly[]) => {
  const some = I.filter((p) => !isZero(p));
  return some.length ? groebner(some, 'grevlex', CAPS).basis : [];
};
/** I ∩ J: the part of t·I + (1 − t)·J without t. */
export function intersection(I: readonly Poly[], J: readonly Poly[]): Poly[] {
  if (!I.length || !J.length) return [];
  const n = I[0].n;
  const t = variable(n + 1, 0);
  const rest = sub(constant(n + 1, 1), t);
  const { basis } = groebner([...I.map((f) => mul(t, widen(f))), ...J.map((g) => mul(rest, widen(g)))], 1, CAPS);
  return tidy(basis.filter((b) => terms(b).every((v) => v.e[0] === 0)).map((b) => make(n, terms(b).map((v) => ({ e: v.e.slice(1), c: v.c })))));
}
/** I : J, everything that J multiplies into I. */
export function quotient(I: readonly Poly[], J: readonly Poly[]): Poly[] {
  const parts = J.map((g) => tidy(intersection(I, [g]).map((h) => divide(h, g))));
  return parts.length ? parts.reduce((a, b) => intersection(a, b)) : [];
}
/** h ÷ g when g divides h exactly. */
function divide(h: Poly, g: Poly): Poly {
  const n = h.n;
  const lead = (p: Poly) => terms(p).reduce((m, t) => (cmp(t.e, m.e) > 0 ? t : m));
  const cmp = (a: readonly number[], b: readonly number[]) => {
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
    return 0;
  };
  let [r, out] = [h, make(n, [])];
  const G = lead(g);
  while (!isZero(r)) {
    const t = lead(r);
    if (t.e.some((v, i) => v < G.e[i])) throw new Error('not divisible');
    const m = make(n, [{ e: t.e.map((v, i) => v - G.e[i]), c: q(t.c.n * G.c.d, t.c.d * G.c.n) }]);
    out = add(out, m);
    r = sub(r, mul(m, g));
  }
  return out;
}
export function gcd(f: Poly, g: Poly): Poly {
  if (isZero(f)) return g;
  if (isZero(g)) return f;
  const [a, b] = [toBPoly(f), toBPoly(g)];
  const c = ugcd(content(a), content(b));
  const [pa, pb] = [primitivePart(a), primitivePart(b)];
  const h = pa.length > 1 && pb.length > 1 ? bgcdY(pa, pb) : null;
  const vertical = fromBPoly([c]);
  return primitive(h && h.length > 1 ? mul(vertical, fromBPoly(primitivePart(h))) : vertical);
}

export interface Picture {
  /** No equations at all, or only 0 = 0. */
  everything: boolean;
  curve: CurveTopology | null;
  points: [number, number][];
}
/** What an ideal cuts out of the real plane: the curve of the common factor, and the points left over. */
export function picture(I: readonly Poly[]): Picture {
  const some = I.filter((p) => !isZero(p));
  if (!some.length) return { everything: true, curve: null, points: [] };
  if (isOne(some)) return { everything: false, curve: null, points: [] };
  const g = some.reduce(gcd);
  let curve: CurveTopology | null = null;
  if (degree(g) > 0) {
    try {
      curve = traceTopology(g);
    } catch (e) {
      if (!(e instanceof CurveError)) throw e;
    }
  }
  const rest = some.map((p) => divide(p, g));
  if (rest.some((p) => degree(p) === 0)) return { everything: false, curve, points: [] };
  // two general combinations have no common curve, and their meetings contain all the points we want
  const mix = (w: number[]) => rest.reduce((s, p, i) => add(s, scale(p, q(w[i % w.length] + 7 * Math.floor(i / w.length)))), make(2, []));
  const m = meet(mix([3, 5, -2, 11]), mix([2, -7, 13, 4]));
  if (m.shared) return { everything: false, curve, points: [] };
  // a point on the curve is already in the picture
  const F = [...rest, ...(degree(g) > 0 ? [g] : [])].map((p) => ({ f: compile(p), size: Math.max(...terms(p).map((t) => Math.abs(Number(t.c.n) / Number(t.c.d)))) }));
  const points: [number, number][] = [];
  for (const v of m.meetings) if (v.kind === 'real') {
    const [x, y] = [v.x!.re, v.y!.re];
    const near = F.map(({ f, size }) => Math.abs(f(x, y)) < 1e-5 * size * (1 + Math.abs(x) + Math.abs(y)) ** 4);
    if (near.slice(0, rest.length).every(Boolean) && !near[rest.length]) points.push([x, y]);
  }
  return { everything: false, curve, points };
}

export interface Membership {
  /** h is zero at every complex point that satisfies the equations. */
  vanishes: boolean;
  /** For each power 1, 2, …: whether h to that power is in the ideal. Stops at the first that is. */
  powers: boolean[];
}
export function membership(I: readonly Poly[], h: Poly, most = 25): Membership | null {
  const n = h.n;
  const t = variable(n + 1, 0);
  const test = groebner([...I.map(widen), sub(constant(n + 1, 1), mul(t, widen(h)))], 'grevlex', CAPS);
  const own = groebner(I, 'grevlex', CAPS);
  if (!test.complete || !own.complete) return null;
  const vanishes = isOne(test.basis);
  const powers: boolean[] = [];
  let p = normalForm(h, own.basis, 'grevlex');
  for (let k = 1; k <= (vanishes ? most : 4); k++) {
    powers.push(isZero(p));
    if (isZero(p)) break;
    p = normalForm(mul(p, h), own.basis, 'grevlex');
  }
  return { vanishes, powers };
}
