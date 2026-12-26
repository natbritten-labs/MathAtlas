/**
 * Shell models: caricatures of the Navier–Stokes nonlinearity that keep one variable per octave of
 * scales and only local interactions between octaves. They keep the energy identity exactly, which
 * is why they are useful both for turbulence (a forward energy cascade with Kolmogorov scaling) and
 * for blow-up (energy can be pushed through infinitely many octaves in finite time).
 *
 * - Sabra (L'vov, Podivilov, Pomyalov, Procaccia and Vandembroucq, Phys. Rev. E 58, 1998): complex
 *   shell velocities uₙ at wavenumbers kₙ = k₀ 2ⁿ,
 *     duₙ/dt = i(a kₙ₊₁ uₙ₊₂ u*ₙ₊₁ + b kₙ uₙ₊₁ u*ₙ₋₁ − c kₙ₋₁ uₙ₋₁ uₙ₋₂) − ν kₙ² uₙ + fₙ,
 *   with a + b + c = 0 so that Σ|uₙ|² is conserved by the nonlinear terms.
 * - The dyadic model (Desnyansky–Novikov, Katz–Pavlović): real aₙ ≥ 0 at scale λ⁻ⁿ,
 *     daₙ/dt = λⁿ⁻¹ aₙ₋₁² − λⁿ aₙ aₙ₊₁ − ν λ^{2αn} aₙ,
 *   in which energy only moves to smaller scales.
 * - Obukhov's coupling of the same shells, daₙ/dt = λⁿ⁻¹ aₙ₋₁ aₙ − λⁿ aₙ₊₁² − ν λ^{2αn} aₙ, with
 *   terms of the same size and the same energy identity. Kiselev and Zlatoš (IMRN 2005) proved that
 *   without viscosity the first coupling always blows up and this one never does from smooth data.
 */

/* ------------------------------------------------------------------------------------------------
 * Sabra
 * ---------------------------------------------------------------------------------------------- */

export interface SabraOptions {
  shells: number;
  nu: number;
  /** Complex forcing on shell `forcedShell`. */
  forcing?: number;
  forcedShell?: number;
  b?: number;
  k0?: number;
  seed?: number;
}

export class Sabra {
  readonly shells: number;
  readonly k: Float64Array;
  nu: number;
  forcing: number;
  forcedShell: number;
  readonly a = 1;
  readonly b: number;
  readonly c: number;
  readonly re: Float64Array;
  readonly im: Float64Array;
  t = 0;
  /** Running time averages of |uₙ|² and of the flux through each shell. */
  readonly meanSquare: Float64Array;
  readonly meanFlux: Float64Array;
  averagedTime = 0;
  private readonly work: Float64Array[];

  constructor(options: SabraOptions) {
    const N = Math.max(6, Math.min(40, Math.round(options.shells)));
    this.shells = N;
    const k0 = options.k0 ?? 1 / 16;
    this.k = Float64Array.from({ length: N }, (_, n) => k0 * 2 ** n);
    this.nu = Math.max(0, options.nu);
    this.forcing = options.forcing ?? 0;
    this.forcedShell = Math.max(0, Math.min(N - 1, options.forcedShell ?? 0));
    this.b = options.b ?? -0.5;
    this.c = -this.a - this.b;
    this.re = new Float64Array(N);
    this.im = new Float64Array(N);
    this.meanSquare = new Float64Array(N);
    this.meanFlux = new Float64Array(N);
    this.work = Array.from({ length: 12 }, () => new Float64Array(N));
    // A small seeded start spread over the large scales.
    let s = (options.seed ?? 1) * 9301 + 49297;
    const rand = () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
    for (let n = 0; n < N; n++) {
      const amp = 1e-3 * this.k[n] ** (-1 / 3) * Math.exp(-n / 3);
      const ph = 2 * Math.PI * rand();
      this.re[n] = amp * Math.cos(ph);
      this.im[n] = amp * Math.sin(ph);
    }
  }

