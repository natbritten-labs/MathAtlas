/**
 * The open economy: uncovered interest parity, the carry trade, and
 * Mundell's impossible trinity (a fixed exchange rate, free capital flows
 * and an independent monetary policy: pick two).
 */

import { mulberry32, randn } from '@/lib/rl/random';

/**
 * Uncovered interest parity. With the exchange rate quoted as home currency
 * per unit of foreign currency, investors are indifferent between the two
 * when the home currency is expected to depreciate by the interest gap:
 *   E[S(1)]/S(0) = (1 + i_home)/(1 + i_foreign).
 * Given the expected future rate, the spot rate today is pinned down.
 */
export function uipSpot(expectedFuture: number, iHome: number, iForeign: number): number {
  return (expectedFuture * (1 + iForeign / 100)) / (1 + iHome / 100);
}

/** Expected depreciation of the home currency, percent, implied by UIP. */
export function uipDepreciation(iHome: number, iForeign: number): number {
  return ((1 + iHome / 100) / (1 + iForeign / 100) - 1) * 100;
}

export interface CarrySettings {
  /** Interest rate on the funding currency (borrowed), percent a year. */
  fundingRate: number;
  /** Interest rate on the target currency (invested), percent a year. */
  targetRate: number;
  /** Yearly volatility of the exchange rate, percent. */
  volatility: number;
  /**
   * Share of the interest gap that UIP predicts the target currency loses
   * on average: 1 is parity, 0 is the "forward premium puzzle" where it
   * loses nothing on average.
   */
  parity: number;
  /** Chance per month of a crash, and its size, percent. */
  crashChance: number;
  crashSize: number;
  months: number;
  seed: number;
}

/** Simulate a carry trade month by month: cumulative return, percent of the stake. */
export function carryTrade(s: CarrySettings) {
  const rng = mulberry32(s.seed);
  const gap = (s.targetRate - s.fundingRate) / 12;
  // `parity` sets the average move including crashes, so between crashes
  // the currency drifts up by enough to offset their expected loss
  const drift = -s.parity * gap + (s.crashChance / 100) * s.crashSize;
  const vol = s.volatility / Math.sqrt(12);
  let wealth = 100;
  const path = [wealth];
  let crashes = 0;
  let worstMonth = 0;
  for (let m = 0; m < s.months; m++) {
    let fx = drift + vol * randn(rng);
    if (rng() < s.crashChance / 100) {
      fx -= s.crashSize;
      crashes++;
    }
    const ret = gap + fx;
    worstMonth = Math.min(worstMonth, ret);
    wealth = Math.max(0, wealth * (1 + ret / 100));
    path.push(wealth);
  }
  return { path, finalReturn: wealth - 100, crashes, worstMonth };
}

export type Regime = 'float' | 'peg' | 'controls';

export interface TrinitySettings {
  regime: Regime;
  /** Rise in the foreign (anchor) interest rate, points. */
  foreignRise: number;
  /** For the float and controls: the home central bank's own rate change, points. */
  homeRateChange: number;
  /** Starting foreign-exchange reserves, months of imports. */
  reserves: number;
  /** Capital-control strength 0–1 (controls regime only): share of the outflow pressure blocked. */
  controls: number;
}

export interface TrinityOutcome {
  /** Change in the home interest rate, points. */
  homeRate: number;
  /** Depreciation of the home currency, percent. */
  depreciation: number;
  /** Reserves lost, months of imports. */
  reservesLost: number;
  /** Did the peg break? */
  pegBroken: boolean;
  /** Effect on output, percent (rates hurt it, a weaker currency helps exports). */
  output: number;
  /** Which corner gave way. */
  gaveWay: 'exchange rate' | 'monetary independence' | 'capital mobility' | 'nothing';
}

/**
 * What a rise in the foreign interest rate does to a small open economy
 * under each pair of the trinity. Stylised numbers: each point of interest
 * gap left open pushes the currency down 4% (a float) or drains 1.5 months
 * of reserves (a peg defended by intervention). Output falls 0.5% per point
 * of higher home rates and rises 0.1% per percent of depreciation.
 */
export function trinity(s: TrinitySettings): TrinityOutcome {
  const PER_POINT_FX = 4;
  const PER_POINT_RESERVES = 1.5;
  const outputOf = (rate: number, dep: number) => -0.5 * rate + 0.1 * dep;
  if (s.regime === 'float') {
    const gap = s.foreignRise - s.homeRateChange;
    const dep = Math.max(-40, Math.min(80, PER_POINT_FX * gap));
    return {
      homeRate: s.homeRateChange,
      depreciation: dep,
      reservesLost: 0,
      pegBroken: false,
      output: outputOf(s.homeRateChange, dep),
      gaveWay: Math.abs(dep) > 1e-9 ? 'exchange rate' : 'nothing',
    };
  }
  if (s.regime === 'peg') {
    // with open capital, holding the peg means matching the foreign rate
    return {
      homeRate: s.foreignRise,
      depreciation: 0,
      reservesLost: 0,
      pegBroken: false,
      output: outputOf(s.foreignRise, 0),
      gaveWay: Math.abs(s.foreignRise) > 1e-9 ? 'monetary independence' : 'nothing',
    };
  }
  // controls: the home rate is set at home; the peg is defended with reserves against the leakage
  const gap = s.foreignRise - s.homeRateChange;
  const leak = Math.max(0, 1 - Math.max(0, Math.min(1, s.controls)));
  const drain = Math.max(0, PER_POINT_RESERVES * gap * leak * 4);
  const broken = drain > s.reserves;
  const dep = broken ? Math.max(0, PER_POINT_FX * gap) : 0;
  return {
    homeRate: s.homeRateChange,
    depreciation: dep,
    reservesLost: Math.min(drain, s.reserves),
    pegBroken: broken,
    output: outputOf(s.homeRateChange, dep),
    gaveWay: broken ? 'exchange rate' : leak < 1 && gap > 0 ? 'capital mobility' : 'nothing',
  };
}
