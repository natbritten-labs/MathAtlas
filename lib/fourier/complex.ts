/**
 * Complex exponentials: arithmetic on {re, im}, Euler's formula built from the power series of
 * the exponential, a real sine split into two counter-rotating phasors, and the "winding" of a
 * signal round the origin whose centre of mass is its Fourier coefficient.
 */
import type { Complex } from './types';

export const C = (re: number, im = 0): Complex => ({ re, im });
export const cadd = (a: Complex, b: Complex): Complex => ({ re: a.re + b.re, im: a.im + b.im });
export const cmul = (a: Complex, b: Complex): Complex => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });
export const cscale = (a: Complex, s: number): Complex => ({ re: a.re * s, im: a.im * s });
export const cabs = (a: Complex): number => Math.hypot(a.re, a.im);
export const carg = (a: Complex): number => Math.atan2(a.im, a.re);
/** e^(iθ) = cos θ + i sin θ. */
export const cis = (theta: number): Complex => ({ re: Math.cos(theta), im: Math.sin(theta) });

/**
 * The terms of the exponential series for e^(iθ): term k is (iθ)ᵏ/k!. Each term is the last one
 * turned a quarter-turn and scaled by θ/k, so drawn head to tail they spiral in to cos θ + i sin θ.
 * Returns the terms and the running partial sums, terms 0 … count − 1.
 */
export function eulerSeries(theta: number, count: number): { terms: Complex[]; sums: Complex[] } {
  const n = Math.max(0, Math.min(200, Math.floor(count)));
  const terms: Complex[] = [];
  const sums: Complex[] = [];
  let term: Complex = C(1, 0);
  let sum: Complex = C(0, 0);
  for (let k = 0; k < n; k++) {
    if (k > 0) term = cscale(cmul(term, C(0, theta)), 1 / k);
    sum = cadd(sum, term);
    terms.push(term);
    sums.push(sum);
  }
  return { terms, sums };
}

/**
 * A bound on the error after `count` terms (powers 0 … count − 1): the tail Σ_{k ≥ count} |θ|ᵏ/k!
 * is at most |θ|^count/count! · 1/(1 − |θ|/(count + 1)) once count + 1 > |θ|. Before that the tail
 * is still growing and the bound is e^|θ|.
 */
export function eulerTailBound(theta: number, count: number): number {
  const x = Math.abs(theta);
  const n = Math.max(0, Math.floor(count));
  if (n + 1 <= x) return Math.exp(x);
  let lead = 1;
  for (let k = 1; k <= n; k++) lead *= x / k;
  return lead / (1 - x / (n + 1));
}

/**
 * A sin(ωt + φ) as the sum of two arrows of length A/2 turning in opposite directions:
 * A sin(u) = (A/2)e^(i(u − π/2)) + (A/2)e^(−i(u − π/2)). Their imaginary parts cancel and
 * their real parts add to the sine.
 */
export function sinePhasors(amp: number, omega: number, phase: number, t: number): { forward: Complex; backward: Complex } {
  const u = omega * t + phase - Math.PI / 2;
  return { forward: cscale(cis(u), amp / 2), backward: cscale(cis(-u), amp / 2) };
}

/** One component of a test signal: amplitude, frequency in cycles per unit time, phase. */
export interface Component {
  amp: number;
  freq: number;
  phase: number;
}

/** Σ A cos(2πft + φ) at time t. */
export function signalAt(parts: readonly Component[], t: number): number {
  let s = 0;
  for (const p of parts) s += p.amp * Math.cos(2 * Math.PI * p.freq * t + p.phase);
  return s;
}

/**
 * Wind the signal round the origin at `freq` turns per unit time: the point at time t is
 * g(t)·e^(−2πi·freq·t). Returns `samples` points over [0, duration).
 */
export function windSignal(parts: readonly Component[], freq: number, duration: number, samples: number): Complex[] {
  const n = Math.max(1, Math.min(20000, Math.floor(samples)));
  const out: Complex[] = [];
  for (let j = 0; j < n; j++) {
    const t = (duration * j) / n;
    out.push(cscale(cis(-2 * Math.PI * freq * t), signalAt(parts, t)));
  }
  return out;
}

/** The average of the wound points, (1/T)∫₀ᵀ g(t)e^(−2πi·freq·t) dt, by the rectangle rule. */
export function windingCentre(parts: readonly Component[], freq: number, duration: number, samples: number): Complex {
  const pts = windSignal(parts, freq, duration, samples);
  let re = 0;
  let im = 0;
  for (const p of pts) {
    re += p.re;
    im += p.im;
  }
  return C(re / pts.length, im / pts.length);
}

/**
 * The same average in closed form. For one component A cos(2πf₀t + φ) it is
 * (A/2)[e^(iφ)·E(f₀ − ν) + e^(−iφ)·E(−f₀ − ν)], where E(d) = (1/T)∫₀ᵀ e^(2πidt) dt
 * = (e^(2πidT) − 1)/(2πidT), and 1 at d = 0. As T grows it is A/2·e^(iφ) at ν = f₀ and
 * tends to zero elsewhere.
 */
export function windingCentreExact(parts: readonly Component[], freq: number, duration: number): Complex {
  const E = (d: number): Complex => {
    const x = 2 * Math.PI * d * duration;
    if (Math.abs(x) < 1e-9) return C(1, 0);
    // (e^(ix) − 1)/(ix) = (sin x)/x + i(1 − cos x)/x
    return C(Math.sin(x) / x, (1 - Math.cos(x)) / x);
  };
  let total = C(0, 0);
  for (const p of parts) {
    total = cadd(total, cscale(cmul(cis(p.phase), E(p.freq - freq)), p.amp / 2));
    total = cadd(total, cscale(cmul(cis(-p.phase), E(-p.freq - freq)), p.amp / 2));
  }
  return total;
}
