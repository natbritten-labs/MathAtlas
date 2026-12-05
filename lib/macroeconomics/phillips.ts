/**
 * The Phillips curve: annual US unemployment and inflation, the
 * accelerationist logic of Friedman and Phelps, and what happens to the
 * curve once expectations are taken into account.
 */

import { NATURAL_UNEMPLOYMENT_Q } from './data/national-accounts';
import { CPI_M } from './data/prices';
import { UNEMPLOYMENT_M } from './data/labour';
import { annualAverage, ols, valueAt, type Fit } from './series';

export interface PhillipsPoint {
  year: number;
  /** Annual-average unemployment rate, percent. */
  u: number;
  /** December-to-December CPI inflation, percent. */
  pi: number;
  /** CBO noncyclical unemployment rate, annual average, percent. */
  uStar: number;
}

const U_A = annualAverage(UNEMPLOYMENT_M);
const USTAR_A = annualAverage(NATURAL_UNEMPLOYMENT_Q);

/** December CPI each year (November if December is missing). */
function decemberCpi(year: number): number | null {
  return valueAt(CPI_M, year + 11 / 12) ?? valueAt(CPI_M, year + 10 / 12);
}

/** One point per year from 1949. */
export function phillipsPoints(): PhillipsPoint[] {
  const out: PhillipsPoint[] = [];
  for (let y = 1949; y < 2100; y++) {
    const c1 = decemberCpi(y);
    const c0 = decemberCpi(y - 1);
    const u = valueAt(U_A, y);
    const uStar = valueAt(USTAR_A, y);
    if (c1 === null || c0 === null || u === null || uStar === null) {
      if (y > 2000) break;
      continue;
    }
    out.push({ year: y, u, pi: (c1 / c0 - 1) * 100, uStar });
  }
  return out;
}

/** Fit inflation on unemployment over years in [from, to]. */
export function fitPhillips(pts: readonly PhillipsPoint[], from: number, to: number): Fit {
  const sel = pts.filter((p) => p.year >= from && p.year <= to);
  return ols(
    sel.map((p) => p.u),
    sel.map((p) => p.pi)
  );
}

/**
 * Expected inflation as a blend of last year's inflation (weight λ) and a
 * fixed anchor (weight 1 − λ). λ = 1 is the purely backward-looking
 * expectations of the 1970s; λ = 0 is fully anchored at the target.
 */
export function expectedInflation(prevPi: number, lambda: number, anchor: number): number {
  return lambda * prevPi + (1 - lambda) * anchor;
}

export interface AugmentedFit extends Fit {
  /** Points used: the unemployment gap and inflation minus expected inflation. */
  points: { year: number; gap: number; surprise: number }[];
}

/**
 * The expectations-augmented Phillips curve: regress π − πᵉ on the
 * unemployment gap u − u*, with expectations formed with weight λ on last
 * year's inflation and 1 − λ on an anchor of `anchor` percent.
 */
export function fitAugmented(pts: readonly PhillipsPoint[], from: number, to: number, lambda: number, anchor = 2): AugmentedFit {
  const points: AugmentedFit['points'] = [];
  for (let k = 1; k < pts.length; k++) {
    const p = pts[k];
    if (p.year < from || p.year > to) continue;
    const pe = expectedInflation(pts[k - 1].pi, lambda, anchor);
    points.push({ year: p.year, gap: p.u - p.uStar, surprise: p.pi - pe });
  }
  const fit = ols(
    points.map((q) => q.gap),
    points.map((q) => q.surprise)
  );
  return { ...fit, points };
}

export interface AcceleratorSettings {
  /** The natural rate of unemployment, percent. */
  uStar: number;
  /** The unemployment rate the government insists on, percent. */
  uTarget: number;
  /** Slope: points of inflation per point of unemployment gap. */
  kappa: number;
  /** Weight on last year's inflation in expectations (1 = adaptive, 0 = anchored). */
  lambda: number;
  /** The anchor for the anchored part of expectations, percent. */
  anchor: number;
  /** Starting inflation, percent. */
  pi0: number;
  /** Year in which policy starts holding unemployment at the target. */
  startYear: number;
}

/**
 * Friedman and Phelps's thought experiment. Each year
 *   π = πᵉ − κ(u − u*),  πᵉ = λ·π(last year) + (1 − λ)·anchor.
 * Before `startYear` unemployment sits at u*; after it, policy holds it at
 * the target. With λ = 1 inflation rises by κ(u* − u) every year without
 * limit; with λ < 1 it levels off.
 */
export function acceleratorPath(s: AcceleratorSettings, years: number) {
  const u: number[] = [];
  const pi: number[] = [];
  const pe: number[] = [];
  let prev = s.pi0;
  for (let t = 0; t < years; t++) {
    const ut = t < s.startYear ? s.uStar : s.uTarget;
    const e = expectedInflation(prev, s.lambda, s.anchor);
    const p = Math.max(-50, Math.min(500, e - s.kappa * (ut - s.uStar)));
    u.push(ut);
    pi.push(p);
    pe.push(e);
    prev = p;
  }
  return { u, pi, pe };
}

/** Where inflation settles when λ < 1: anchor + κ(u* − u)/(1 − λ). Infinite when λ = 1 and u ≠ u*. */
export function acceleratorLimit(s: AcceleratorSettings): number {
  const push = s.kappa * (s.uStar - s.uTarget);
  if (s.lambda >= 1 - 1e-9) return push === 0 ? s.pi0 : push > 0 ? Infinity : -Infinity;
  return s.anchor + push / (1 - s.lambda);
}