  /** The nonlinear term (without viscosity and forcing), into (or, oi). */
  nonlinear(ur: Float64Array, ui: Float64Array, or: Float64Array, oi: Float64Array): void {
    const N = this.shells;
    const { a, b, c, k } = this;
    for (let n = 0; n < N; n++) {
      let sr = 0;
      let si = 0;
      // a kₙ₊₁ uₙ₊₂ u*ₙ₊₁
      if (n + 2 < N) {
        const pr = ur[n + 2] * ur[n + 1] + ui[n + 2] * ui[n + 1];
        const pi = ui[n + 2] * ur[n + 1] - ur[n + 2] * ui[n + 1];
        sr += a * k[n + 1] * pr;
        si += a * k[n + 1] * pi;
      }
      // b kₙ uₙ₊₁ u*ₙ₋₁
      if (n + 1 < N && n - 1 >= 0) {
        const pr = ur[n + 1] * ur[n - 1] + ui[n + 1] * ui[n - 1];
        const pi = ui[n + 1] * ur[n - 1] - ur[n + 1] * ui[n - 1];
        sr += b * k[n] * pr;
        si += b * k[n] * pi;
      }
      // −c kₙ₋₁ uₙ₋₁ uₙ₋₂
      if (n - 2 >= 0) {
        const pr = ur[n - 1] * ur[n - 2] - ui[n - 1] * ui[n - 2];
        const pi = ur[n - 1] * ui[n - 2] + ui[n - 1] * ur[n - 2];
        sr -= c * k[n - 1] * pr;
        si -= c * k[n - 1] * pi;
      }
      // Multiply by i.
      or[n] = -si;
      oi[n] = sr;
    }
  }

  private rhs(ur: Float64Array, ui: Float64Array, or: Float64Array, oi: Float64Array): void {
    this.nonlinear(ur, ui, or, oi);
    or[this.forcedShell] += this.forcing;
    oi[this.forcedShell] += this.forcing;
  }

  /** Energy Σ|uₙ|²/2. */
  energy(): number {
    let s = 0;
    for (let n = 0; n < this.shells; n++) s += this.re[n] ** 2 + this.im[n] ** 2;
    return s / 2;
  }

  /** Energy flux Πₙ out of shells 0..n into smaller scales, from the nonlinear term. */
  flux(): Float64Array {
    const [nr, ni] = [this.work[10], this.work[11]];
    this.nonlinear(this.re, this.im, nr, ni);
    const out = new Float64Array(this.shells);
    let acc = 0;
    for (let n = 0; n < this.shells; n++) {
      acc -= this.re[n] * nr[n] + this.im[n] * ni[n];
      out[n] = acc;
    }
    return out;
  }

  /** A stable step size: a fraction of the fastest nonlinear time scale. */
  stableDt(): number {
    let rate = 1e-9;
    for (let n = 0; n < this.shells; n++) rate = Math.max(rate, this.k[n] * Math.hypot(this.re[n], this.im[n]));
    return Math.min(0.05, 0.05 / rate);
  }

  /** One integrating-factor RK4 step. */
  step(dt?: number): number {
    const h = dt ?? this.stableDt();
    const N = this.shells;
    const [a1, a2, b1, b2, c1, c2, d1, d2, sr, si] = this.work;
    const half = new Float64Array(N);
    for (let n = 0; n < N; n++) half[n] = Math.exp((-this.nu * this.k[n] ** 2 * h) / 2);
    const { re, im } = this;
    this.rhs(re, im, a1, a2);
    for (let n = 0; n < N; n++) {
      sr[n] = half[n] * (re[n] + (h / 2) * a1[n]);
      si[n] = half[n] * (im[n] + (h / 2) * a2[n]);
    }
    this.rhs(sr, si, b1, b2);
    for (let n = 0; n < N; n++) {
      sr[n] = half[n] * re[n] + (h / 2) * b1[n];
      si[n] = half[n] * im[n] + (h / 2) * b2[n];
    }
    this.rhs(sr, si, c1, c2);
    for (let n = 0; n < N; n++) {
      const e = half[n] * half[n];
      sr[n] = e * re[n] + h * half[n] * c1[n];
      si[n] = e * im[n] + h * half[n] * c2[n];
    }
    this.rhs(sr, si, d1, d2);
    for (let n = 0; n < N; n++) {
      const e2 = half[n];
      const e = e2 * e2;
      re[n] = e * re[n] + (h / 6) * (e * a1[n] + 2 * e2 * (b1[n] + c1[n]) + d1[n]);
      im[n] = e * im[n] + (h / 6) * (e * a2[n] + 2 * e2 * (b2[n] + c2[n]) + d2[n]);
    }
    this.t += h;
    return h;
  }

