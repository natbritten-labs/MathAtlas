/**
 * Sine waves: the sinusoid y = A sin(B(x − C)) + D and its features, the
 * fact that a sin x + b cos x is a single shifted sine, a least-squares fit
 * of a sinusoid whose period is known, and four things that go round: the
 * length of the day through the year, a two-wave model of the tide, a mass
 * on a spring and a Ferris wheel.
 *
 * Conventions:
 *  - x, B and C in radians unless a name says otherwise (`…Deg`).
 *  - Where a quantity does not exist (the period of a wave with B = 0, the
 *    spring–neap ratio when the two tides are equally strong), functions
 *    return null rather than Infinity or NaN.
 */
import { DEG } from './core';

/* ------------------------------------------------------------------ */
/* The sinusoid y = A sin(B(x − C)) + D                                */
/* ------------------------------------------------------------------ */

/** y = A sin(B(x − C)) + D. */
export interface Sinusoid {
  /** Amplitude, with a sign: a negative A turns the wave upside down. */
  A: number;
  /** Angular frequency: the wave repeats when B(x − C) grows by 2π. */
  B: number;
  /** Phase shift: the wave starts its rise from the midline at x = C. */
  C: number;
  /** Midline. */
  D: number;
}

export function evaluateSinusoid(s: Sinusoid, x: number): number {
  return s.A * Math.sin(s.B * (x - s.C)) + s.D;
}

export interface SinusoidFeatures {
  amplitude: number;
  /** 2π/|B|, or null when B = 0 and the "wave" is a flat line. */
  period: number | null;
  /** Cycles per unit of x, |B|/2π. */
  frequency: number;
  phaseShift: number;
  midline: number;
  max: number;
  min: number;
}

export function sinusoidFeatures(s: Sinusoid): SinusoidFeatures {
  // With B = 0 the wave is the flat line y = A sin 0 + D = D.
  const amplitude = s.B === 0 ? 0 : Math.abs(s.A);
  const flat = s.D;
  return {
    amplitude,
    period: s.B === 0 ? null : (2 * Math.PI) / Math.abs(s.B),
    frequency: Math.abs(s.B) / (2 * Math.PI),
    phaseShift: s.C,
    midline: flat,
    max: flat + amplitude,
    min: flat - amplitude,
  };
}

/** The x in [lo, hi] where B(x − C) = θ0 + step·k for a whole number k, in increasing order (at most 2000). */
function phasePoints(s: Sinusoid, theta0: number, step: number, lo: number, hi: number): number[] {
  if (s.B === 0 || !(hi >= lo) || !Number.isFinite(lo) || !Number.isFinite(hi)) return [];
  const p0 = s.B * (lo - s.C);
  const p1 = s.B * (hi - s.C);
  const kLo = Math.ceil((Math.min(p0, p1) - theta0) / step - 1e-12);
  const kHi = Math.floor((Math.max(p0, p1) - theta0) / step + 1e-12);
  if (kHi - kLo > 2000) return [];
  const out: number[] = [];
  for (let k = kLo; k <= kHi; k++) out.push(s.C + (theta0 + step * k) / s.B);
  return out.sort((a, b) => a - b);
}

/** Where the wave reaches its maximum, in [lo, hi]. Empty for a flat line (A = 0 or B = 0). */
export function peaksIn(s: Sinusoid, lo: number, hi: number): number[] {
  if (s.A === 0) return [];
  return phasePoints(s, s.A > 0 ? Math.PI / 2 : -Math.PI / 2, 2 * Math.PI, lo, hi);
}

/** Where the wave crosses its midline, in [lo, hi]. Empty for a flat line. */
export function midlineCrossingsIn(s: Sinusoid, lo: number, hi: number): number[] {
  if (s.A === 0) return [];
  return phasePoints(s, 0, Math.PI, lo, hi);
}

/** Features read off a sampled graph, as a ruler would: highest and lowest values, and the spacing of rising midline crossings. */
export interface SampledFeatures {
  max: number;
  min: number;
  /** Mean spacing of the upward crossings of (max + min)/2, or null with fewer than two of them. */
  period: number | null;
}

