import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { LiveCount } from '@/components/TwinPrimes/Counting/LiveCount';
import { PublishedCounts } from '@/components/TwinPrimes/Counting/PublishedCounts';
import { WindowSampler } from '@/components/TwinPrimes/Counting/WindowSampler';
import { ProductConvergence } from '@/components/TwinPrimes/Constant/ProductConvergence';
import { LocalFactors } from '@/components/TwinPrimes/Constant/LocalFactors';
import { MonteCarloCheck } from '@/components/TwinPrimes/Constant/MonteCarloCheck';
import { BrunPartialSums } from '@/components/TwinPrimes/Brun/BrunPartialSums';
import { DivergeConverge } from '@/components/TwinPrimes/Brun/DivergeConverge';
import { PentiumBug } from '@/components/TwinPrimes/Brun/PentiumBug';
import { TwinSieveGrid } from '@/components/TwinPrimes/Sieve/TwinSieveGrid';
import { LegendreTable } from '@/components/TwinPrimes/Sieve/LegendreTable';
import { UpperBounds } from '@/components/TwinPrimes/Sieve/UpperBounds';
import { legendreSummary, mainTerm, sieveCount, twinPairsAbove } from '@/lib/twin-primes/twin-sieve';
import { twinsInWindow } from '@/lib/twin-primes/window';
import { createReciprocalScan, runReciprocalScanFor } from '@/lib/twin-primes/brun';

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

describe('the demos of lessons 2–5 render without NaN', () => {
  const demos = { LiveCount, PublishedCounts, WindowSampler, ProductConvergence, LocalFactors, MonteCarloCheck, BrunPartialSums, DivergeConverge, PentiumBug, TwinSieveGrid, LegendreTable, UpperBounds };
  for (const [name, Demo] of Object.entries(demos)) {
    it(name, () => {
      const { container, unmount } = render(<Demo />);
      expect(container.textContent).not.toMatch(/NaN|Infinity|undefined/);
      expect(container.textContent!.length).toBeGreaterThan(50);
      unmount();
    });
  }
});

describe('slider extremes stay finite', () => {
  it('Legendre table at every corner (N from 100 to 10^6, 1 to 10 primes)', () => {
    for (const N of [100, 1_000_000]) {
      for (const y of [2, 29]) {
        const s = legendreSummary(N, y);
        expect(s.exactSum).toBe(sieveCount(N, y));
        for (const v of [s.mainSum, s.errorSum, s.errorBound, ...s.truncations]) expect(Number.isFinite(v)).toBe(true);
      }
    }
    expect(mainTerm(0, 10)).toBe(0);
    expect(sieveCount(0, 10)).toBe(0);
    expect(twinPairsAbove(1, 1)).toBe(0);
  });

  it('windows at the ends of both sliders', () => {
    for (const [lo, len] of [[1000, 1e4], [1000, 2e6], [10 ** 12.9, 1e4], [10 ** 12.9, 2e6]]) {
      const w = twinsInWindow(lo, lo + len);
      expect(w.twins).toBeGreaterThan(0);
      expect(Number.isFinite(w.predictedTwins)).toBe(true);
    }
  });

  it('the reciprocal scan at its smallest and largest settings', () => {
    const s = createReciprocalScan([1000]);
    while (runReciprocalScanFor(s, 10));
    expect(s.points[0].primeSum).toBeGreaterThan(2);
    expect(createReciprocalScan([]).limit).toBe(2);
  });
});
