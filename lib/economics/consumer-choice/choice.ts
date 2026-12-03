/**
 * The buyer's problem and its mirror image. Marshallian demand picks the
 * best bundle the budget affords; Hicksian (compensated) demand picks the
 * cheapest bundle that reaches a given utility. They meet in the duality
 * h(p, u) = x(p, e(p, u)): the cheapest way to reach u is what a buyer with
 * exactly the income e(p, u) would choose. The Hicks and Slutsky
 * decompositions of a price change are built from the two.
 */

import { cost, type Budget, type Prices } from './budget';
import { utility, type Preference } from './utility';

type Solution = 'interior' | 'x-only' | 'y-only' | 'kink' | 'tie';

export interface Bundle {
  x: number;
  y: number;
  utility: number;
  /** how the optimum sits: a tangency, a corner on one axis, a kink, or a tie along the line */
  solution: Solution;
}

function bundle(pref: Preference, x: number, y: number, solution: Solution): Bundle {
  return { x, y, utility: utility(pref, x, y), solution };
}

/**
 * Marshallian demand: the affordable bundle with the highest utility, in
 * closed form for every preference in the module. For perfect substitutes at
 * equal bang per buck every bundle on the line is best; the midpoint is
 * returned and marked as a tie.
 */
export function bestBundle(pref: Preference, budget: Budget): Bundle {
  const { px, py, income } = budget;
  switch (pref.kind) {
    case 'cobb-douglas':
      return bundle(pref, (pref.a * income) / px, ((1 - pref.a) * income) / py, 'interior');
    case 'substitutes': {
      const bx = pref.a / px;
      const by = pref.b / py;
      if (Math.abs(bx - by) < 1e-12 * Math.max(bx, by)) return bundle(pref, income / (2 * px), income / (2 * py), 'tie');
      return bx > by ? bundle(pref, income / px, 0, 'x-only') : bundle(pref, 0, income / py, 'y-only');
    }
    case 'complements': {
      const t = income / (pref.a * px + pref.b * py);
      return bundle(pref, pref.a * t, pref.b * t, 'kink');
    }
    case 'quasilinear': {
      // MRS = a / (2√x) = px / py
      const x = Math.pow((pref.a * py) / (2 * px), 2);
      if (px * x >= income) return bundle(pref, income / px, 0, 'x-only');
      return bundle(pref, x, (income - px * x) / py, 'interior');
    }
    case 'ces': {
      const s = pref.sigma;
      const wx = Math.pow(pref.a, s) * Math.pow(px, 1 - s);
      const wy = Math.pow(1 - pref.a, s) * Math.pow(py, 1 - s);
      const share = wx / (wx + wy);
      return bundle(pref, (share * income) / px, ((1 - share) * income) / py, 'interior');
    }
    case 'subsistence': {
      // MRS = E / (1 + E) with E = e^(−s(T − C)) and T = x + y the calories eaten.
      // Tangency fixes T; the budget then fixes the split between rice and meat.
      const r = px / py;
      if (r >= 1) return bundle(pref, 0, income / py, 'y-only');
      const T = subsistenceCalories(pref, r);
      const x = (py * T - income) / (py - px);
      const y = T - x;
      if (y <= 0) return bundle(pref, income / px, 0, 'x-only');
      if (x <= 0) return bundle(pref, 0, income / py, 'y-only');
      return bundle(pref, x, y, 'interior');
    }
  }
}

/** Calories eaten at an interior optimum of the subsistence utility, T = C + ln((1 − r)/r) / s with r = px / py. */
function subsistenceCalories(pref: Extract<Preference, { kind: 'subsistence' }>, r: number): number {
  return pref.calories + Math.log((1 - r) / r) / pref.strength;
}

/**
 * Marshallian demand by brute force: golden-section search for the highest
 * utility along the budget line. Utility is unimodal along a line for convex
 * preferences, so this finds the optimum; it checks the closed forms.
 */
export function bestBundleNumeric(pref: Preference, budget: Budget, iterations = 120): Bundle {
  const { px, py, income } = budget;
  const at = (t: number): [number, number] => [(t * income) / px, ((1 - t) * income) / py];
  const f = (t: number) => utility(pref, ...at(t));
  const g = (Math.sqrt(5) - 1) / 2;
  let a = 0;
  let b = 1;
  let c = b - g * (b - a);
  let d = a + g * (b - a);
  let fc = f(c);
  let fd = f(d);
  for (let i = 0; i < iterations; i++) {
    if (fc < fd) {
      a = c;
      c = d;
      fc = fd;
      d = a + g * (b - a);
      fd = f(d);
    } else {
      b = d;
      d = c;
      fd = fc;
      c = b - g * (b - a);
      fc = f(c);
    }
  }
  let t = (a + b) / 2;
  // the ends are candidates too (corner solutions)
  if (f(0) > f(t)) t = 0;
  if (f(1) > f(t)) t = 1;
  const [x, y] = at(t);
  return bundle(pref, x, y, t === 0 ? 'y-only' : t === 1 ? 'x-only' : 'interior');
}