/** Sample f at n + 1 evenly spaced points of [lo, hi] and measure its features. */
export function sampleFeatures(f: (x: number) => number, lo: number, hi: number, n = 4000): SampledFeatures {
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i <= n; i++) {
    const x = lo + ((hi - lo) * i) / n;
    xs.push(x);
    ys.push(f(x));
  }
  const max = Math.max(...ys);
  const min = Math.min(...ys);
  const mid = (max + min) / 2;
  // A flat line (to rounding) has no crossings worth counting.
  if (max - min < 1e-9 * Math.max(1, Math.abs(mid))) return { max, min, period: null };
  const ups: number[] = [];
  for (let i = 1; i <= n; i++) {
    const t = upwardCrossing(xs[i - 1], ys[i - 1] - mid, xs[i], ys[i] - mid);
    if (t !== null) ups.push(t);
  }
  const period = ups.length >= 2 ? (ups[ups.length - 1] - ups[0]) / (ups.length - 1) : null;
  return { max, min, period };
}

/**
 * Where a quantity passing from y0 < 0 at t0 to y1 ≥ 0 at t1 crosses zero,
 * by straight-line interpolation; null if it does not rise through zero there.
 */
export function upwardCrossing(t0: number, y0: number, t1: number, y1: number): number | null {
  if (!(y0 < 0 && y1 >= 0)) return null;
  return t0 + ((t1 - t0) * -y0) / (y1 - y0);
}

/* ------------------------------------------------------------------ */
/* a sin x + b cos x as one shifted sine                               */
/* ------------------------------------------------------------------ */

/**
 * a sin x + b cos x = R sin(x + φ) with R = √(a² + b²) and φ = atan2(b, a)
 * in (−π, π]. For a = b = 0, R = 0 and φ = 0.
 */
export function combineSinCos(a: number, b: number): { R: number; phi: number } {
  const R = Math.hypot(a, b);
  return { R, phi: R === 0 ? 0 : Math.atan2(b, a) };
}

/* ------------------------------------------------------------------ */
/* Least-squares fit of a sinusoid of known period                     */
/* ------------------------------------------------------------------ */

export interface SinusoidFit {
  /** The fitted wave, written as A sin(B(x − C)) + D with A ≥ 0 and C in [0, period). */
  wave: Sinusoid;
  /** Root-mean-square difference between the data and the fit. */
  rms: number;
  /** Largest difference |data − fit|, and where it happens. */
  maxError: number;
  maxErrorAt: number;
}

/** Solve a 3 × 3 linear system by elimination with partial pivoting; null if (nearly) singular. */
function solve3(M: number[][], r: number[]): [number, number, number] | null {
  const a = M.map((row, i) => [...row, r[i]]);
  const scale = Math.max(...a.flat().map(Math.abs), 1e-300);
  for (let c = 0; c < 3; c++) {
    let p = c;
    for (let i = c + 1; i < 3; i++) if (Math.abs(a[i][c]) > Math.abs(a[p][c])) p = i;
    if (Math.abs(a[p][c]) < 1e-12 * scale) return null;
    [a[c], a[p]] = [a[p], a[c]];
    for (let i = 0; i < 3; i++) {
      if (i === c) continue;
      const f = a[i][c] / a[c][c];
      for (let j = c; j < 4; j++) a[i][j] -= f * a[c][j];
    }
  }
  return [a[0][3] / a[0][0], a[1][3] / a[1][1], a[2][3] / a[2][2]];
}

/**
 * Fit y ≈ A sin(ω(x − C)) + D, with ω = 2π/period fixed, by least squares.
 * Written as a sin ωx + b cos ωx + D the problem is linear in a, b and D
 * (three normal equations); then a sin ωx + b cos ωx = R sin(ωx + φ) gives
 * A = R and C = −φ/ω. Null for fewer than three points, a period that is not
 * positive, or points that cannot pin the wave down (all at the same phase).
 */
