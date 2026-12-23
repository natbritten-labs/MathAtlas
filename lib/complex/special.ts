/** The gamma and digamma functions for complex arguments. */
import { type Complex, add, cx, div, exp, log, mul, scale, sub } from './arithmetic';

/** Lanczos coefficients for g = 7, n = 9 (Godfrey's table, about 15 digits). The shader uses the same ones. */
export const LANCZOS_G = 7;
export const LANCZOS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
  12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
];

/** ln Γ(z) for Re z ≥ 1/2, up to a multiple of 2πi. */
function logGammaRight(z: Complex): Complex {
  const w = sub(z, cx(1));
  let sum = cx(LANCZOS[0]);
  for (let k = 1; k < LANCZOS.length; k++) sum = add(sum, div(cx(LANCZOS[k]), cx(w.re + k, w.im)));
  const t = cx(w.re + LANCZOS_G + 0.5, w.im);
  const main = sub(mul(cx(w.re + 0.5, w.im), log(t)), t);
  return add(cx(0.5 * Math.log(2 * Math.PI)), add(main, log(sum)));
}

/** sin(πz), reducing the real part first so that it is exactly zero at the integers. */
function sinPi(z: Complex): Complex {
  const n = Math.round(z.re);
  const x = Math.PI * (z.re - n);
  const y = Math.PI * z.im;
  const s = n % 2 === 0 ? 1 : -1;
  return cx(s * Math.sin(x) * Math.cosh(y), s * Math.cos(x) * Math.sinh(y));
}

export function gamma(z: Complex): Complex {
  if (z.re >= 0.5) return exp(logGammaRight(z));
  // Γ(z)Γ(1 − z) = π / sin πz
  const s = sinPi(z);
  if (s.re === 0 && s.im === 0) return cx(Infinity, 0);
  if (Math.abs(z.im) > 200) {
    // sin πz overflows long before Γ underflows: work with logarithms, sin πz ≈ (i/2)·e^{∓iπz}
    const up = z.im > 0;
    const logSin = up ? cx(Math.PI * z.im - Math.LN2, -Math.PI * z.re + Math.PI / 2) : cx(-Math.PI * z.im - Math.LN2, Math.PI * z.re - Math.PI / 2);
    return exp(sub(sub(cx(Math.log(Math.PI)), logSin), logGammaRight(sub(cx(1), z))));
  }
  return div(cx(Math.PI), mul(s, exp(logGammaRight(sub(cx(1), z)))));
}

/** The digamma function ψ = Γ′/Γ: recurrence up to Re z ≥ 8, then the asymptotic series. */
export function digamma(z: Complex): Complex {
  if (z.re < 0.5) {
    // ψ(1 − z) − ψ(z) = π cot πz
    const s = sinPi(z);
    const c = sinPi(cx(z.re + 0.5, z.im));
    return sub(digamma(sub(cx(1), z)), scale(div(c, s), Math.PI));
  }
  let shift = cx(0);
  let w = z;
  while (w.re < 8) {
    shift = add(shift, div(cx(1), w));
    w = cx(w.re + 1, w.im);
  }
  const u = div(cx(1), mul(w, w));
  let series = cx(1 / 132);
  for (const c of [-1 / 240, 1 / 252, -1 / 120, 1 / 12]) series = add(cx(c), mul(u, series));
  return sub(sub(sub(log(w), div(cx(0.5), w)), mul(u, series)), shift);
}