  /** Add the current state to the running averages, weighted by dt. */
  accumulate(dt: number): void {
    const f = this.flux();
    for (let n = 0; n < this.shells; n++) {
      this.meanSquare[n] += dt * (this.re[n] ** 2 + this.im[n] ** 2);
      this.meanFlux[n] += dt * f[n];
    }
    this.averagedTime += dt;
  }

  resetAverages(): void {
    this.meanSquare.fill(0);
    this.meanFlux.fill(0);
    this.averagedTime = 0;
  }

  /** Run for `duration`, averaging only if `average` (after a spin-up). Returns steps taken. */
  advance(duration: number, average = false, maxSteps = 200_000): number {
    const end = this.t + duration;
    let count = 0;
    while (this.t < end && count < maxSteps) {
      const h = Math.min(this.stableDt(), end - this.t);
      this.step(h);
      if (average) this.accumulate(h);
      count++;
    }
    return count;
  }

  /** The power energy injection rate ε = Re(f* u_forced) summed (both components forced equally). */
  injection(): number {
    return this.forcing * (this.re[this.forcedShell] + this.im[this.forcedShell]);
  }
}

/**
 * Least-squares slope of log y against log x over the points with indices in [from, to], used for
 * the measured spectral exponent.
 */
export function logSlope(xs: ArrayLike<number>, ys: ArrayLike<number>, from: number, to: number): number {
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let sxy = 0;
  let m = 0;
  for (let i = Math.max(0, from); i <= Math.min(xs.length - 1, to); i++) {
    if (!(xs[i] > 0) || !(ys[i] > 0)) continue;
    const x = Math.log(xs[i]);
    const y = Math.log(ys[i]);
    sx += x;
    sy += y;
    sxx += x * x;
    sxy += x * y;
    m++;
  }
  if (m < 2) return NaN;
  const den = m * sxx - sx * sx;
  return den !== 0 ? (m * sxy - sx * sy) / den : NaN;
}

/**
 * How long to wait before averaging, and how long to average before reading off a slope. Stirred
 * from near rest, the cascade first reaches the small scales at about t = 12/√forcing, whatever the
 * viscosity. Averages that begin earlier, or that cover only one or two bursts, give no true slope.
 */
export const cascadeTimes = (forcing: number) => ({ spinUp: 14 / Math.sqrt(forcing), settle: 9.5 / Math.sqrt(forcing) });

/**
 * The inertial range in the averages of a Sabra model, from shell 3 to the last shell where at least
 * nine tenths of the flux is left, and the slope of E(k) = |u|²/k over it. NaN if the range is short.
 */
export function measureCascade(model: Sabra): { end: number; slope: number } {
  const { k, meanFlux: flux, meanSquare } = model;
  let end = 3;
  while (end + 1 < k.length && flux[end + 1] > 0.9 * flux[3]) end++;
  return { end, slope: end >= 6 ? logSlope(k, meanSquare.map((v, n) => v / k[n]), 3, end) : NaN };
}

/* ------------------------------------------------------------------------------------------------
 * The dyadic model
 * ---------------------------------------------------------------------------------------------- */

export interface DyadicOptions {
  shells: number;
  /** Ratio between neighbouring scales. */
  lambda?: number;
  nu: number;
  /** Dissipation degree: the viscous rate of shell n is ν λ^{2αn}. Matching the 3D Navier–Stokes scaling gives α = 2/5. */
  alpha: number;
  /** Starting amplitude in shell 0 (all other shells start empty unless `start` fills them). */
  a0?: number;
  /** Starting amplitudes of every shell, overriding a0. */
  start?: (n: number) => number;
  /** Share of Obukhov's coupling in the nonlinear term, from 0 (Katz–Pavlović) to 1. */
  obukhov?: number;
}