export function fitSinusoid(xs: readonly number[], ys: readonly number[], period: number): SinusoidFit | null {
  const n = Math.min(xs.length, ys.length);
  if (n < 3 || !(period > 0) || !Number.isFinite(period)) return null;
  const w = (2 * Math.PI) / period;
  const M = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  const r = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const basis = [Math.sin(w * xs[i]), Math.cos(w * xs[i]), 1];
    for (let j = 0; j < 3; j++) {
      r[j] += basis[j] * ys[i];
      for (let k = 0; k < 3; k++) M[j][k] += basis[j] * basis[k];
    }
  }
  const sol = solve3(M, r);
  if (!sol) return null;
  const [a, b, D] = sol;
  const { R, phi } = combineSinCos(a, b);
  let C = -phi / w;
  C = ((C % period) + period) % period;
  if (C >= period) C = 0;
  const wave: Sinusoid = { A: R, B: w, C, D };
  let sq = 0;
  let maxError = 0;
  let maxErrorAt = xs[0];
  for (let i = 0; i < n; i++) {
    const e = Math.abs(ys[i] - evaluateSinusoid(wave, xs[i]));
    sq += e * e;
    if (e > maxError) {
      maxError = e;
      maxErrorAt = xs[i];
    }
  }
  return { wave, rms: Math.sqrt(sq / n), maxError, maxErrorAt };
}

/* ------------------------------------------------------------------ */
/* The length of the day                                               */
/* ------------------------------------------------------------------ */

/** Days in the model year. */
export const YEAR_DAYS = 365;
/** The tilt of the Earth's axis, degrees. */
const AXIAL_TILT = 23.44;

/**
 * The Sun's declination (degrees north of the celestial equator) on day d of
 * the year, d = 0 being 1 January, in the standard simple model
 * δ ≈ −23.44° × cos(360°/365 × (d + 10)): lowest at the December solstice
 * (d ≈ −10, 22 December) and highest half a year later.
 */
export function solarDeclination(day: number): number {
  return -AXIAL_TILT * Math.cos(((2 * Math.PI) / YEAR_DAYS) * (day + 10));
}

/**
 * Hours from sunrise to sunset at latitude φ (degrees, north positive) on
 * day d, from the simple model 24/π × arccos(−tan φ tan δ): the Sun's centre
 * on a flat horizon, with no atmospheric refraction (which lengthens real
 * days by several minutes). Beyond the polar circles the arccos argument
 * leaves [−1, 1]: it is clamped, giving 24 hours (midnight sun) or 0 (polar
 * night). At the poles themselves, 24 or 0 by the sign of δ, and 12 when δ = 0.
 */
export function dayLength(latitude: number, day: number): number {
  const delta = solarDeclination(day);
  if (Math.abs(latitude) >= 90) {
    if (Math.abs(delta) < 1e-12) return 12;
    return Math.sign(latitude) === Math.sign(delta) ? 24 : 0;
  }
  const x = -Math.tan(latitude * DEG) * Math.tan(delta * DEG);
  return (24 / Math.PI) * Math.acos(Math.max(-1, Math.min(1, x)));
}

