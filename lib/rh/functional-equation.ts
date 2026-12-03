/**
 * Where the symmetry of the zeta function comes from, computed.
 *
 *  - Jacobi's theta function θ(x) = Σ_{n∈Z} e^(−πn²x) and its transformation
 *    law θ(1/x) = √x θ(x);
 *  - Poisson summation Σ f(n) = Σ f̂(k), with f̂(ξ) = ∫ f(x) e^(−2πixξ) dx, for
 *    three families of functions with known transforms;
 *  - Riemann's integral for the completed zeta function,
 *      π^(−s/2) Γ(s/2) ζ(s) = 1/(s(s − 1)) + ∫₁^∞ ω(x) [x^(s/2 − 1) + x^((1−s)/2 − 1)] dx,
 *    with ω(x) = (θ(x) − 1)/2, evaluated by quadrature: a computation of ξ(s)
 *    that shares nothing with the one in `zeta.ts`;
 *  - ξ(s) as a product of four factors that can be switched on and off, with
 *    ζ computed without the functional equation, so that the symmetry of the
 *    product is a result and not an input;
 *  - Ξ(t) = ξ(½ + it), the symmetric partners of a point, and the size of χ(s).
 *
 * Everything is double precision arithmetic, not proof.
 */
import { Complex, cabs, cexp, cmul, complex } from './complex';
import { chi, logGamma, xi, zetaEulerMaclaurin } from './zeta';

// ---------------------------------------------------------------------------
// Jacobi's theta function
// ---------------------------------------------------------------------------

/** One term of the theta series: e^(−πn²x). */
export function thetaTerm(n: number, x: number): number {
  return Math.exp(-Math.PI * n * n * x);
}

/**
 * How many integers n (of either sign, and zero) have a term e^(−πn²x) larger
 * than `threshold`: the number of terms the series needs to that precision.
 */
export function thetaTermCount(x: number, threshold = 1e-16): number {
  return 2 * Math.floor(Math.sqrt(-Math.log(threshold) / (Math.PI * x))) + 1;
}

/** θ(x) = Σ_{n∈Z} e^(−πn²x) for x > 0, summed directly from the smallest terms up. */
export function jacobiTheta(x: number): number {
  const last = Math.ceil(Math.sqrt(40 / (Math.PI * x)));
  let tail = 0;
  for (let n = last; n >= 1; n--) tail += thetaTerm(n, x);
  return 1 + 2 * tail;
}

/** ω(x) = Σ_{n≥1} e^(−πn²x) = (θ(x) − 1)/2, without the cancellation that formula has for large x. */
export function omega(x: number): number {
  const last = Math.ceil(Math.sqrt(40 / (Math.PI * x)));
  let sum = 0;
  for (let n = last; n >= 1; n--) sum += thetaTerm(n, x);
  return sum;
}

// ---------------------------------------------------------------------------
// Poisson summation
// ---------------------------------------------------------------------------

export type PoissonFamily = 'gaussian' | 'exponential' | 'triangle';

/**
 * A function of unit height centred at `shift` with a scale `width`, and its
 * Fourier transform f̂(ξ) = amplitude(ξ) · e^(−2πi·shift·ξ):
 *   gaussian     e^(−π((x−c)/w)²)        →  w e^(−πw²ξ²)
 *   exponential  e^(−|x−c|/w)            →  2w / (1 + 4π²w²ξ²)
 *   triangle     max(0, 1 − |x−c|/w)     →  w (sin(πwξ)/(πwξ))²
 */
export interface PoissonFunction {
  family: PoissonFamily;
  width: number;
  shift: number;
  f: (x: number) => number;
  /** The real, even amplitude of the transform, before the phase from the shift. */
  amplitude: (xi: number) => number;
}

export function poissonFunction(family: PoissonFamily, width: number, shift: number): PoissonFunction {
  const w = width;
  const c = shift;
  if (family === 'gaussian') {
    return {
      family,
      width,
      shift,
      f: (x) => Math.exp(-Math.PI * ((x - c) / w) ** 2),
      amplitude: (k) => w * Math.exp(-Math.PI * w * w * k * k),
    };
  }
  if (family === 'exponential') {
    return {
      family,
      width,
      shift,
      f: (x) => Math.exp(-Math.abs(x - c) / w),
      amplitude: (k) => (2 * w) / (1 + 4 * Math.PI * Math.PI * w * w * k * k),
    };
  }
  return {
    family,
    width,
    shift,
    f: (x) => Math.max(0, 1 - Math.abs(x - c) / w),
    amplitude: (k) => {
      const u = Math.PI * w * k;
      const sinc = Math.abs(u) < 1e-8 ? 1 : Math.sin(u) / u;
      return w * sinc * sinc;
    },
  };
}

