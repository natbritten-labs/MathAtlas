/** The pieces of the contours used for real integrals, each integrated on its own. */
import { add, cx, exp, mul, polar, scale, type Complex } from './arithmetic';
import { integrateReal, type Integral } from './contour';
import type { At } from './find';

/** ∫ f(x) dx from −R to R, cut at powers of four so that a narrow peak near 0 is not missed. */
export function lineIntegral(f: At, R: number): Integral {
  const cuts = [0];
  for (let c = Math.min(1, R); c < R; c *= 4) cuts.push(c);
  cuts.push(R);
  let value = cx(0);
  let error = 0;
  let ok = true;
  let evaluations = 0;
  for (let k = 1; k < cuts.length; k++) {
    for (const s of [1, -1]) {
      if (cuts[k] === cuts[k - 1]) continue;
      const part = integrateReal((t) => f(s * t, 0), cuts[k - 1], cuts[k], 1e-10);
      value = add(value, part.value);
      error += part.error;
      ok = ok && part.ok;
      evaluations += part.evaluations;
    }
  }
  return { value, error, ok, evaluations };
}

/** ∫ f(z) dz from R to −R along the upper (sign 1) or lower (−1) half circle. For the lower one the line has to be closed clockwise. */
export function arcIntegral(f: At, R: number, sign: number): Integral {
  return integrateReal((t) => {
    const z = polar(R, sign * t);
    return mul(f(z.re, z.im), cx(-sign * z.im, sign * z.re));
  }, 0, Math.PI, 1e-10);
}

/** Pieces of the keyhole contour for z^(a−1)/(1 + z), with the angle of z taken from 0 to 2π. */
export interface Keyhole {
  above: Complex;
  below: Complex;
  outer: Complex;
  inner: Complex;
}

/** z^(a−1)/(1 + z) at the point re^(iθ), θ from 0 to 2π, both ends allowed. */
const branch = (a: number, r: number, theta: number): Complex => {
  const power = exp(scale(cx(Math.log(r), theta), a - 1));
  const z = polar(r, theta);
  const d = cx(1 + z.re, z.im);
  const m = d.re * d.re + d.im * d.im;
  return cx((power.re * d.re + power.im * d.im) / m, (power.im * d.re - power.re * d.im) / m);
};

export function keyhole(a: number, small: number, large: number): Keyhole {
  const [u0, u1] = [Math.log(small), Math.log(large)];
  const edge = (theta: number) => integrateReal((u) => {
    const r = Math.exp(u);
    // on the lower edge z is real again, but the power has gone round once
    return scale(branch(a, r, theta), r);
  }, u0, u1, 1e-11).value;
  const round = (r: number) => integrateReal((t) => mul(branch(a, r, t), mul(cx(0, 1), polar(r, t))), 0, 2 * Math.PI, 1e-11).value;
  return { above: edge(0), below: scale(edge(2 * Math.PI), -1), outer: round(large), inner: scale(round(small), -1) };
}

/** ∫₀^∞ x^(a−1)/(1 + x) dx for 0 < a < 1, with x = e^u. */
export function betaIntegral(a: number): number {
  const reach = 40 / Math.min(a, 1 - a);
  const g = (u: number) => cx(Math.exp(a * u - (u > 0 ? u + Math.log1p(Math.exp(-u)) : Math.log1p(Math.exp(u)))));
  return integrateReal(g, -reach, 0, 1e-11).value.re + integrateReal(g, 0, reach, 1e-11).value.re;
}

/** ∫₀^{2π} cos(nθ)/(a + b cos θ) dθ by adding equally spaced samples, which converges geometrically for a periodic integrand. */
export function trigIntegral(n: number, a: number, b: number, samples = 4096): number {
  let s = 0;
  for (let k = 0; k < samples; k++) {
    const t = (2 * Math.PI * k) / samples;
    s += Math.cos(n * t) / (a + b * Math.cos(t));
  }
  return (2 * Math.PI * s) / samples;
}

/** The pole inside the unit circle of 1/(a + b(z + 1/z)/2), for a > |b| > 0. */
export const innerPole = (a: number, b: number) => (b === 0 ? 0 : (-a + Math.sqrt(a * a - b * b)) / b);
