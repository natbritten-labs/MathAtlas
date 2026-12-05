/**
 * The Solow–Swan model in continuous time, per effective worker:
 *   k' = s k^α − (n + g + δ) k,   y = k^α,   c = (1 − s) y.
 * Output per worker is A(t) · y with A growing at g.
 */

export interface SolowParams {
  /** Saving (investment) rate. */
  s: number;
  /** Capital share α. */
  alpha: number;
  /** Labour-force growth. */
  n: number;
  /** Depreciation. */
  delta: number;
  /** Growth of technology (labour-augmenting). */
  g: number;
}

export const DEFAULT_SOLOW: SolowParams = { s: 0.25, alpha: 1 / 3, n: 0.01, delta: 0.05, g: 0.02 };

export function breakEven(p: SolowParams): number {
  return p.n + p.g + p.delta;
}

export function steadyStateK(p: SolowParams): number {
  const be = breakEven(p);
  if (!(p.s > 0) || !(be > 0)) return 0;
  return Math.pow(p.s / be, 1 / (1 - p.alpha));
}

export function steadyStateY(p: SolowParams): number {
  return Math.pow(steadyStateK(p), p.alpha);
}

export function steadyStateC(p: SolowParams): number {
  return (1 - p.s) * steadyStateY(p);
}

/** Saving rate that maximises steady-state consumption: s = α. */
export function goldenRuleSaving(p: SolowParams): number {
  return p.alpha;
}

/** Speed of convergence near the steady state, λ = (1 − α)(n + g + δ). */
export function convergenceSpeed(p: SolowParams): number {
  return (1 - p.alpha) * breakEven(p);
}

export function halfLife(lambda: number): number {
  return lambda > 0 ? Math.log(2) / lambda : Infinity;
}

export function kDot(p: SolowParams, k: number): number {
  return p.s * Math.pow(Math.max(k, 0), p.alpha) - breakEven(p) * k;
}

/** One RK4 step of length dt for k. */
export function stepK(p: SolowParams, k: number, dt: number): number {
  const f = (x: number) => kDot(p, x);
  const a = f(k);
  const b = f(k + (dt / 2) * a);
  const c = f(k + (dt / 2) * b);
  const d = f(k + dt * c);
  return Math.max(0, k + (dt / 6) * (a + 2 * b + 2 * c + d));
}

export interface SolowRow {
  t: number;
  k: number;
  /** Output per effective worker. */
  y: number;
  /** Log of output per worker (includes technology). */
  logYPerWorker: number;
  /** Instantaneous growth of output per worker. */
  growth: number;
  consumption: number;
  s: number;
}

/**
 * Simulate from k0 for T years with step dt. `policy(t)` may change
 * parameters over time (e.g. a rise in saving at year 20).
 */
export function simulateSolow(base: SolowParams, k0: number, T: number, policy: (t: number) => Partial<SolowParams> = () => ({}), dt = 0.25): SolowRow[] {
  const rows: SolowRow[] = [];
  let k = k0;
  let logA = 0;
  const steps = Math.round(T / dt);
  for (let i = 0; i <= steps; i++) {
    const t = i * dt;
    const p = { ...base, ...policy(t) };
    const y = Math.pow(k, p.alpha);
    const gk = k > 0 ? kDot(p, k) / k : 0;
    rows.push({ t, k, y, logYPerWorker: logA + Math.log(Math.max(y, 1e-12)), growth: p.g + p.alpha * gk, consumption: (1 - p.s) * y, s: p.s });
    k = stepK(p, k, dt);
    logA += p.g * dt;
  }
  return rows;
}

/**
 * Mankiw, Romer and Weil (1992): steady-state log output per worker relative
 * to a reference country, given investment rates s and labour-force growth n
 * (g + δ assumed 0.05), and optionally human capital as a multiplier.
 */
export function mrwRelative(alpha: number, s: number, n: number, sRef: number, nRef: number, gPlusDelta = 0.05): number {
  const e = alpha / (1 - alpha);
  return e * (Math.log(s) - Math.log(sRef)) - e * (Math.log(n + gPlusDelta) - Math.log(nRef + gPlusDelta));
}