export class Dyadic {
  readonly shells: number;
  readonly lambda: number;
  nu: number;
  alpha: number;
  readonly obukhov: number;
  readonly a: Float64Array;
  t = 0;
  /** Energy that has crossed from shell n to n + 1 so far, ∫ flux(n) dt. */
  readonly crossed: Float64Array;
  /** Energy dissipated so far by viscosity. */
  dissipated = 0;
  /**
   * Energy that has passed beyond the shells tracked. The last shell is not evolved: it is held at
   * the height the settled cascade profile aₙ ∝ λ^{−n/3} gives it beside its neighbour, standing in
   * for the infinitely many smaller scales a finite computer cannot hold. What flows into it has
   * left the ladder, so it is not counted in the energy. (Emptying the last shell at every step
   * instead starves its neighbour, and the error alternates in sign a few shells up the ladder.)
   */
  escaped = 0;
  /**
   * First time each shell's amplitude reached a tenth of the self-similar profile a₀λ^{−n/3}
   * (NaN until then): the arrival of the cascade front.
   */
  readonly arrival: Float64Array;
  private readonly front: Float64Array;
  private readonly lam: Float64Array;
  private readonly diss: Float64Array;

  constructor(options: DyadicOptions) {
    const N = Math.max(4, Math.min(60, Math.round(options.shells)));
    this.shells = N;
    this.lambda = options.lambda ?? 2;
    this.nu = Math.max(0, options.nu);
    this.alpha = Math.max(0, options.alpha);
    this.a = new Float64Array(N);
    this.obukhov = Math.min(1, Math.max(0, options.obukhov ?? 0));
    this.a[0] = options.a0 ?? 1;
    if (options.start) for (let n = 0; n < N; n++) this.a[n] = options.start(n);
    this.crossed = new Float64Array(N);
    this.arrival = new Float64Array(N).fill(NaN);
    this.arrival[0] = 0;
    this.front = Float64Array.from({ length: N }, (_, n) => 0.1 * this.a[0] * this.lambda ** (-n / 3));
    this.lam = Float64Array.from({ length: N }, (_, n) => this.lambda ** n);
    this.diss = Float64Array.from({ length: N }, (_, n) => this.nu * this.lambda ** (2 * this.alpha * n));
  }

  /** Sets the last shell from its neighbour by the settled profile. */
  private close(a: Float64Array): void {
    const N = this.shells;
    a[N - 1] = Math.max(0, a[N - 2]) * this.lambda ** (-1 / 3);
  }

  energy(): number {
    let s = 0;
    for (let n = 0; n + 1 < this.shells; n++) s += this.a[n] ** 2;
    return s / 2;
  }

  /** The nonlinear part of daₙ/dt. */
  nonlinear(a: Float64Array, out: Float64Array): void {
    const N = this.shells;
    const q = this.obukhov;
    for (let n = 0; n < N; n++) {
      const gain = n > 0 ? this.lam[n - 1] * a[n - 1] * ((1 - q) * a[n - 1] + q * a[n]) : 0;
      const loss = n + 1 < N ? this.lam[n] * a[n + 1] * ((1 - q) * a[n] + q * a[n + 1]) : 0;
      out[n] = gain - loss;
    }
  }

  /** Rate at which energy passes from shell n to shell n + 1. */
  flux(n: number, a: Float64Array = this.a): number {
    if (n < 0 || n + 1 >= this.shells) return 0;
    const q = this.obukhov;
    return this.lam[n] * a[n] * a[n + 1] * ((1 - q) * a[n] + q * a[n + 1]);
  }

  /** Step size: a fraction of the fastest transfer time. */
  stableDt(): number {
    let rate = 1e-12;
    for (let n = 0; n + 1 < this.shells; n++) {
      const next = this.a[n + 1];
      const prev = n > 0 ? this.lam[n - 1] * Math.abs(this.a[n - 1]) : 0;
      rate = Math.max(rate, this.lam[n] * (Math.abs(this.a[n]) + Math.abs(next)) + prev);
    }
    return 0.1 / rate;
  }

