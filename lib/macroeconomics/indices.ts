/**
 * Price indexes: rebasing, the Laspeyres, Paasche and Fisher formulas,
 * chaining, a basket index built from real CPI item prices, and the
 * substitution bias of a fixed basket.
 */

import { CPI_ALL_ITEMS_A, CPI_ITEMS, CPI_ITEM_YEARS } from './data/prices';
import type { Series } from './series';

/** Rescale a series so that its value at observation `baseIndex` is 100. */
export function rebase(s: Series, baseIndex: number): Series {
  const b = s.values[baseIndex];
  if (b === null || b === undefined || b === 0) return { ...s, values: s.values.map(() => null) };
  return { ...s, values: s.values.map((v) => (v === null ? null : (100 * v) / b)) };
}

const dot = (a: readonly number[], b: readonly number[]) => a.reduce((s, x, i) => s + x * (b[i] ?? 0), 0);

/** Laspeyres: the cost of the base-period basket at new prices relative to old. */
export function laspeyres(p0: readonly number[], p1: readonly number[], q0: readonly number[]): number {
  const d = dot(p0, q0);
  return d > 0 ? dot(p1, q0) / d : NaN;
}

/** Paasche: the cost of the current basket at new prices relative to old. */
export function paasche(p0: readonly number[], p1: readonly number[], q1: readonly number[]): number {
  const d = dot(p0, q1);
  return d > 0 ? dot(p1, q1) / d : NaN;
}

/** Fisher ideal index: the geometric mean of Laspeyres and Paasche. */
export function fisher(p0: readonly number[], p1: readonly number[], q0: readonly number[], q1: readonly number[]): number {
  return Math.sqrt(laspeyres(p0, p1, q0) * paasche(p0, p1, q1));
}

/**
 * Quantities bought by a consumer with CES preferences: spending `income` at
 * `prices`, with base-period expenditure shares `shares` (at prices of 1) and
 * elasticity of substitution `sigma` (0: fixed proportions; 1: fixed
 * spending shares; large: switches freely to whatever is cheap).
 */
export function cesQuantities(prices: readonly number[], shares: readonly number[], sigma: number, income: number): number[] {
  const s = Math.max(0, sigma);
  if (Math.abs(s - 1) < 1e-6) return prices.map((p, i) => (shares[i] * income) / p);
  // U = (Σ a_i^{1/σ} x_i^{(σ−1)/σ})^{σ/(σ−1)} gives x_i = a_i p_i^{−σ} · I / Σ_j a_j p_j^{1−σ}
  const denom = prices.reduce((acc, p, j) => acc + shares[j] * Math.pow(p, 1 - s), 0);
  return prices.map((p, i) => (shares[i] * Math.pow(p, -s) * income) / denom);
}

/** The exact cost-of-living index for CES preferences: what income keeps utility fixed, relative to base. */
export function cesCostOfLiving(prices: readonly number[], shares: readonly number[], sigma: number): number {
  const s = Math.max(0, sigma);
  const total = shares.reduce((acc, a) => acc + a, 0) || 1;
  if (Math.abs(s - 1) < 1e-6) return Math.exp(prices.reduce((acc, p, i) => acc + (shares[i] / total) * Math.log(p), 0));
  if (s < 1e-6) return dot(prices, shares) / total;
  const sum = prices.reduce((acc, p, i) => acc + shares[i] * Math.pow(p, 1 - s), 0);
  const base = shares.reduce((acc, a) => acc + a, 0);
  return Math.pow(sum / base, 1 / (1 - s));
}

export interface SubstitutionPath {
  laspeyres: number[];
  paasche: number[];
  chainedFisher: number[];
  trueCost: number[];
}

/**
 * Follow a CES consumer as relative prices drift period by period, and
 * compare a fixed-basket index, a fixed current-basket index, a chained
 * Fisher index and the true cost of living. `pricePath[t]` is the price
 * vector in period t (period 0 should be all ones).
 */
export function substitutionPath(pricePath: readonly (readonly number[])[], shares: readonly number[], sigma: number): SubstitutionPath {
  const q = pricePath.map((p) => cesQuantities(p, shares, sigma, 1));
  const out: SubstitutionPath = { laspeyres: [], paasche: [], chainedFisher: [], trueCost: [] };
  let chain = 1;
  pricePath.forEach((p, t) => {
    out.laspeyres.push(100 * laspeyres(pricePath[0], p, q[0]));
    out.paasche.push(100 * paasche(pricePath[0], p, q[t]));
    if (t > 0) chain *= fisher(pricePath[t - 1], p, q[t - 1], q[t]);
    out.chainedFisher.push(100 * chain);
    out.trueCost.push((100 * cesCostOfLiving(p, shares, sigma)) / cesCostOfLiving(pricePath[0], shares, sigma));
  });
  return out;
}

export type CpiItemKey = (typeof CPI_ITEMS)[number]['key'];

/** Years covered by the CPI item data. */
export const BASKET_YEARS: number[] = Array.from(
  { length: CPI_ITEM_YEARS.last - CPI_ITEM_YEARS.first + 1 },
  (_, i) => CPI_ITEM_YEARS.first + i
);

/** Price of each CPI item relative to the first year (1 = unchanged). */
export function itemRelatives(key: CpiItemKey): number[] {
  const item = CPI_ITEMS.find((it) => it.key === key);
  if (!item) return BASKET_YEARS.map(() => 1);
  const v0 = item.values[0];
  return item.values.map((v) => v / v0);
}

/**
 * A fixed-weight (Laspeyres) price index for a basket of CPI items, as the
 * BLS builds the CPI: each item's price relative is weighted by its share of
 * the basket's spending in the base year. Weights need not sum to 1; they
 * are normalised. Returns the index (base year = 100) for every year.
 */
export function basketIndex(weights: Partial<Record<CpiItemKey, number>>): number[] {
  const entries = Object.entries(weights).filter(([, w]) => (w ?? 0) > 0) as [CpiItemKey, number][];
  const total = entries.reduce((s, [, w]) => s + w, 0);
  if (total <= 0) return BASKET_YEARS.map(() => 100);
  const rel = entries.map(([k, w]) => [itemRelatives(k), w / total] as const);
  return BASKET_YEARS.map((_, t) => 100 * rel.reduce((s, [r, w]) => s + w * r[t], 0));
}

/** The official CPI-U over the same years, rebased to the first year = 100. */
export function officialCpiIndex(): number[] {
  return CPI_ALL_ITEMS_A.map((v) => (100 * v) / CPI_ALL_ITEMS_A[0]);
}

/** Average annual rate (percent) implied by an index path from its first to its last value. */
export function averageAnnualRate(index: readonly number[]): number {
  const n = index.length - 1;
  if (n < 1 || index[0] <= 0 || index[n] <= 0) return 0;
  return (Math.pow(index[n] / index[0], 1 / n) - 1) * 100;
}