/** The real part of f̂(k): the amplitude times cos(2π·shift·k). The imaginary parts at k and −k cancel. */
export function poissonTransformTerm(fn: PoissonFunction, k: number): number {
  return fn.amplitude(k) * Math.cos(2 * Math.PI * fn.shift * k);
}

export interface PoissonSum {
  sum: number;
  /** How many terms were added. */
  terms: number;
}

/** Σ_{n∈Z} f(n), over every integer whose term is above rounding error. */
export function poissonSpaceSum(fn: PoissonFunction): PoissonSum {
  const reach =
    fn.family === 'gaussian'
      ? Math.ceil(fn.width * Math.sqrt(40 / Math.PI)) + 1
      : fn.family === 'exponential'
        ? Math.ceil(42 * fn.width) + 1
        : Math.ceil(fn.width) + 1;
  const centre = Math.round(fn.shift);
  // Add from the outside in, so the small terms are not lost under the large ones.
  let sum = 0;
  for (let d = reach; d >= 1; d--) sum += fn.f(centre + d) + fn.f(centre - d);
  sum += fn.f(centre);
  return { sum, terms: 2 * reach + 1 };
}

/** Σ_{|k| ≤ K} f̂(k): a plain partial sum of the transform side. */
export function poissonTransformPartial(fn: PoissonFunction, K: number): number {
  let sum = 0;
  for (let k = K; k >= 1; k--) sum += poissonTransformTerm(fn, k);
  return fn.amplitude(0) + 2 * sum;
}

const frac = (x: number) => x - Math.floor(x);
/** Σ_{k≥1} cos(2πkc)/k² = π² B₂({c}), with B₂(x) = x² − x + 1/6. */
const cosineSum2 = (c: number) => {
  const x = frac(c);
  return Math.PI ** 2 * (x * x - x + 1 / 6);
};
/** Σ_{k≥1} cos(2πkc)/k⁴ = −π⁴ B₄({c})/3, with B₄(x) = x⁴ − 2x³ + x² − 1/30. */
const cosineSum4 = (c: number) => {
  const x = frac(c);
  return (-(Math.PI ** 4) * (x ** 4 - 2 * x ** 3 + x * x - 1 / 30)) / 3;
};

/** How many terms the accelerated transform sum of the two-sided exponential adds directly. */
const EXPONENTIAL_DIRECT_TERMS = 2000;

/**
 * Σ_{k∈Z} f̂(k), to rounding error.
 *  - Gaussian: the terms fall off like e^(−πw²k²), so a direct sum is enough.
 *  - Two-sided exponential: the terms fall off only like 1/k². Their leading
 *    behaviour, 1/(2π²wk²) − 1/(8π⁴w³k⁴), is summed in closed form (Fourier
 *    series of Bernoulli polynomials), and what is left falls off like 1/k⁶
 *    and is summed directly.
 *  - Triangle: sin² = (1 − cos)/2 turns the whole sum into three such closed
 *    forms, so no terms are added at all (`terms` is 0).
 */
export function poissonTransformSum(fn: PoissonFunction): PoissonSum {
  const { width: w, shift: c } = fn;
  if (fn.family === 'gaussian') {
    const K = Math.ceil(Math.sqrt(40 / Math.PI) / w) + 1;
    return { sum: poissonTransformPartial(fn, K), terms: 2 * K + 1 };
  }
  if (fn.family === 'exponential') {
    const K = EXPONENTIAL_DIRECT_TERMS;
    const A = 1 / (2 * Math.PI ** 2 * w);
    const B = 1 / (8 * Math.PI ** 4 * w ** 3);
    let rest = 0;
    for (let k = K; k >= 1; k--) {
      const k2 = k * k;
      rest += (fn.amplitude(k) - A / k2 + B / (k2 * k2)) * Math.cos(2 * Math.PI * c * k);
    }
    return { sum: fn.amplitude(0) + 2 * rest + 2 * A * cosineSum2(c) - 2 * B * cosineSum4(c), terms: 2 * K + 1 };
  }
  const b2 = (x: number) => cosineSum2(x) / Math.PI ** 2;
  return { sum: w + (b2(c) - 0.5 * b2(c + w) - 0.5 * b2(c - w)) / w, terms: 0 };
}

// ---------------------------------------------------------------------------
// Riemann's integral for the completed zeta function
// ---------------------------------------------------------------------------

