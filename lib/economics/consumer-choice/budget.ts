/**
 * Budget sets for two goods. Throughout the module x is the good on the
 * horizontal axis and y the good on the vertical axis; prices are per unit
 * and income is what the buyer can spend in the period.
 */

export interface Prices {
  px: number;
  py: number;
}

export interface Budget extends Prices {
  income: number;
}

/** What the bundle (x, y) costs at these prices. */
export function cost({ px, py }: Prices, x: number, y: number): number {
  return px * x + py * y;
}

/** The most of each good the budget buys if it is spent on that good alone. */
export function intercepts({ px, py, income }: Budget): { x: number; y: number } {
  return { x: income / px, y: income / py };
}

/**
 * Slope of the budget line, −px / py: how many units of y the market makes
 * you give up for one more unit of x.
 */
export function budgetSlope({ px, py }: Prices): number {
  return -px / py;
}

/** Height of the budget line above x: the y you can still buy after x. */
export function budgetY({ px, py, income }: Budget, x: number): number {
  return (income - px * x) / py;
}

export type Affordability = 'inside' | 'on' | 'outside';

/**
 * Whether a bundle is affordable with money left over, spends the budget
 * exactly (within `tol` as a fraction of income), or costs too much.
 */
export function affordability(budget: Budget, x: number, y: number, tol = 0.01): Affordability {
  const gap = cost(budget, x, y) - budget.income;
  if (Math.abs(gap) <= tol * budget.income) return 'on';
  return gap < 0 ? 'inside' : 'outside';
}

/** Area of the (linear) affordable triangle, I² / (2 px py). */
export function affordableArea({ px, py, income }: Budget): number {
  return (income * income) / (2 * px * py);
}

/**
 * The outer edge of the budget set when the buyer also holds a gift card
 * worth `voucher` that can only be spent on y. Starting from the top, the
 * frontier runs down the ordinary line shifted out by the card, then drops
 * straight down at x = income / px, where the cash runs out.
 */
export function giftCardFrontier({ px, py, income }: Budget, voucher: number): [number, number][] {
  return [
    [0, (income + voucher) / py],
    [income / px, voucher / py],
    [income / px, 0],
  ];
}

/**
 * The outer edge of the budget set when x costs px for the first `threshold`
 * units and px·(1 − discount) for every unit after that (a loyalty card).
 * The frontier bends outward at the threshold, so the set is not convex.
 */
export function quantityDiscountFrontier(
  { px, py, income }: Budget,
  threshold: number,
  discount: number
): [number, number][] {
  if (income <= px * threshold) {
    return [
      [0, income / py],
      [income / px, 0],
    ];
  }
  const left = income - px * threshold;
  return [
    [0, income / py],
    [threshold, left / py],
    [threshold + left / (px * (1 - discount)), 0],
  ];
}

/** Area under a frontier polyline that starts on the y-axis and ends on the x-axis (trapezoid rule, exact for polylines). */
export function areaUnder(frontier: [number, number][]): number {
  let area = 0;
  for (let i = 1; i < frontier.length; i++) {
    const [x0, y0] = frontier[i - 1];
    const [x1, y1] = frontier[i];
    area += ((x1 - x0) * (y0 + y1)) / 2;
  }
  return area;
}