/** Day length on each day of the model year, d = 0 … 364. */
export function dayLengthYear(latitude: number): number[] {
  return Array.from({ length: YEAR_DAYS }, (_, d) => dayLength(latitude, d));
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** The first day (d, from 0) of each month in a 365-day year. */
export const MONTH_STARTS: readonly number[] = MONTH_DAYS.reduce<number[]>((acc, _, i) => [...acc, i === 0 ? 0 : acc[i - 1] + MONTH_DAYS[i - 1]], []);

/** Short month names, for chart ticks. */
export const MONTH_NAMES: readonly string[] = MONTHS;

/** "21 Jun" for day d of a 365-day year (d = 0 is 1 January; other values wrap round). */
export function dayToDate(day: number): string {
  let d = ((Math.floor(day) % YEAR_DAYS) + YEAR_DAYS) % YEAR_DAYS;
  let m = 0;
  while (d >= MONTH_DAYS[m]) {
    d -= MONTH_DAYS[m];
    m++;
  }
  return `${d + 1} ${MONTHS[m]}`;
}

/** Hours as "16 h 24 min" (rounded to the minute); "—" if not finite. */
export function formatHours(hours: number): string {
  if (!Number.isFinite(hours)) return '—';
  const total = Math.round(Math.max(0, hours) * 60);
  return `${Math.floor(total / 60)} h ${String(total % 60).padStart(2, '0')} min`;
}

/* ------------------------------------------------------------------ */
/* Tides: two waves                                                    */
/* ------------------------------------------------------------------ */

/** Period of the principal lunar semidiurnal tide M2, hours. */
export const M2_PERIOD = 12.42;
/** Period of the principal solar semidiurnal tide S2, hours. */
export const S2_PERIOD = 12;

/** Tide height (metres above mean level) at t hours: a1 cos(2πt/T1) + a2 cos(2πt/T2). Both peak together at t = 0. */
export function tideHeight(t: number, a1: number, a2: number, T1 = M2_PERIOD, T2 = S2_PERIOD): number {
  return a1 * Math.cos((2 * Math.PI * t) / T1) + a2 * Math.cos((2 * Math.PI * t) / T2);
}

/** The beat period 1 / |1/T2 − 1/T1|, in the units of T1 and T2; null when the periods are equal. */
export function beatPeriod(T1 = M2_PERIOD, T2 = S2_PERIOD): number | null {
  const df = Math.abs(1 / T2 - 1 / T1);
  return df < 1e-15 ? null : 1 / df;
}

/** The slowly varying amplitude of the sum: √(a1² + a2² + 2a1a2 cos(2πt/beat)). */
export function tideEnvelope(t: number, a1: number, a2: number, T1 = M2_PERIOD, T2 = S2_PERIOD): number {
  const dw = 2 * Math.PI * (1 / T2 - 1 / T1);
  return Math.sqrt(Math.max(0, a1 * a1 + a2 * a2 + 2 * a1 * a2 * Math.cos(dw * t)));
}

/** Spring range over neap range, (a1 + a2)/|a1 − a2|; null when the waves are equally strong (neap range 0). */
export function springNeapRatio(a1: number, a2: number): number | null {
  const neap = Math.abs(Math.abs(a1) - Math.abs(a2));
  if (neap < 1e-9) return null;
  return (Math.abs(a1) + Math.abs(a2)) / neap;
}

/** The high waters (local maxima of the tide) from t = 0 to tEnd hours, found on a grid of step dt and refined by a parabola. */
export function highWaters(a1: number, a2: number, tEnd: number, dt = 0.05): { t: number; h: number }[] {
  const out: { t: number; h: number }[] = [];
  if (!(tEnd > 0) || !(dt > 0)) return out;
  const n = Math.ceil(tEnd / dt);
  let h0 = tideHeight(-dt, a1, a2);
  let h1 = tideHeight(0, a1, a2);
  for (let i = 1; i <= n + 1; i++) {
    const h2 = tideHeight(i * dt, a1, a2);
    if (h1 > h0 && h1 >= h2) {
      const den = h0 - 2 * h1 + h2;
      const off = den !== 0 ? (0.5 * (h0 - h2)) / den : 0;
      const t = (i - 1 + off) * dt;
      if (t <= tEnd) out.push({ t, h: tideHeight(t, a1, a2) });
    }
    h0 = h1;
    h1 = h2;
  }
  return out;
}

/**
 * Measure the tide's spring–neap cycle from the high waters over `days`:
 * the mean spacing of spring tides (high waters higher than both
 * neighbours, refined by a parabola through the three), and highest over
 * lowest high water. Spacing is null with fewer than two spring tides, or
 * when either wave is absent.
 */
export function measureSpringNeap(a1: number, a2: number, days: number): { spacingDays: number | null; highestOverLowest: number | null } {
  const hw = highWaters(a1, a2, days * 24);
  if (hw.length < 3 || !(a1 > 1e-6) || !(a2 > 1e-6)) return { spacingDays: null, highestOverLowest: null };
  const springs: number[] = [];
  for (let i = 1; i < hw.length - 1; i++) {
    const [p, q, r] = [hw[i - 1], hw[i], hw[i + 1]];
    if (q.h > p.h && q.h >= r.h) {
      // Vertex of the parabola through the three high waters.
      const d1 = (q.h - p.h) / (q.t - p.t);
      const d2 = (r.h - q.h) / (r.t - q.t);
      const curv = (d2 - d1) / (r.t - p.t);
      springs.push(curv < 0 ? (p.t + q.t) / 2 - d1 / (2 * curv) : q.t);
    }
  }
  // The start, t = 0, is itself a spring tide (the waves start in step).
  springs.unshift(0);
  const spacingDays = springs.length >= 2 ? (springs[springs.length - 1] - springs[0]) / (springs.length - 1) / 24 : null;
  const hs = hw.map((w) => w.h);
  const lowest = Math.min(...hs);
  const highest = Math.max(...hs, tideHeight(0, a1, a2));
  return { spacingDays, highestOverLowest: lowest > 1e-9 ? highest / lowest : null };
}

/* ------------------------------------------------------------------ */
/* A mass on a spring                                                  */
/* ------------------------------------------------------------------ */

/** Period of a mass m (kg) on a spring of stiffness k (N/m): 2π√(m/k) seconds. Null unless both are positive. */
export function springPeriod(m: number, k: number): number | null {
  if (!(m > 0) || !(k > 0)) return null;
  return 2 * Math.PI * Math.sqrt(m / k);
}

export interface SpringState {
  /** Displacement from the rest position, metres (up positive). */
  x: number;
  /** Velocity, m/s. */
  v: number;
}

/** One step of h seconds of Newton's law m·a = −k·x, by the velocity Verlet method. */
export function springStep(s: SpringState, m: number, k: number, h: number): SpringState {
  const a = (-k / m) * s.x;
  const x = s.x + s.v * h + 0.5 * a * h * h;
  const a2 = (-k / m) * x;
  return { x, v: s.v + 0.5 * (a + a2) * h };
}

/** The exact motion after release from rest at x0: x0 cos(ωt), ω = √(k/m) — the height of a point going round a circle of radius x0. */
export function springExact(x0: number, m: number, k: number, t: number): number {
  if (!(m > 0) || !(k > 0)) return x0;
  return x0 * Math.cos(Math.sqrt(k / m) * t);
}

/**
 * Release the mass from rest at x0, integrate step by step for `cycles`
 * rising crossings of the rest position, and return the mean time between
 * them: the period as measured from the motion. Null for a bad input or no
 * motion.
 */
export function measureSpringPeriod(m: number, k: number, x0: number, h = 1 / 240, cycles = 4): number | null {
  const T = springPeriod(m, k);
  if (T === null || x0 === 0 || !(h > 0)) return null;
  let s: SpringState = { x: x0, v: 0 };
  let t = 0;
  const ups: number[] = [];
  const limit = Math.ceil(((cycles + 2) * T) / h);
  for (let i = 0; i < limit && ups.length <= cycles; i++) {
    const next = springStep(s, m, k, h);
    const c = upwardCrossing(t, s.x, t + h, next.x);
    if (c !== null) ups.push(c);
    s = next;
    t += h;
  }
  return ups.length >= 2 ? (ups[ups.length - 1] - ups[0]) / (ups.length - 1) : null;
}

/* ------------------------------------------------------------------ */
/* A Ferris wheel                                                      */
/* ------------------------------------------------------------------ */

/** Height of a seat that starts at the bottom: axle − r cos(2πt/T). Stays at the bottom if T is not positive. */
export function ferrisHeight(t: number, axle: number, radius: number, period: number): number {
  if (!(period > 0)) return axle - radius;
  return axle - radius * Math.cos((2 * Math.PI * t) / period);
}
