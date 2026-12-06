import { outputPerWorkerPPP, periodAverage, pwtCodes, pwtName, pwtValue, type PwtYear } from './pwt';
import { ols } from './regression';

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

/**
 * Why steady-state consumption falls when saving moves from base.s to s and
 * labour-force growth from base.n to n: saving past the golden rule, saving
 * less below it, or faster population growth. Null when consumption does not fall.
 */
export function consumptionFallCause(base: SolowParams, s: number, n: number): 'oversaving' | 'undersaving' | 'population' | null {
  const cOld = steadyStateC(base);
  if (!(steadyStateC({ ...base, s, n }) < cOld)) return null;
  if (steadyStateC({ ...base, s }) < cOld) return s > goldenRuleSaving(base) ? 'oversaving' : 'undersaving';
  return 'population';
}

/** Speed of convergence near the steady state, λ = (1 − α)(n + g + δ). */
export function convergenceSpeed(p: SolowParams): number {
  return (1 - p.alpha) * breakEven(p);
}

export function halfLife(lambda: number): number {
  return lambda > 0 ? Math.log(2) / lambda : Infinity;
}

function kDot(p: SolowParams, k: number): number {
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

export interface MrwObs {
  code: string;
  name: string;
  /** Average investment share of GDP over the period. */
  s: number;
  /** Average annual growth of employment over the period. */
  n: number;
  /** Human capital index at the end of the period. */
  h: number | null;
  /** log output per worker at the end of the period (chained PPPs). */
  logY: number;
}

/**
 * Countries for a Mankiw–Romer–Weil test on the Penn World Table: investment
 * averaged over [t0, t1), employment growth over the period, and output per
 * worker at t1.
 */
export function mrwSample(t0: PwtYear, t1: PwtYear): MrwObs[] {
  const T = t1 - t0;
  return pwtCodes().flatMap((code) => {
    const s = periodAverage(code, 'inv', t0, t1);
    const e0 = pwtValue(code, 'emp', t0);
    const e1 = pwtValue(code, 'emp', t1);
    const y = outputPerWorkerPPP(code, t1);
    if (s == null || !(s > 0) || e0 == null || e1 == null || !(e0 > 0) || !(e1 > 0) || y == null || T <= 0) return [];
    const n = Math.log(e1 / e0) / T;
    if (n + 0.05 <= 0) return [];
    return [{ code, name: pwtName(code), s, n, h: pwtValue(code, 'hc', t1), logY: Math.log(y) }];
  });
}

/**
 * MRW's restricted regression: log y = c + e·[ln s − ln(n + g + δ)] (+ ln h
 * when schooling is included, with coefficient fixed at 1). Returns the
 * implied capital share α = e / (1 + e) and the fit's R².
 */
export function fitMrwAlpha(sample: readonly MrwObs[], withSchooling: boolean, gPlusDelta = 0.05): { alpha: number; e: number; r2: number; n: number } | null {
  const used = sample.filter((o) => !withSchooling || o.h != null);
  const x = used.map((o) => Math.log(o.s) - Math.log(o.n + gPlusDelta));
  const y = used.map((o) => o.logY - (withSchooling ? Math.log(o.h as number) : 0));
  const fit = ols(y, [x]);
  if (!fit) return null;
  const e = fit.coef[1];
  return { alpha: e > 0 ? e / (1 + e) : 0, e, r2: fit.r2, n: used.length };
}
