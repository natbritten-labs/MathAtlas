/**
 * Reading the shape of a graph from its derivatives: where f′ and f″ vanish,
 * which critical points are maxima or minima (by the first- and
 * second-derivative tests), where the concavity flips, and where f′ fails to
 * exist at all (corners, cusps and vertical tangents).
 */

import { dependsOn, type Expr } from './expr';
import { compile1 } from './expr';
import { findRoots, type Fn1 } from './numeric';
import { derivativeLimits } from './limits';

export interface Zero {
  x: number;
  /** true when g changes sign there; false for a touching zero like x² at 0 */
  crossing: boolean;
}

/**
 * Zeros of g on [a, b]: every sign change (refined by bisection) plus
 * touching zeros, found as local minima of |g| that are zero to rounding.
 */
export function zerosOf(g: Fn1, a: number, b: number, n = 600): Zero[] {
  const h = (b - a) / n;
  // findRoots also reports exact zeros of the samples, which may only touch
  const out: Zero[] = findRoots(g, a, b, n).map((x) => ({ x, crossing: Math.sign(g(x - h / 2)) * Math.sign(g(x + h / 2)) < 0 }));
  const vals: number[] = [];
  let scale = 0;
  for (let i = 0; i <= n; i++) {
    const v = g(a + i * h);
    vals.push(v);
    if (Number.isFinite(v)) scale = Math.max(scale, Math.abs(v));
  }
  for (let i = 1; i < n; i++) {
    const [p, q, r] = [vals[i - 1], vals[i], vals[i + 1]];
    if (![p, q, r].every(Number.isFinite)) continue;
    if (Math.sign(p) !== Math.sign(q) || Math.sign(q) !== Math.sign(r)) continue;
    if (Math.abs(q) > Math.abs(p) || Math.abs(q) > Math.abs(r)) continue;
    // golden-section search for the minimum of |g| on [x − h, x + h]
    let lo = a + (i - 1) * h;
    let hi = a + (i + 1) * h;
    const phi = (Math.sqrt(5) - 1) / 2;
    for (let k = 0; k < 80; k++) {
      const m1 = hi - phi * (hi - lo);
      const m2 = lo + phi * (hi - lo);
      if (Math.abs(g(m1)) < Math.abs(g(m2))) hi = m2;
      else lo = m1;
    }
    const x = (lo + hi) / 2;
    if (Math.abs(g(x)) < 1e-9 * (1 + scale) && !out.some((z) => Math.abs(z.x - x) < 2 * h)) out.push({ x, crossing: false });
  }
  return out.sort((p, q) => p.x - q.x);
}

type CriticalKind = 'max' | 'min' | 'neither';

export interface CriticalPoint {
  x: number;
  y: number;
  /** verdict of the first-derivative test (sign of f′ either side) */
  kind: CriticalKind;
  /** verdict of the second-derivative test, or null when f″ = 0 leaves it open */
  secondTest: 'max' | 'min' | null;
  ddf: number;
}

/** Critical points of f (zeros of f′) on [a, b], classified by both tests. */
export function classifyCriticalPoints(f: Fn1, df: Fn1, ddf: Fn1, a: number, b: number): CriticalPoint[] {
  const eps = (b - a) * 1e-4;
  return zerosOf(df, a, b)
    .filter((z) => Number.isFinite(f(z.x)))
    .map(({ x }) => {
      const left = df(x - eps);
      const right = df(x + eps);
      const kind: CriticalKind = left > 0 && right < 0 ? 'max' : left < 0 && right > 0 ? 'min' : 'neither';
      const c = ddf(x);
      const scale = 1 + Math.abs(df(x - 100 * eps)) + Math.abs(df(x + 100 * eps));
      const secondTest = Math.abs(c) < 1e-7 * scale || !Number.isFinite(c) ? null : c < 0 ? 'max' : 'min';
      return { x, y: f(x), kind, secondTest, ddf: c };
    });
}

/** Inflection points: where f″ changes sign and f is defined. */
export function inflectionPoints(f: Fn1, ddf: Fn1, a: number, b: number): number[] {
  return findRoots(ddf, a, b, 600).filter((x) => Number.isFinite(f(x)) && Number.isFinite(f(x - 1e-6)) && Number.isFinite(f(x + 1e-6)));
}

