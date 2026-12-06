import { describe, expect, it } from 'vitest';
import {
  breakEvenShade,
  drawLease,
  expectedOrderError,
  expectedWinnerProfit,
  jarRound,
  settleLease,
  simulateWinnerProfit,
  winnersCurseBias,
} from '@/lib/auctions-and-market-design/common-value';
import {
  asymmetricMyerson,
  bulowKlemperer,
  compareAsymmetric,
  distribution,
  expectedWelfare,
  optimalReserve,
  revenueWithReserve,
  sampleReserveAuction,
  uniformRevenueWithReserve,
  unsoldChance,
  virtualValue,
} from '@/lib/auctions-and-market-design/optimal';
import { mean, mulberry32 } from '@/lib/auctions-and-market-design/random';

describe("winner's curse", () => {
  it('has the order-statistic bias e(n−1)/(n+1)', () => {
    expect(winnersCurseBias(1, 10)).toBe(0);
    expect(winnersCurseBias(3, 10)).toBeCloseTo(5, 12);
    expect(expectedOrderError(2, 3, 10)).toBeCloseTo(0, 12);
    const rand = mulberry32(4);
    const overshoot: number[] = [];
    for (let t = 0; t < 40000; t++) {
      const r = jarRound(rand, 6, 100, 20);
      overshoot.push(r.estimates[r.winner] - 100);
    }
    expect(mean(overshoot)).toBeCloseTo(winnersCurseBias(6, 20), 0);
  });

  it('makes naive bidders lose and break even at the exact shading', () => {
    expect(expectedWinnerProfit('first', 5, 12, 0)).toBeCloseTo(-8, 12);
    expect(breakEvenShade('first', 5, 12)).toBeCloseTo(8, 12);
    expect(breakEvenShade('second', 5, 12)).toBeCloseTo(4, 12);
    const sim = simulateWinnerProfit(mulberry32(8), 'first', 5, 12, 3, 40000);
    expect(sim).toBeCloseTo(expectedWinnerProfit('first', 5, 12, 3), 0);
    const sim2 = simulateWinnerProfit(mulberry32(8), 'second', 5, 12, 0, 40000);
    expect(sim2).toBeCloseTo(-4, 0);
  });

  it('settles a lease for the reader', () => {
    const lease = drawLease(mulberry32(2), 4, 50, 150, 30, 10);
    expect(lease.rivals).toHaveLength(4);
    expect(settleLease(lease, -1e9).won).toBe(false);
    const win = settleLease(lease, 1e9);
    expect(win.won).toBe(true);
    expect(win.profit).toBeCloseTo(lease.value - 1e9, 6);
  });
});

describe("Myerson's optimal auction", () => {
  it('finds the reserve where the virtual value is zero', () => {
    expect(optimalReserve(distribution('uniform'))).toBeCloseTo(0.5, 8);
    // truncated exponential with rate 4 on [0,1]: φ(r) = r − (e^{−4r} − e^{−4})/(4e^{−4r}) = 0
    const r = optimalReserve(distribution('exponential'));
    expect(virtualValue(distribution('exponential'), r)).toBeCloseTo(0, 6);
    expect(r).toBeGreaterThan(0.2);
    expect(r).toBeLessThan(0.25);
    // F = v²: φ = v − (1−v²)/(2v) = 0 → v = 1/√3
    expect(optimalReserve(distribution('high'))).toBeCloseTo(1 / Math.sqrt(3), 6);
  });

  it('agrees with the closed form for uniform values', () => {
    const d = distribution('uniform');
    for (const n of [1, 2, 5]) {
      for (const r of [0, 0.3, 0.5, 0.8]) expect(revenueWithReserve(d, n, r)).toBeCloseTo(uniformRevenueWithReserve(n, r), 4);
    }
    expect(uniformRevenueWithReserve(1, 0.5)).toBeCloseTo(0.25, 12);
    expect(uniformRevenueWithReserve(2, 0.5)).toBeCloseTo(5 / 12, 12);
    expect(revenueWithReserve(d, 3, 1)).toBe(0);
  });

  it('makes the reserve optimal for every number of bidders', () => {
    const d = distribution('high');
    const rStar = optimalReserve(d);
    for (const n of [1, 3, 6]) {
      const at = revenueWithReserve(d, n, rStar);
      expect(at).toBeGreaterThanOrEqual(revenueWithReserve(d, n, rStar - 0.1) - 1e-9);
      expect(at).toBeGreaterThanOrEqual(revenueWithReserve(d, n, rStar + 0.1) - 1e-9);
    }
  });

  it('matches simulated revenue, unsold chance and lost welfare', () => {
    const d = distribution('uniform');
    const rand = mulberry32(12);
    let rev = 0;
    let unsold = 0;
    const T = 50000;
    for (let t = 0; t < T; t++) {
      const a = sampleReserveAuction(rand, d, 2, 0.5);
      rev += a.price;
      if (a.winner < 0) unsold++;
    }
    expect(rev / T).toBeCloseTo(5 / 12, 2);
    expect(unsold / T).toBeCloseTo(unsoldChance(d, 2, 0.5), 2);
    expect(expectedWelfare(d, 2, 0)).toBeCloseTo(2 / 3, 4);
    expect(expectedWelfare(d, 2, 0.5)).toBeLessThan(2 / 3);
  });

  it('beats second price with asymmetric bidders by favouring the weak one', () => {
    const m = asymmetricMyerson([0.9, 1.1], [1, 2]);
    expect(m.winner).toBe(0);
    expect(m.price).toBeCloseTo(0.6, 12);
    expect(asymmetricMyerson([0.2, 0.4], [1, 2])).toEqual({ winner: -1, price: 0 });
    const c = compareAsymmetric(mulberry32(3), [1, 2], 60000);
    expect(c.myerson).toBeGreaterThan(c.second);
    expect(c.second).toBeCloseTo(0.5 - 1 / 12, 2);
    expect(c.lostToLower).toBeGreaterThan(0.05);
  });

  it('confirms Bulow–Klemperer: one more bidder beats the optimal reserve', () => {
    for (const n of [1, 2, 5, 10]) {
      const { optimal, extraBidder } = bulowKlemperer(n);
      expect(extraBidder).toBeGreaterThan(optimal);
    }
  });
});
