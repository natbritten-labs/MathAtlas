/** Four points on a line, the number j they give, and the shape τ of the torus y² = x(x − 1)(x − λ). */
import { abs, add, cx, div, I, mul, ONE, scale, sub, type Complex } from '@/lib/complex/arithmetic';

/** The six values of the cross-ratio when the four points are listed in other orders. */
export function sixValues(l: Complex): Complex[] {
  const m = sub(ONE, l);
  return [l, m, div(ONE, l), div(ONE, m), div(l, sub(l, ONE)), div(sub(l, ONE), l)];
}
export function jOfLambda(l: Complex): Complex {
  const u = add(sub(mul(l, l), l), ONE);
  const v = mul(l, sub(l, ONE));
  return div(scale(mul(u, mul(u, u)), 256), mul(v, v));
}
export const crossRatio = (a: Complex, b: Complex, c: Complex, d: Complex) => div(mul(sub(a, c), sub(b, d)), mul(sub(b, c), sub(a, d)));

/** f = (2/π)K(λ) and its partner g = (2/π)K(1 − λ), each with its derivative. */
export interface Periods {
  f: Complex;
  df: Complex;
  g: Complex;
  dg: Complex;
}
export const HOME = cx(0.5);
/** The hypergeometric series F(½, ½; 1; x) and its derivative at x = ½. */
const START = (() => {
  let [c, v, d] = [1, 0, 0];
  for (let n = 0; n < 80; n++) {
    v += c * 0.5 ** n;
    if (n) d += n * c * 0.5 ** (n - 1);
    c *= ((n + 0.5) / (n + 1)) ** 2;
  }
  return { v, d };
})();
export const homePeriods = (): Periods => ({ f: cx(START.v), df: cx(START.d), g: cx(START.v), dg: cx(-START.d) });

/** The equation both periods obey: λ(1 − λ)f″ + (1 − 2λ)f′ − f/4 = 0. */
const second = (l: Complex, f: Complex, df: Complex) => div(sub(scale(f, 0.25), mul(sub(ONE, scale(l, 2)), df)), mul(l, sub(ONE, l)));
/** Carries the periods along a straight step of λ, with small enough sub-steps. */
export function carry(p: Periods, from: Complex, to: Complex): Periods {
  let [l, s] = [from, p];
  const total = abs(sub(to, from));
  if (total === 0) return p;
  const way = scale(sub(to, from), 1 / total);
  let done = 0;
  for (let guard = 0; done < total && guard < 20000; guard++) {
    const room = Math.max(1e-6, Math.min(abs(l), abs(sub(l, ONE))));
    const h = Math.min(total - done, room * 0.04);
    const step = scale(way, h);
    const go = (f: Complex, df: Complex): [Complex, Complex] => {
      const at = (k: number) => add(l, scale(step, k));
      const k1 = [df, second(l, f, df)];
      const y2 = [add(f, scale(mul(step, k1[0]), 0.5)), add(df, scale(mul(step, k1[1]), 0.5))];
      const k2 = [y2[1], second(at(0.5), y2[0], y2[1])];
      const y3 = [add(f, scale(mul(step, k2[0]), 0.5)), add(df, scale(mul(step, k2[1]), 0.5))];
      const k3 = [y3[1], second(at(0.5), y3[0], y3[1])];
      const y4 = [add(f, mul(step, k3[0])), add(df, mul(step, k3[1]))];
      const k4 = [y4[1], second(at(1), y4[0], y4[1])];
      const sum = (i: number) => mul(scale(step, 1 / 6), add(add(k1[i], scale(k2[i], 2)), add(scale(k3[i], 2), k4[i])));
      return [add(f, sum(0)), add(df, sum(1))];
    };
    const [f, df] = go(s.f, s.df);
    const [g, dg] = go(s.g, s.dg);
    s = { f, df, g, dg };
    l = add(l, step);
    done += h;
  }
  return s;
}
/** The shape of the torus: a point of the upper half-plane. */
export const tauOf = (p: Periods) => mul(I, div(p.g, p.f));
/** How τ has changed after a closed trip from home: τ becomes (aτ + b)/(cτ + d). */
export function monodromyMatrix(p: Periods): { a: number; b: number; c: number; d: number; error: number } {
  const h = homePeriods();
  const w = sub(mul(h.f, h.dg), mul(h.df, h.g));
  // write the carried pair as combinations of the pair at home
  const parts = (v: Complex, dv: Complex) => [div(sub(mul(v, h.dg), mul(dv, h.g)), w), div(sub(mul(h.f, dv), mul(h.df, v)), w)];
  const [ff, fg] = parts(p.f, p.df);
  const [gf, gg] = parts(p.g, p.dg);
  // with ω₂ = i·g and ω₁ = f, the pair (ω₂, ω₁) changes by a matrix of whole numbers
  const m = [gg, mul(I, gf), div(fg, I), ff];
  const r = m.map((z) => Math.round(z.re) + 0);
  return { a: r[0], b: r[1], c: r[2], d: r[3], error: Math.max(...m.map((z, i) => abs(sub(z, cx(r[i]))))) };
}
