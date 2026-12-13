/**
 * The continuous Fourier transform, computed numerically and compared with closed forms.
 *
 * Convention: F(ω) = ∫ f(t) e^(−iωt) dt, with ω in radians per unit time, and inverse
 * f(t) = (1/2π) ∫ F(ω) e^(iωt) dω. With this convention the uncertainty bound reads
 * σₜ·σ_ω ≥ 1/2.
 */

export type PulseKind = 'box' | 'gaussian' | 'exponential' | 'triangle' | 'one-sided';

export interface ComplexValue {
  re: number;
  im: number;
}

/** A pulse of the given kind and width parameter w > 0, centred at 0. */
export function pulse(kind: PulseKind, w: number): (t: number) => number {
  const a = Math.max(1e-6, w);
  switch (kind) {
    case 'box':
      // Half-maximum at the jumps, the value the Fourier integral converges to there.
      return (t) => (Math.abs(t) < a ? 1 : Math.abs(t) === a ? 0.5 : 0);
    case 'gaussian':
      return (t) => Math.exp(-(t * t) / (2 * a * a));
    case 'exponential':
      return (t) => Math.exp(-Math.abs(t) / a);
    case 'triangle':
      return (t) => Math.max(0, 1 - Math.abs(t) / a);
    case 'one-sided':
      return (t) => (t > 0 ? Math.exp(-t / a) : t === 0 ? 0.5 : 0);
  }
}

/**
 * The closed-form transform of `pulse(kind, w)`:
 *  box of half-width a          → 2 sin(aω)/ω
 *  Gaussian e^(−t²/2σ²)         → σ√(2π) e^(−σ²ω²/2)
 *  two-sided e^(−|t|/τ)         → 2τ/(1 + τ²ω²)          (a Lorentzian)
 *  triangle of half-width a     → a·sinc²(aω/2π), i.e. a·(sin(aω/2)/(aω/2))²
 *  one-sided e^(−t/τ) for t > 0 → τ/(1 + iτω)
 */
export function closedForm(kind: PulseKind, w: number): (omega: number) => ComplexValue {
  const a = Math.max(1e-6, w);
  switch (kind) {
    case 'box':
      return (om) => ({ re: Math.abs(om) < 1e-12 ? 2 * a : (2 * Math.sin(a * om)) / om, im: 0 });
    case 'gaussian':
      return (om) => ({ re: a * Math.sqrt(2 * Math.PI) * Math.exp(-(a * a * om * om) / 2), im: 0 });
    case 'exponential':
      return (om) => ({ re: (2 * a) / (1 + a * a * om * om), im: 0 });
    case 'triangle':
      return (om) => {
        const x = (a * om) / 2;
        const s = Math.abs(x) < 1e-9 ? 1 : Math.sin(x) / x;
        return { re: a * s * s, im: 0 };
      };
    case 'one-sided':
      return (om) => {
        const d = 1 + a * a * om * om;
        return { re: a / d, im: (-a * a * om) / d };
      };
  }
}

/** A span [−L, L] that holds all but a negligible part of the pulse. */
export function pulseSupport(kind: PulseKind, w: number): number {
  const a = Math.max(1e-6, w);
  switch (kind) {
    case 'box':
    case 'triangle':
      return a;
    case 'gaussian':
      return 9 * a;
    case 'exponential':
    case 'one-sided':
      return 40 * a;
  }
}

/**
 * F(ω) = ∫ f(t) e^(−iωt) dt by the trapezoid rule on `n` intervals of [t0, t1], at every ω in
 * `omegas`. The exponential is advanced by multiplying by a fixed rotation, so each ω costs n
 * multiplications and no trigonometry.
 */
export function numericTransform(f: (t: number) => number, omegas: ArrayLike<number>, t0: number, t1: number, n = 2048): ComplexValue[] {
  const m = Math.max(2, Math.floor(n));
  const dt = (t1 - t0) / m;
  const values = new Float64Array(m + 1);
  for (let i = 0; i <= m; i++) {
    const v = f(t0 + i * dt);
    values[i] = Number.isFinite(v) ? v : 0;
  }
  values[0] *= 0.5;
  values[m] *= 0.5;
  return numericTransformOfSamples(values, t0, dt, omegas);
}