/** Nodes and weights of n-point Gauss–Legendre quadrature on [−1, 1], by Newton's method on Pₙ. */
function gaussLegendreRule(n: number): { nodes: number[]; weights: number[] } {
  const nodes: number[] = [];
  const weights: number[] = [];
  for (let i = 1; i <= n; i++) {
    let x = Math.cos((Math.PI * (i - 0.25)) / (n + 0.5));
    let derivative = 1;
    for (let iteration = 0; iteration < 50; iteration++) {
      let p0 = 1;
      let p1 = x;
      for (let k = 2; k <= n; k++) {
        const p2 = ((2 * k - 1) * x * p1 - (k - 1) * p0) / k;
        p0 = p1;
        p1 = p2;
      }
      derivative = (n * (x * p1 - p0)) / (x * x - 1);
      const step = p1 / derivative;
      x -= step;
      if (Math.abs(step) < 1e-16) break;
    }
    nodes.push(x);
    weights.push(2 / ((1 - x * x) * derivative * derivative));
  }
  return { nodes, weights };
}

const RULE = gaussLegendreRule(12);

/**
 * The integrand of Riemann's formula at x ≥ 1:
 * ω(x) [x^(s/2 − 1) + x^((1−s)/2 − 1)]. It falls off like e^(−πx) whatever s is.
 */
export function riemannIntegrand(s: Complex, x: number): Complex {
  const lnx = Math.log(x);
  const w = omega(x);
  const a = Math.exp((s.re / 2 - 1) * lnx) * w;
  const b = Math.exp(((1 - s.re) / 2 - 1) * lnx) * w;
  const phase = (s.im / 2) * lnx;
  return { re: (a + b) * Math.cos(phase), im: (a - b) * Math.sin(phase) };
}

export interface QuadratureResult {
  value: Complex;
  /** How many times the integrand was evaluated. */
  evaluations: number;
  /** Where the integral was cut off: beyond this x the integrand is below rounding error. */
  cutoff: number;
}

/**
 * ∫₁^∞ ω(x) [x^(s/2 − 1) + x^((1−s)/2 − 1)] dx by Gauss–Legendre quadrature in
 * u = ln x, on panels short enough to follow the oscillation x^(it/2). The
 * integral converges for every complex s.
 */
export function riemannIntegral(s: Complex): QuadratureResult {
  const power = Math.max(s.re, 1 - s.re) / 2;
  let cutoff = 14;
  while (-Math.PI * cutoff + power * Math.log(cutoff) > -44) cutoff += 2;
  const U = Math.log(cutoff);
  const panels = Math.max(12, Math.ceil(U * (Math.abs(s.im) / 4 + 4)));
  const h = U / panels;
  let re = 0;
  let im = 0;
  for (let p = 0; p < panels; p++) {
    const mid = (p + 0.5) * h;
    for (let i = 0; i < RULE.nodes.length; i++) {
      const x = Math.exp(mid + 0.5 * h * RULE.nodes[i]);
      const value = riemannIntegrand(s, x);
      // dx = x du
      re += RULE.weights[i] * value.re * x;
      im += RULE.weights[i] * value.im * x;
    }
  }
  return { value: { re: 0.5 * h * re, im: 0.5 * h * im }, evaluations: panels * RULE.nodes.length, cutoff };
}

/**
 * ξ(s) from Riemann's integral: ξ(s) = ½ + ½ s(s − 1) ∫₁^∞ ω(x)[…] dx. Nothing
 * in it changes when s is replaced by 1 − s.
 */
export function xiFromTheta(s: Complex): Complex {
  const integral = riemannIntegral(s).value;
  const poly = cmul(s, { re: s.re - 1, im: s.im });
  const product = cmul(poly, integral);
  return { re: 0.5 + product.re / 2, im: product.im / 2 };
}

/**
 * The completed zeta function π^(−s/2) Γ(s/2) ζ(s) from Riemann's integral:
 * 1/(s(s − 1)) + ∫₁^∞ ω(x)[…] dx, with poles at s = 0 and s = 1.
 */
export function completedZetaFromTheta(s: Complex): Complex {
  const integral = riemannIntegral(s).value;
  const poly = cmul(s, { re: s.re - 1, im: s.im });
  const d = poly.re * poly.re + poly.im * poly.im;
  return { re: integral.re + poly.re / d, im: integral.im - poly.im / d };
}

// ---------------------------------------------------------------------------
// ξ as a product of four factors
// ---------------------------------------------------------------------------

/** Which factors of ξ(s) = ½ s(s − 1) · π^(−s/2) · Γ(s/2) · ζ(s) are switched on. */
export interface XiFactors {
  zeta: boolean;
  gamma: boolean;
  piPower: boolean;
  polynomial: boolean;
}

export const ALL_XI_FACTORS: XiFactors = { zeta: true, gamma: true, piPower: true, polynomial: true };

