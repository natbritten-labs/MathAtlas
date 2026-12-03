import { describe, expect, it } from 'vitest';
import {
  bestPoolingForLow,
  chooseContract,
  contractAt,
  creamSkim,
  coverage,
  endowment,
  equilibriumExists,
  existenceThreshold,
  expectedUtility,
  fairFullInsurance,
  indifferenceC2,
  pooledProbability,
  preferredCoverage,
  profit,
  separatingMenu,
} from '@/lib/economics/lemons-and-signals/screening';

const m = { wealth: 100, loss: 75, pHigh: 0.4, pLow: 0.1, shareHigh: 0.5 };

describe('the insurance plane', () => {
  it('places contracts and their profits', () => {
    expect(endowment(m)).toEqual({ c1: 100, c2: 25 });
    expect(fairFullInsurance(m, 0.4)).toEqual({ c1: 70, c2: 70 });
    const k = contractAt(m, 0.1, 20);
    expect(k.c1).toBeCloseTo(98, 12);
    expect(k.c2).toBeCloseTo(43, 12);
    expect(coverage(m, k)).toBeCloseTo(20, 12);
    expect(profit(m, 0.1, k)).toBeCloseTo(0, 12);
    // sold to a high-risk customer, the same contract loses (0.4 − 0.1) · 20 = 6
    expect(profit(m, 0.4, k)).toBeCloseTo(-6, 12);
  });

  it('buys full cover at a fair price and less at a loaded one', () => {
    expect(preferredCoverage(m, 0.1, 0.1)).toBeCloseTo(75, 9);
    // at the pooled price 0.25: (0.1·0.75·100 − 0.9·0.25·25)/(0.25·0.75) = 10
    expect(preferredCoverage(m, 0.1, 0.25)).toBeCloseTo(10, 9);
    expect(bestPoolingForLow(m)).toEqual({ c1: 97.5, c2: 32.5 });
  });

  it('traces indifference curves', () => {
    const k = { c1: 90, c2: 40 };
    expect(expectedUtility(0.3, { c1: 80, c2: indifferenceC2(0.3, k, 80) })).toBeCloseTo(expectedUtility(0.3, k), 12);
  });
});

describe('the Rothschild–Stiglitz menu', () => {
  const menu = separatingMenu(m);

  it('fully insures the high-risk and leaves the low-risk exactly unenvied', () => {
    expect(menu.high).toEqual({ c1: 70, c2: 70 });
    expect(expectedUtility(0.4, menu.low)).toBeCloseTo(Math.log(70), 10);
    expect(profit(m, 0.1, menu.low)).toBeCloseTo(0, 10);
    // 0.6 ln(100 − 0.1q) + 0.4 ln(25 + 0.9q) = ln 70 at q ≈ 19.11 out of a 75 loss
    expect(menu.lowCoverage).toBeCloseTo(19.111, 3);
  });

  it('makes each type pick its own contract', () => {
    expect(chooseContract(m, 0.4, [menu.high, menu.low])).toBe(0);
    expect(chooseContract(m, 0.1, [menu.high, menu.low])).toBe(1);
    // the high-risk customer is exactly indifferent; ties go to the earlier option
    expect(chooseContract(m, 0.4, [menu.low, menu.high])).toBe(0);
    expect(chooseContract(m, 0.1, [endowment(m)])).toBe(-1);
  });

  it('is broken by pooling and pooling by cream-skimming', () => {
    const thin = { ...m, shareHigh: 0.1 };
    const sep = separatingMenu(thin);
    const x = bestPoolingForLow(thin);
    expect(expectedUtility(0.1, x)).toBeGreaterThan(expectedUtility(0.1, sep.low));
    expect(profit(thin, pooledProbability(thin), x)).toBeCloseTo(0, 9);
    const y = creamSkim(thin, x);
    expect(expectedUtility(0.1, y)).toBeGreaterThan(expectedUtility(0.1, x));
    expect(expectedUtility(0.4, y)).toBeLessThan(expectedUtility(0.4, x));
    expect(profit(thin, 0.1, y)).toBeGreaterThan(0);
    expect(profit(thin, 0.4, x)).toBeLessThan(0);
  });

  it('exists only when there are enough high-risk customers', () => {
    expect(pooledProbability(m)).toBe(0.25);
    expect(equilibriumExists(m)).toBe(true);
    const t = existenceThreshold(m);
    expect(t).toBeGreaterThan(0.1);
    expect(t).toBeLessThan(0.2);
    expect(equilibriumExists({ ...m, shareHigh: t - 0.01 })).toBe(false);
    expect(equilibriumExists({ ...m, shareHigh: t + 0.01 })).toBe(true);
  });
});