type KinkKind = 'corner' | 'cusp' | 'vertical tangent';

export interface Kink {
  x: number;
  y: number;
  kind: KinkKind;
  /** one-sided slopes where finite */
  left: number | null;
  right: number | null;
}

/** Inside expressions where a formula can lose its derivative: |u|, sign u, √u, ∛u, u^p with p not a whole number. */
function suspects(e: Expr, out: Expr[] = []): Expr[] {
  switch (e.k) {
    case 'num':
    case 'const':
    case 'var':
      return out;
    case 'neg':
      return suspects(e.a, out);
    case 'fn':
      if (e.f === 'abs' || e.f === 'sign' || e.f === 'sqrt' || e.f === 'cbrt') out.push(e.a);
      return suspects(e.a, out);
    case 'pow':
      if (e.b.k === 'num' && !Number.isInteger(e.b.v)) out.push(e.a);
      else if (e.b.k === 'div' || e.b.k === 'neg') out.push(e.a);
      return suspects(e.b, suspects(e.a, out));
    default:
      return suspects(e.b, suspects(e.a, out));
  }
}

/**
 * Points of [a, b] where f is defined but has no derivative. Candidates come
 * from the formula (zeros of the inside of |·|, √·, fractional powers) and
 * are confirmed by comparing the one-sided difference quotients.
 */
export function nonDifferentiablePoints(e: Expr, a: number, b: number, v = 'x'): Kink[] {
  const f = compile1(e, v);
  const candidates: number[] = [];
  for (const u of suspects(e)) {
    if (!dependsOn(u, v)) continue;
    for (const z of zerosOf(compile1(u, v), a, b, 400)) candidates.push(z.x);
  }
  candidates.sort((p, q) => p - q);
  const kinks: Kink[] = [];
  for (const raw of candidates) {
    // snap to a round number when the root is one to rounding (|x| at 0, not at 1e-17)
    const x = Math.abs(raw - Math.round(raw * 1e6) / 1e6) < 1e-9 ? Math.round(raw * 1e6) / 1e6 : raw;
    if (kinks.some((k) => Math.abs(k.x - x) < 1e-6)) continue;
    const y = f(x);
    if (!Number.isFinite(y)) continue;
    const { left, right, value } = derivativeLimits(f, x);
    if (value !== null) continue;
    // a one-sided point (√x at 0): only one side exists, that is a domain edge, not a kink
    if (left.kind === 'undefined' || right.kind === 'undefined') {
      const side = left.kind === 'undefined' ? right : left;
      if (side.kind === 'infinite') kinks.push({ x, y, kind: 'vertical tangent', left: null, right: null });
      continue;
    }
    const l = left.kind === 'finite' ? left.value : null;
    const r = right.kind === 'finite' ? right.value : null;
    let kind: KinkKind = 'corner';
    if (left.kind === 'infinite' && right.kind === 'infinite') kind = left.sign === right.sign ? 'vertical tangent' : 'cusp';
    else if (left.kind === 'infinite' || right.kind === 'infinite') kind = 'cusp';
    kinks.push({ x, y, kind, left: l, right: r });
  }
  return kinks;
}

/** A plain-language reading of the signs of f′ and f″ at a point. */
export function shapeStory(d1: number, d2: number, tol = 1e-6): string {
  const s1 = Math.abs(d1) < tol ? 0 : Math.sign(d1);
  const s2 = Math.abs(d2) < tol ? 0 : Math.sign(d2);
  if (!Number.isFinite(d1) || !Number.isFinite(d2)) return 'f is not differentiable here';
  if (s1 === 0 && s2 < 0) return 'flat for an instant at the top of a hill';
  if (s1 === 0 && s2 > 0) return 'flat for an instant at the bottom of a valley';
  if (s1 === 0) return 'flat for an instant, with no bend to decide which way it goes';
  if (s1 > 0 && s2 > 0) return 'rising and bending upward: growth is speeding up';
  if (s1 > 0 && s2 < 0) return 'rising and bending downward: growth is slowing';
  if (s1 > 0) return 'rising, and changing its bend right here';
  if (s2 > 0) return 'falling and bending upward: the decline is easing';
  if (s2 < 0) return 'falling and bending downward: the decline is speeding up';
  return 'falling, and changing its bend right here';
}