/** The same sum for samples already weighted by the quadrature rule: dt·Σ v[i] e^(−iω(t0 + i·dt)). */
export function numericTransformOfSamples(values: ArrayLike<number>, t0: number, dt: number, omegas: ArrayLike<number>): ComplexValue[] {
  const out: ComplexValue[] = [];
  for (let j = 0; j < omegas.length; j++) {
    const om = omegas[j];
    // Start at e^(−iω·t0) and rotate by e^(−iω·dt) each step; re-anchor every 256 steps to stop drift.
    const stepRe = Math.cos(om * dt);
    const stepIm = -Math.sin(om * dt);
    let sr = 0;
    let si = 0;
    let zr = 0;
    let zi = 0;
    for (let i = 0; i < values.length; i++) {
      if ((i & 255) === 0) {
        const ang = -om * (t0 + i * dt);
        zr = Math.cos(ang);
        zi = Math.sin(ang);
      }
      sr += values[i] * zr;
      si += values[i] * zi;
      const nr = zr * stepRe - zi * stepIm;
      zi = zr * stepIm + zi * stepRe;
      zr = nr;
    }
    out.push({ re: sr * dt, im: si * dt });
  }
  return out;
}

/** Evenly spaced values from a to b inclusive. */
export function linspace(a: number, b: number, count: number): Float64Array {
  const n = Math.max(2, Math.floor(count));
  return Float64Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
}

/**
 * Fourier series coefficients of the T-periodic extension of f, scaled by T:
 * T·cₙ = ∫ over one period of Σₘ f(t + mT) e^(−2πint/T) dt, for n = −nMax … nMax,
 * computed by the trapezoid rule on one period. By the Poisson summation formula these equal
 * F(2πn/T) exactly, so as T grows the coefficients sample the transform ever more finely.
 */
export function scaledSeriesCoefficients(f: (t: number) => number, period: number, nMax: number, support: number, samples = 2048) {
  const T = Math.max(1e-6, period);
  const reach = Math.ceil(support / T) + 1;
  const m = Math.max(16, Math.floor(samples));
  const dt = T / m;
  // One period sampled on [−T/2, T/2), periodic, so the plain sum is the trapezoid rule.
  const values = new Float64Array(m);
  for (let i = 0; i < m; i++) {
    const t = -T / 2 + i * dt;
    let s = 0;
    for (let k = -reach; k <= reach; k++) s += f(t + k * T);
    values[i] = s;
  }
  const ns: number[] = [];
  const omegas: number[] = [];
  for (let n = -Math.floor(nMax); n <= Math.floor(nMax); n++) {
    ns.push(n);
    omegas.push((2 * Math.PI * n) / T);
  }
  const coeffs = numericTransformOfSamples(values, -T / 2, dt, omegas);
  return { ns, omegas, coeffs };
}

/* ---------- Properties ---------- */

export type PropertyKind = 'shift' | 'modulation' | 'scaling';

/** f(t − t₀), f(t)·cos(ω₀t) or f(a·t). */
export function transformed(f: (t: number) => number, kind: PropertyKind, p: number): (t: number) => number {
  switch (kind) {
    case 'shift':
      return (t) => f(t - p);
    case 'modulation':
      return (t) => f(t) * Math.cos(p * t);
    case 'scaling':
      return (t) => f(p * t);
  }
}

/**
 * What the rule predicts for the transform of `transformed(f, kind, p)`, from F alone:
 *  shift      e^(−iωt₀) F(ω)
 *  modulation ½ [F(ω − ω₀) + F(ω + ω₀)]
 *  scaling    F(ω/a) / |a|
 */
export function predictedTransform(F: (omega: number) => ComplexValue, kind: PropertyKind, p: number): (omega: number) => ComplexValue {
  switch (kind) {
    case 'shift':
      return (om) => {
        const v = F(om);
        const c = Math.cos(om * p);
        const s = -Math.sin(om * p);
        return { re: v.re * c - v.im * s, im: v.re * s + v.im * c };
      };
    case 'modulation':
      return (om) => {
        const a = F(om - p);
        const b = F(om + p);
        return { re: (a.re + b.re) / 2, im: (a.im + b.im) / 2 };
      };
    case 'scaling':
      return (om) => {
        const a = Math.abs(p) < 1e-9 ? 1e-9 : p;
        const v = F(om / a);
        return { re: v.re / Math.abs(a), im: v.im / Math.abs(a) };
      };
  }
}

/** Largest |a − b| over two lists of complex values. */
export function maxDeviation(a: readonly ComplexValue[], b: readonly ComplexValue[]): number {
  let worst = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) worst = Math.max(worst, Math.hypot(a[i].re - b[i].re, a[i].im - b[i].im));
  return worst;
}
