/**
 * What happens to the best bundle as one thing changes. Sweeping income
 * traces the income-consumption path (and, read against income, the Engel
 * curve); sweeping the price of x traces the price-consumption path (and,
 * read against that price, the individual demand curve). Adding individual
 * demands sideways, quantity on quantity at each price, gives market demand.
 */

import type { Budget, Prices } from './budget';
import { bestBundle, cheapestBundle, type Bundle } from './choice';
import type { Preference } from './utility';

/** `n + 1` evenly spaced values from a to b. */
export function linspace(a: number, b: number, n: number): number[] {
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
}

/** Best bundles as the price of x runs through `pxs`, everything else fixed. */
export function priceConsumptionPath(pref: Preference, budget: Budget, pxs: number[]): Bundle[] {
  return pxs.map((px) => bestBundle(pref, { ...budget, px }));
}

/** Best bundles as income runs through `incomes`, prices fixed. */
export function incomeConsumptionPath(pref: Preference, prices: Prices, incomes: number[]): Bundle[] {
  return incomes.map((income) => bestBundle(pref, { ...prices, income }));
}

/** The Engel curve for x: pairs [income, quantity of x bought]. */
export function engelCurve(pref: Preference, prices: Prices, incomes: number[]): [number, number][] {
  return incomes.map((income) => [income, bestBundle(pref, { ...prices, income }).x]);
}

/** The individual (Marshallian) demand curve for x: pairs [px, quantity of x], income and py fixed. */
export function demandCurve(pref: Preference, budget: Budget, pxs: number[]): [number, number][] {
  return pxs.map((px) => [px, bestBundle(pref, { ...budget, px }).x]);
}

/**
 * The compensated (Hicksian) demand curve for x at utility u: pairs
 * [px, quantity], with income adjusted at each price to hold utility at u.
 * It only ever slopes down: it is the substitution effect alone.
 */
export function compensatedDemandCurve(pref: Preference, py: number, u: number, pxs: number[]): [number, number][] {
  return pxs.map((px) => [px, cheapestBundle(pref, { px, py }, u).x]);
}

export interface Buyer {
  pref: Preference;
  income: number;
  /** the price of the other good this buyer faces */
  py: number;
}

/** How much x one buyer wants at price px. */
function buyerQuantity(buyer: Buyer, px: number): number {
  return bestBundle(buyer.pref, { px, py: buyer.py, income: buyer.income }).x;
}

/** Market demand at price px: the horizontal sum of every buyer's quantity. */
export function marketQuantity(buyers: readonly Buyer[], px: number): number {
  return buyers.reduce((sum, b) => sum + buyerQuantity(b, px), 0);
}

/** The market demand curve: pairs [px, total quantity]. */
export function marketDemandCurve(buyers: readonly Buyer[], pxs: number[]): [number, number][] {
  return pxs.map((px) => [px, marketQuantity(buyers, px)]);
}

/** Price elasticity of demand (dx/dp)(p/x) at px, by a symmetric finite difference. */
export function priceElasticity(pref: Preference, budget: Budget, h = 1e-4): number {
  const { px } = budget;
  const up = bestBundle(pref, { ...budget, px: px * (1 + h) }).x;
  const down = bestBundle(pref, { ...budget, px: px * (1 - h) }).x;
  const x = bestBundle(pref, budget).x;
  return ((up - down) / (2 * h * px)) * (px / x);
}