/** Indirect utility V(p, I): the utility of the best affordable bundle. */
export function indirectUtility(pref: Preference, budget: Budget): number {
  return bestBundle(pref, budget).utility;
}

/**
 * Hicksian (compensated) demand: the cheapest bundle reaching utility u at
 * these prices. Closed forms where they are short; otherwise duality, finding
 * the income whose best bundle just reaches u by bisection.
 */
export function cheapestBundle(pref: Preference, prices: Prices, u: number): Bundle {
  const { px, py } = prices;
  switch (pref.kind) {
    case 'cobb-douglas': {
      // tangency: y / x = k with k = ((1 − a) / a)(px / py)
      const k = ((1 - pref.a) / pref.a) * (px / py);
      const x = u * Math.pow(k, -(1 - pref.a));
      return bundle(pref, x, k * x, 'interior');
    }
    case 'substitutes': {
      const cx = px / pref.a;
      const cy = py / pref.b;
      if (Math.abs(cx - cy) < 1e-12 * Math.max(cx, cy)) return bundle(pref, u / (2 * pref.a), u / (2 * pref.b), 'tie');
      return cx < cy ? bundle(pref, u / pref.a, 0, 'x-only') : bundle(pref, 0, u / pref.b, 'y-only');
    }
    case 'complements':
      return bundle(pref, pref.a * u, pref.b * u, 'kink');
    case 'quasilinear': {
      const x = Math.pow((pref.a * py) / (2 * px), 2);
      const y = u - pref.a * Math.sqrt(x);
      if (y < 0) return bundle(pref, Math.pow(u / pref.a, 2), 0, 'x-only');
      return bundle(pref, x, y, 'interior');
    }
    default:
      return bestBundle(pref, { ...prices, income: expenditure(pref, prices, u) });
  }
}

/** The expenditure function e(p, u): the least money that reaches utility u. */
export function expenditure(pref: Preference, prices: Prices, u: number): number {
  switch (pref.kind) {
    case 'cobb-douglas':
    case 'substitutes':
    case 'complements':
    case 'quasilinear': {
      const b = cheapestBundle(pref, prices, u);
      return cost(prices, b.x, b.y);
    }
    default: {
      const V = (income: number) => indirectUtility(pref, { ...prices, income });
      let lo = 0;
      let hi = 1;
      while (V(hi) < u && hi < 1e12) hi *= 2;
      for (let i = 0; i < 100; i++) {
        const mid = (lo + hi) / 2;
        if (V(mid) < u) lo = mid;
        else hi = mid;
      }
      return (lo + hi) / 2;
    }
  }
}

export type Compensation = 'hicks' | 'slutsky';

export interface Decomposition {
  /** A: the best bundle before the price change */
  before: Bundle;
  /** B: the best bundle at the new prices with compensated income */
  compensated: Bundle;
  /** C: the best bundle after the price change */
  after: Bundle;
  /** income that makes the new prices leave the buyer as well off as before (Hicks) or able to buy A (Slutsky) */
  compensatingIncome: number;
  /** B.x − A.x: the response to relative prices alone */
  substitution: number;
  /** C.x − B.x: the response to the change in purchasing power */
  income: number;
  /** C.x − A.x = substitution + income */
  total: number;
}

/**
 * Split the response of x to a change in its price from budget.px to newPx.
 * Hicks compensation keeps the buyer on the original indifference curve;
 * Slutsky compensation gives back just enough income to buy the original
 * bundle. The two agree for small price changes.
 */
export function decomposePriceChange(
  pref: Preference,
  budget: Budget,
  newPx: number,
  method: Compensation = 'hicks'
): Decomposition {
  const before = bestBundle(pref, budget);
  const after = bestBundle(pref, { ...budget, px: newPx });
  const newPrices = { px: newPx, py: budget.py };
  let compensated: Bundle;
  let compensatingIncome: number;
  if (method === 'hicks') {
    compensated = cheapestBundle(pref, newPrices, before.utility);
    compensatingIncome = cost(newPrices, compensated.x, compensated.y);
  } else {
    compensatingIncome = budget.income + (newPx - budget.px) * before.x;
    compensated = bestBundle(pref, { ...newPrices, income: compensatingIncome });
  }
  return {
    before,
    compensated,
    after,
    compensatingIncome,
    substitution: compensated.x - before.x,
    income: after.x - compensated.x,
    total: after.x - before.x,
  };
}

export type GoodType = 'normal' | 'inferior' | 'giffen';

/**
 * Classify x at this budget: normal if demand rises with income, inferior if
 * it falls, and Giffen if it is so inferior that demand rises with its own
 * price. Uses small finite differences.
 */
export function classifyGood(pref: Preference, budget: Budget): GoodType {
  const h = 1e-4;
  const x0 = bestBundle(pref, budget).x;
  const dI = bestBundle(pref, { ...budget, income: budget.income * (1 + h) }).x - x0;
  const dP = bestBundle(pref, { ...budget, px: budget.px * (1 + h) }).x - x0;
  if (dP > 1e-12) return 'giffen';
  return dI < -1e-12 ? 'inferior' : 'normal';
}
