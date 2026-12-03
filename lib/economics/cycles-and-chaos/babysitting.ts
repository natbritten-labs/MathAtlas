import { makeRng, shuffle, type Rng } from '../emergent-economies/stats';

/**
 * The Capitol Hill babysitting co-op as a small agent model. Households
 * pay for an evening of babysitting with coupons and earn coupons by sitting
 * for others; the number of coupons in the club is fixed by the club. Each
 * household would like to hold a reserve of `target` evenings’ worth of
 * coupons. Every week a household below its target leans toward sitting
 * (earning), one above it leans toward going out (spending), and one at it
 * is as likely to do either. An evening out only happens when someone who
 * wants to go out is matched with someone willing to sit.
 *
 * When coupons are scarce relative to the reserves people want, everyone
 * tries to sit and nobody goes out: a recession, though nothing real has
 * changed. When coupons are plentiful the reverse happens: everyone wants a
 * night out and sitters are hard to find, which with a floating price shows
 * up as inflation. The rules are a stylised reading of Sweeney and Sweeney
 * (1977), not their numbers.
 */

export interface CoopParams {
  /** evenings’ worth of coupons each household would like to hold */
  target: number;
  /** let the price of an evening (in coupons) rise when sitters are scarce and fall when they are plentiful */
  floatPrice: boolean;
}

export const COOP_DEFAULTS: CoopParams = { target: 4, floatPrice: false };

/** Chance of wanting to go out, or to sit, when a household holds exactly its target. */
const BASE = 0.4;

export interface CoopWeek {
  /** pairs of [household going out, household sitting] */
  pairs: [number, number][];
  /** everyone who wanted a night out, and everyone who offered to sit, matched or not */
  goers: number[];
  sitters: number[];
  wantOut: number;
  wantSit: number;
  outings: number;
  price: number;
}

export interface Coop {
  /** coupons held by each household */
  wallets: Float64Array;
  /** coupons per evening */
  price: number;
  week: number;
  rng: Rng;
  history: CoopWeek[];
}

export function createCoop(households: number, couponsEach: number, seed = 1): Coop {
  return { wallets: new Float64Array(households).fill(couponsEach), price: 1, week: 0, rng: makeRng(seed), history: [] };
}

export function totalCoupons(coop: Coop): number {
  let s = 0;
  for (const w of coop.wallets) s += w;
  return s;
}

/**
 * How a household leans, from −1 (only wants to sit) to +1 (only wants to go
 * out), given its coupons, the price of an evening and its target reserve.
 */
export function lean(coupons: number, price: number, target: number): number {
  const evenings = coupons / price;
  return Math.max(-1, Math.min(1, (evenings - target) / target));
}

/** The probabilities of wanting to go out and of offering to sit, for a given lean. */
export function intentions(leaning: number): { out: number; sit: number } {
  return { out: BASE * (1 + leaning), sit: BASE * (1 - leaning) };
}

/** One week: households decide, goers and sitters are paired at random, and coupons change hands. */
export function coopWeek(coop: Coop, params: CoopParams): CoopWeek {
  const { wallets, rng } = coop;
  const n = wallets.length;
  const goers: number[] = [];
  const sitters: number[] = [];
  for (let i = 0; i < n; i++) {
    const { out, sit } = intentions(lean(wallets[i], coop.price, params.target));
    const u = rng.next();
    if (u < out && wallets[i] >= coop.price - 1e-9) goers.push(i);
    else if (u >= out && u < out + sit) sitters.push(i);
  }
  shuffle(goers, rng);
  shuffle(sitters, rng);
  const outings = Math.min(goers.length, sitters.length);
  const pairs: [number, number][] = [];
  for (let k = 0; k < outings; k++) {
    const g = goers[k];
    const s = sitters[k];
    wallets[g] -= coop.price;
    wallets[s] += coop.price;
    pairs.push([g, s]);
  }
  const week: CoopWeek = { pairs, goers, sitters, wantOut: goers.length, wantSit: sitters.length, outings, price: coop.price };
  if (params.floatPrice) {
    // the price of an evening moves with the imbalance between goers and sitters
    const gap = (goers.length - sitters.length) / Math.max(1, goers.length + sitters.length);
    coop.price = Math.max(0.05, Math.min(50, coop.price * Math.exp(0.25 * gap)));
  }
  coop.history.push(week);
  coop.week++;
  return week;
}

/**
 * Change the coupon supply to `couponsEach` per household on average, by
 * handing out or withdrawing whole coupons one household at a time (never
 * taking anyone below zero).
 */
export function setCouponSupply(coop: Coop, couponsEach: number) {
  const n = coop.wallets.length;
  let gap = Math.round(couponsEach * n - totalCoupons(coop));
  let i = coop.week % n;
  let guard = 0;
  while (gap !== 0 && guard < 100 * n) {
    if (gap > 0) {
      coop.wallets[i] += 1;
      gap--;
    } else if (coop.wallets[i] >= 1) {
      coop.wallets[i] -= 1;
      gap++;
    }
    i = (i + 1) % n;
    guard++;
  }
}

/**
 * Average weekly outings per household in the long run for a given coupon
 * supply (the hump-shaped curve of activity against money), and the
 * average price of an evening in coupons.
 */
export function longRun(couponsEach: number, params: CoopParams, { households = 60, weeks = 300, burnIn = 100, seed = 7 } = {}): { outings: number; price: number } {
  const coop = createCoop(households, couponsEach, seed);
  let outings = 0;
  let price = 0;
  for (let t = 0; t < weeks; t++) {
    const w = coopWeek(coop, params);
    if (t >= burnIn) {
      outings += w.outings;
      price += w.price;
    }
  }
  const n = weeks - burnIn;
  return { outings: outings / n / households, price: price / n };
}