/**
 * ζ(s) by Euler–Maclaurin summation at s itself, wherever s is: the functional
 * equation is not used. Left of Re s = 0 the terms of the sum are much larger
 * than the answer and digits are lost to cancellation, so fewer terms are
 * taken there (the corrections still converge); for −5.5 ≤ Re s < 0 and
 * |Im s| ≤ 34 at least seven significant figures survive, and typically twelve.
 */
export function zetaWithoutMirror(s: Complex): Complex {
  if (s.re === 1 && s.im === 0) return { re: Infinity, im: 0 };
  if (s.re >= 0) return zetaEulerMaclaurin(s);
  return zetaEulerMaclaurin(s, Math.ceil(Math.hypot(s.re, s.im) / 2) + 6);
}

/**
 * The product of the chosen factors of ξ at s, each computed at s itself.
 * With all four on this is ξ(s), found without ever using ξ(s) = ξ(1 − s).
 */
export function xiProduct(s: Complex, factors: XiFactors): Complex {
  let logRe = 0;
  let logIm = 0;
  if (factors.gamma) {
    const lg = logGamma({ re: s.re / 2, im: s.im / 2 });
    logRe += lg.re;
    logIm += lg.im;
  }
  if (factors.piPower) {
    const lnPi = Math.log(Math.PI);
    logRe -= (s.re / 2) * lnPi;
    logIm -= (s.im / 2) * lnPi;
  }
  let value = cexp({ re: logRe, im: logIm });
  if (factors.polynomial) {
    const poly = cmul(s, { re: s.re - 1, im: s.im });
    value = cmul(value, { re: poly.re / 2, im: poly.im / 2 });
  }
  if (factors.zeta) value = cmul(value, zetaWithoutMirror(s));
  return value;
}

/**
 * The size of the switched-on factors other than ζ on the critical line at
 * height t: a positive number depending only on |t|. Dividing a picture of
 * `xiProduct` by it removes the decay e^(−π|t|/4) of the gamma factor without
 * changing any argument or either symmetry.
 */
export function xiFactorScale(t: number, factors: XiFactors): number {
  return cabs(xiProduct(complex(0.5, Math.abs(t)), { ...factors, zeta: false }));
}

// ---------------------------------------------------------------------------
// Ξ(t), partners, and the size of χ
// ---------------------------------------------------------------------------

/** Riemann's Ξ(t) = ξ(½ + it): real for real t, even, and zero exactly at the zeros on the critical line. */
export function riemannXi(t: number): number {
  return xi({ re: 0.5, im: t }).re;
}

/**
 * |½ s(s − 1) π^(−s/2) Γ(s/2)| at s = σ + it: the size of everything in ξ(s)
 * except ζ(s). It falls off like e^(−π|t|/4).
 */
export function xiEnvelope(sigma: number, t: number): number {
  return cabs(xiProduct(complex(sigma, t), { ...ALL_XI_FACTORS, zeta: false }));
}

/**
 * ξ(σ + it) divided by `xiEnvelope(σ, t)`: a positive rescaling, so arguments
 * and zeros are unchanged, and the size is |ζ(σ + it)|. On the critical line
 * it is real and equals −Z(t), minus Hardy's function.
 */
export function xiRescaled(sigma: number, t: number): Complex {
  const value = xi(complex(sigma, t));
  const scale = xiEnvelope(sigma, t);
  return { re: value.re / scale, im: value.im / scale };
}

/**
 * The points at which ξ is forced to vanish if it vanishes at s: s, 1 − s, s̄
 * and 1 − s̄, with coincident ones merged. Four in general, two on the
 * critical line or the real axis, one at s = ½.
 */
export function symmetricPartners(s: Complex, tolerance = 1e-9): Complex[] {
  const candidates: Complex[] = [
    { re: s.re, im: s.im },
    { re: 1 - s.re, im: -s.im },
    { re: s.re, im: -s.im },
    { re: 1 - s.re, im: s.im },
  ];
  const out: Complex[] = [];
  for (const c of candidates) {
    if (!out.some((o) => Math.hypot(o.re - c.re, o.im - c.im) <= tolerance)) out.push(c);
  }
  return out;
}

/** |χ(σ + it)|, the factor by which the functional equation ζ(s) = χ(s) ζ(1 − s) changes the size of ζ. */
export function chiSize(sigma: number, t: number): number {
  return cabs(chi(complex(sigma, t)));
}

/** The leading behaviour of |χ(σ + it)| for large t: (t/2π)^(½ − σ). */
export function chiSizeApprox(sigma: number, t: number): number {
  return Math.pow(Math.abs(t) / (2 * Math.PI), 0.5 - sigma);
}
