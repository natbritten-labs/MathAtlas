/**
 * Bonds: price and yield, duration, convexity and the yield curve. Face value is 100, coupons are
 * paid twice a year (as US Treasuries do) and yields are quoted the same way: a yield of 0.05 is
 * 2.5% every six months.
 */
import { CURVE_TENORS, YIELD_CURVES } from './data/yield-curve';

export interface Bond {
  /** Annual coupon rate, as a decimal of face value. */
  coupon: number;
  /** Years to maturity, a whole number of half-years. */
  years: number;
}

export const FACE = 100;

/** [time in years, payment] for every payment on 100 of face value. */
export function bondFlows({ coupon, years }: Bond): [number, number][] {
  const n = Math.max(1, Math.round(years * 2));
  return Array.from({ length: n }, (_, i) => [(i + 1) / 2, (FACE * coupon) / 2 + (i === n - 1 ? FACE : 0)] as [number, number]);
}

/** Discount factor at a semi-annually compounded yield. */
const df = (y: number, t: number) => Math.pow(1 + y / 2, -2 * t);

export function bondPrice(bond: Bond, y: number): number {
  return bondFlows(bond).reduce((s, [t, c]) => s + c * df(y, t), 0);
}

/** The yield at which the bond is worth `price`; null when no yield in (−50%, 200%) does it. */
export function bondYield(bond: Bond, price: number): number | null {
  let lo = -0.5;
  let hi = 2;
  if (!(price > 0) || price > bondPrice(bond, lo) || price < bondPrice(bond, hi)) return null;
  for (let k = 0; k < 80; k++) {
    const mid = (lo + hi) / 2;
    if (bondPrice(bond, mid) > price) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Macaulay duration: the average time of the payments, weighted by present value, in years. */
export function macaulayDuration(bond: Bond, y: number): number {
  const p = bondPrice(bond, y);
  return bondFlows(bond).reduce((s, [t, c]) => s + t * c * df(y, t), 0) / p;
}

/** Modified duration: the fractional fall in price per unit rise in yield. */
export function modifiedDuration(bond: Bond, y: number): number {
  return macaulayDuration(bond, y) / (1 + y / 2);
}

/** Convexity: the second derivative of price with respect to yield, divided by price. */
export function convexity(bond: Bond, y: number): number {
  const p = bondPrice(bond, y);
  return bondFlows(bond).reduce((s, [t, c]) => s + c * t * (t + 0.5) * Math.pow(1 + y / 2, -2 * t - 2), 0) / p;
}

/** Price change estimated from duration alone, or duration and convexity, as a fraction. */
export function estimatedChange(bond: Bond, y: number, dy: number, withConvexity: boolean): number {
  return -modifiedDuration(bond, y) * dy + (withConvexity ? 0.5 * convexity(bond, y) * dy * dy : 0);
}

/**
 * Wealth after `t` years from holding the bond and reinvesting its coupons, when the yield moves
 * from y0 to y1 straight after purchase: everything paid is carried forward, and what is still to
 * come is discounted back, all at y1.
 */
export function horizonValue(bond: Bond, y1: number, t: number): number {
  return bondPrice(bond, y1) * Math.pow(1 + y1 / 2, 2 * t);
}

/** Return over one year on a bond bought at par at yield y0 and repriced at y1 a year later. */
export function parBondReturn(y0: number, y1: number, years: number): number {
  return bondPrice({ coupon: y0, years: years - 1 }, y1) / FACE + y0 - 1;
}

export interface CurveMonth {
  date: string;
  /** Decimal year. */
  t: number;
  /** [maturity in years, yield in percent], missing maturities left out. */
  points: [number, number][];
}

export const CURVE_MONTHS: readonly CurveMonth[] = YIELD_CURVES.map(([date, ...ys]) => ({
  date,
  t: +date.slice(0, 4) + (+date.slice(5, 7) - 1) / 12 + (+date.slice(8, 10) - 1) / 365,
  points: CURVE_TENORS.flatMap((tenor, i) => {
    const v = ys[i];
    return v === null || v === undefined ? [] : [[tenor, v] as [number, number]];
  }),
}));

/** Yield at a tenor in a month's curve, or null. */
export function tenorYield(m: CurveMonth, tenor: number): number | null {
  return m.points.find(([x]) => x === tenor)?.[1] ?? null;
}

/** 10-year less 3-month yield, in percentage points: negative when the curve is inverted. */
export function slopeSeries(): [number, number][] {
  return CURVE_MONTHS.map((m) => [m.t, tenorYield(m, 10)! - tenorYield(m, 0.25)!]);
}

/**
 * The rate for lending between years a and b that is already locked in by today's zero-coupon
 * yields for a and b (compounded once a year).
 */
export function forwardRate(za: number, a: number, zb: number, b: number): number {
  return Math.pow(Math.pow(1 + zb, b) / Math.pow(1 + za, a), 1 / (b - a)) - 1;
}