  step(dt?: number): number {
    const h = dt ?? this.stableDt();
    const N = this.shells;
    const a = this.a;
    const k1 = new Float64Array(N);
    const k2 = new Float64Array(N);
    const k3 = new Float64Array(N);
    const k4 = new Float64Array(N);
    const s = new Float64Array(N);
    const half = Float64Array.from({ length: N }, (_, n) => Math.exp((-this.diss[n] * h) / 2));
    const before = this.energy();
    this.close(a);
    this.nonlinear(a, k1);
    let out = this.flux(N - 2, a);
    for (let n = 0; n < N; n++) s[n] = half[n] * (a[n] + (h / 2) * k1[n]);
    this.close(s);
    this.nonlinear(s, k2);
    out += 2 * this.flux(N - 2, s);
    for (let n = 0; n < N; n++) s[n] = half[n] * a[n] + (h / 2) * k2[n];
    this.close(s);
    this.nonlinear(s, k3);
    out += 2 * this.flux(N - 2, s);
    for (let n = 0; n < N; n++) s[n] = half[n] * half[n] * a[n] + h * half[n] * k3[n];
    this.close(s);
    this.nonlinear(s, k4);
    out += this.flux(N - 2, s);
    // Record the energy crossing each interface with the trapezoid rule over the step.
    const fluxBefore = Float64Array.from({ length: N }, (_, n) => this.flux(n));
    for (let n = 0; n < N; n++) {
      const e2 = half[n];
      const e = e2 * e2;
      a[n] = e * a[n] + (h / 6) * (e * k1[n] + 2 * e2 * (k2[n] + k3[n]) + k4[n]);
    }
    this.close(a);
    for (let n = 0; n + 1 < N; n++) {
      this.crossed[n] += (h * (fluxBefore[n] + this.flux(n))) / 2;
    }
    this.t += h;
    for (let n = 0; n < N; n++) if (Number.isNaN(this.arrival[n]) && a[n] >= this.front[n]) this.arrival[n] = this.t;
    const absorbed = (h * out) / 6;
    this.escaped += absorbed;
    // Without viscosity nothing is dissipated, and energy() + escaped checks the integration.
    if (this.nu > 0) this.dissipated += Math.max(0, before - absorbed - this.energy());
    return h;
  }

  /** Run until time `until` or `maxSteps` steps. */
  advance(until: number, maxSteps = 200_000): number {
    let count = 0;
    while (this.t < until && count < maxSteps) {
      this.step(Math.min(this.stableDt(), until - this.t));
      count++;
    }
    return count;
  }

  /** H^s norm Σ λ^{2sn} aₙ², which blows up when energy reaches arbitrarily small scales. */
  sobolev(s: number): number {
    let sum = 0;
    for (let n = 0; n + 1 < this.shells; n++) sum += this.lambda ** (2 * s * n) * this.a[n] ** 2;
    return sum;
  }
}

/**
 * The limit of an increasing sequence whose gaps shrink geometrically, such as the arrival times
 * tₙ of the cascade front: with gaps dₘ and ratio r = (dₘ/dₘ₋₄)^{1/4} (averaging over four gaps
 * smooths an even–odd wobble), the remaining gaps sum to dₘ r/(1 − r). Pass the times of the
 * shells that are free to evolve (the last shell only copies its neighbour). NaN while there are too
 * few terms or the gaps are not shrinking.
 */
export function geometricLimit(seq: readonly number[]): number {
  const v = seq.filter((x) => Number.isFinite(x));
  if (v.length < 6) return NaN;
  const m = v.length - 1;
  const dLast = v[m] - v[m - 1];
  const dPrev = v[m - 4] - v[m - 5];
  if (!(dLast >= 0) || !(dPrev > 0)) return NaN;
  if (dLast === 0) return v[m];
  const r = (dLast / dPrev) ** 0.25;
  if (!(r < 1)) return NaN;
  return v[m] + (dLast * r) / (1 - r);
}
