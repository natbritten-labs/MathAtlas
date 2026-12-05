import { pwtTfpGrowth } from './accounting';
import { PWT_YEARS, type PwtYear } from './pwt';
import { ols } from './regression';
import type { Point } from './series';

/**
 * Growth in the long run: fitting a constant-growth trend, a semi-endogenous
 * growth model in which AI automates part of research, and climate damages.
 */

/** Fit log value = a + b·year over [from, to]; returns the growth rate e^b − 1 and the trend. */
export function trendFit(points: readonly Point[], from: number, to: number): { rate: number; at: (year: number) => number } | null {
  const pts = points.filter((p) => p.year >= from && p.year <= to);
  const fit = ols(pts.map((p) => Math.log(p.value)), [pts.map((p) => p.year)]);
  if (!fit) return null;
  const [a, b] = fit.coef;
  return { rate: Math.exp(b) - 1, at: (year: number) => Math.exp(a + b * year) };
}

/**
 * Research partly automated, in the spirit of Aghion, Jones and Jones (2019):
 *   Y = A K^α L^(1−α),  K' = sY − δK,
 *   A' = θ A^φ (K^β R^(1−β))^λ,  R = r L,  L grows at n.
 * β is the share of research tasks done by machines (capital). With β = 0 this
 * is Jones's semi-endogenous model; once machines can do enough of the work,
 * output feeds back into ideas and growth accelerates without bound.
 */
export interface AutomationParams {
  beta: number;
  phi: number;
  lambda: number;
  theta: number;
  alpha: number;
  s: number;
  delta: number;
  n: number;
  researchShare: number;
}

export const DEFAULT_AUTOMATION: AutomationParams = { beta: 0, phi: 0.5, lambda: 0.75, theta: 0.02, alpha: 0.35, s: 0.25, delta: 0.05, n: 0.005, researchShare: 0.02 };

export interface AutomationRow {
  t: number;
  growth: number;
  logY: number;
}

export function simulateAutomation(p: AutomationParams, T: number, dt = 0.1): { rows: AutomationRow[]; explodedAt: number | null } {
  // state in logs to avoid overflow
  let logA = 0;
  let logK = Math.log(3);
  let logL = 0;
  const rows: AutomationRow[] = [];
  const steps = Math.round(T / dt);
  let lastLogY = logA + p.alpha * logK + (1 - p.alpha) * logL;
  for (let i = 0; i <= steps; i++) {
    const t = i * dt;
    const logY = logA + p.alpha * logK + (1 - p.alpha) * logL;
    const growth = i === 0 ? 0 : (logY - lastLogY) / dt - p.n;
    lastLogY = logY;
    if (i % Math.round(1 / dt) === 0) rows.push({ t, growth, logY });
    if (!Number.isFinite(growth) || growth > 0.3) return { rows, explodedAt: t };
    const logR = Math.log(p.researchShare) + logL;
    const gA = p.theta * Math.exp((p.phi - 1) * logA + p.lambda * (p.beta * logK + (1 - p.beta) * logR));
    const gK = p.s * Math.exp(logY - logK) - p.delta;
    logA += gA * dt;
    logK += gK * dt;
    logL += p.n * dt;
  }
  return { rows, explodedAt: null };
}

/**
 * Where the automation model is heading. Along a balanced path capital grows
 * with output, g_K = g_A/(1 − α) + n, so ideas grow at a constant rate only if
 *   (φ − 1) + λβ/(1 − α) < 0,
 * and then g_A = λn / (1 − φ − λβ/(1 − α)). Otherwise the feedback from
 * output to research machines never weakens and growth eventually explodes,
 * even if it takes longer than any simulation window to get there.
 */
export function automationLongRun(p: AutomationParams): { explosive: boolean; growth: number | null } {
  const gap = 1 - p.phi - (p.lambda * p.beta) / (1 - p.alpha);
  if (gap <= 1e-9) return { explosive: true, growth: null };
  const gA = (p.lambda * p.n) / gap;
  return { explosive: false, growth: gA / (1 - p.alpha) };
}

/**
 * Climate damages to output. "level" uses the DICE-2016R damage function,
 * output lost = 0.236% × T² (Nordhaus 2017), applied as Y / (1 + 0.00236 T²).
 * "growth" lowers the growth rate by `growthHit` per °C of warming above the
 * start, a stand-in for the growth effects estimated by Dell, Jones and
 * Olken (2012) and Burke, Hsiang and Miguel (2015).
 */
export const DICE_A2 = 0.00236;

export interface ClimateParams {
  baseGrowth: number;
  /** Warming in 2100 above 2025, °C (rising linearly). */
  warming: number;
  /** Warming already reached in 2025, above pre-industrial. */
  warming2025: number;
  damage: 'level' | 'growth';
  /** Percentage points of growth lost per °C above 2025 (growth damages). */
  growthHit: number;
}

export interface ClimateRow {
  year: number;
  temperature: number;
  noDamage: number;
  withDamage: number;
}

export function climatePath(p: ClimateParams, from = 2025, to = 2100): ClimateRow[] {
  const rows: ClimateRow[] = [];
  let logNoDamage = 0;
  let logGrowthPath = 0;
  for (let year = from; year <= to; year++) {
    const extra = (p.warming * (year - from)) / (to - from);
    const temperature = p.warming2025 + extra;
    const noDamage = Math.exp(logNoDamage);
    let withDamage: number;
    if (p.damage === 'level') {
      const omega = (1 + DICE_A2 * p.warming2025 ** 2) / (1 + DICE_A2 * temperature ** 2);
      withDamage = noDamage * omega;
    } else {
      withDamage = Math.exp(logGrowthPath);
    }
    rows.push({ year, temperature, noDamage, withDamage });
    logNoDamage += Math.log(1 + p.baseGrowth);
    logGrowthPath += Math.log(Math.max(0.5, 1 + p.baseGrowth - (p.growthHit / 100) * extra));
  }
  return rows;
}

/** Average annual TFP growth (rtfpna, log points) between consecutive PWT benchmark years. */
export function tfpByPeriod(code: string): { from: PwtYear; to: PwtYear; growth: number }[] {
  const out: { from: PwtYear; to: PwtYear; growth: number }[] = [];
  for (let i = 0; i < PWT_YEARS.length - 1; i++) {
    const a = PWT_YEARS[i];
    const b = PWT_YEARS[i + 1];
    const g = pwtTfpGrowth(code, a, b);
    if (g != null) out.push({ from: a, to: b, growth: g });
  }
  return out;
}
