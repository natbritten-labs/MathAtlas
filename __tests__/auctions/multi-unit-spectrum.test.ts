import { describe, expect, it } from 'vitest';
import {
  drawRivalSets,
  exactLargeSurplus,
  expectedLargeSurplus,
  largeBidderSurplus,
  payAsBidAuction,
  uniformPriceAuction,
  vickreyMultiUnit,
  type UnitBid,
} from '@/lib/auctions-and-market-design/multi-unit';
import {
  interferenceGraph,
  makeStations,
  packageOutcome,
  repack,
  runReverseClock,
  runSaa,
  saaStats,
  startReverseClock,
  tickReverseClock,
  type Station,
} from '@/lib/auctions-and-market-design/spectrum';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';

describe('multi-unit auctions', () => {
  const bids: UnitBid[] = [
    { bidder: 0, amount: 10 },
    { bidder: 0, amount: 7 },
    { bidder: 1, amount: 8 },
    { bidder: 2, amount: 5 },
  ];

  it('clears uniform price at the highest losing bid', () => {
    const r = uniformPriceAuction(bids, 2);
    expect(r.clearingPrice).toBe(7);
    expect(r.units.get(0)).toBe(1);
    expect(r.units.get(1)).toBe(1);
    expect(r.paid.get(0)).toBe(7);
  });

  it('charges pay-as-bid and Vickrey prices', () => {
    expect(payAsBidAuction(bids, 3).paid.get(0)).toBe(17);
    const v = vickreyMultiUnit(bids, 3);
    // bidder 0 wins two units; without her, the two bids that would win in their place are 8 and 5
    expect(v.units.get(0)).toBe(2);
    expect(v.paid.get(0)).toBe(5);
    // bidder 1 wins one unit; without her, bidder 2's 5 would have won it
    expect(v.paid.get(1)).toBe(5);
  });

  it("shows the price-setting effect: the large bidder's own bid can set the price", () => {
    // value 0.8 on both units; rivals 0.9 and 0.3: bidding truthfully on unit 2 sets the price at 0.8
    expect(largeBidderSurplus('uniform', 0.8, 0.8, 0.8, [0.9, 0.3])).toBeCloseTo(0, 12);
    // bidding zero on unit 2 wins one unit at 0.3
    expect(largeBidderSurplus('uniform', 0.8, 0.8, 0, [0.9, 0.3])).toBeCloseTo(0.5, 12);
    // Vickrey removes the incentive: truthful is at least as good
    expect(largeBidderSurplus('vickrey', 0.8, 0.8, 0.8, [0.9, 0.3])).toBeCloseTo(0.5, 12);
  });

  it('makes demand reduction pay under uniform pricing but not under Vickrey', () => {
    const draws = drawRivalSets(mulberry32(5), 4000, 6);
    for (const m of [2, 4]) {
      const truthful = expectedLargeSurplus('uniform', 0.7, 0.7, m, draws);
      const reduced = expectedLargeSurplus('uniform', 0.7, 0, m, draws);
      expect(reduced).toBeGreaterThan(truthful);
      expect(expectedLargeSurplus('vickrey', 0.7, 0.7, m, draws)).toBeGreaterThanOrEqual(expectedLargeSurplus('vickrey', 0.7, 0.2, m, draws) - 1e-12);
    }
    expect(exactLargeSurplus('uniform', 0.7, 0.7, 3, 200)).toBeCloseTo(expectedLargeSurplus('uniform', 0.7, 0.7, 3, draws), 1);
    expect(exactLargeSurplus('uniform', 0.7, 0, 1)).toBeCloseTo(0.7, 6);
    // with no rivals she wins both units for nothing
    expect(exactLargeSurplus('uniform', 0.7, 0, 0)).toBeCloseTo(1.4, 12);
  });
});

describe('simultaneous ascending auction', () => {
  const base = { single: 0.3, pair: 1.6, increment: 0.02 };

  it('wins the pair when the locals are weak', () => {
    const r = runSaa({ ...base, localA: 0.4, localB: 0.5, limit: 1.6 });
    expect(r.final.holderA).toBe('national');
    expect(r.final.holderB).toBe('national');
    expect(r.nationalProfit).toBeGreaterThan(0);
    expect(r.exposed).toBe(false);
  });

  it('leaves the national bidder exposed when one local holds out', () => {
    const r = runSaa({ ...base, localA: 0.4, localB: 1.4, limit: 1.6 });
    expect(r.final.holderA).toBe('national');
    expect(r.final.holderB).toBe('local');
    expect(r.exposed).toBe(true);
    expect(r.nationalProfit).toBeLessThan(0);
    expect(r.welfare).toBeLessThan(r.bestWelfare);
  });

  it('removes exposure with package bidding', () => {
    const lose = packageOutcome({ pair: 1.6, localA: 0.4, localB: 1.4 });
    expect(lose.nationalWins).toBe(false);
    expect(lose.nationalProfit).toBe(0);
    expect(lose.welfare).toBeCloseTo(1.8, 12);
    const p = packageOutcome({ pair: 1.6, localA: 0.4, localB: 0.5 });
    expect(p.nationalWins).toBe(true);
    expect(p.nationalProfit).toBeCloseTo(0.7, 12);
  });

  it('trades expected profit against exposure as the limit rises', () => {
    const rand = mulberry32(2);
    const draws = Array.from({ length: 300 }, () => [rand(), rand()] as [number, number]);
    const cautious = saaStats(base, 0.3, draws);
    const bold = saaStats(base, 1.6, draws);
    expect(cautious.exposure).toBe(0);
    expect(bold.exposure).toBeGreaterThan(0);
    expect(bold.efficiency).toBeLessThanOrEqual(1);
    expect(Number.isFinite(saaStats(base, 0, draws).profit)).toBe(true);
  });

  it('terminates at extreme increments', () => {
    expect(runSaa({ ...base, increment: 0, localA: 0.5, localB: 0.5, limit: 2 }).rounds.length).toBeLessThan(2001);
    expect(runSaa({ ...base, increment: 1, localA: 0.5, localB: 0.5, limit: 2 }).rounds.length).toBeLessThan(10);
  });
});

describe('incentive auction reverse clock', () => {
  const triangle: Station[] = [
    { id: 0, x: 0, y: 0, value: 0.2, volume: 1 },
    { id: 1, x: 0.1, y: 0, value: 0.5, volume: 1 },
    { id: 2, x: 0.05, y: 0.08, value: 0.8, volume: 1 },
  ];

  it('colours interference graphs exactly', () => {
    const g = interferenceGraph(triangle, 0.2);
    expect(g[0].sort()).toEqual([1, 2]);
    expect(repack([0, 1, 2], g, 2)).toBeNull();
    const c = repack([0, 1, 2], g, 3)!;
    expect(new Set(c.values()).size).toBe(3);
    expect(repack([], g, 0)).not.toBeNull();
    expect(repack([0], g, 0)).toBeNull();
  });

  it('freezes the station that no longer fits and pays it the clock price', () => {
    const g = interferenceGraph(triangle, 0.2);
    const end = runReverseClock(triangle, g, 2, 0.01);
    // the two most valuable stations decline first and stay on air; the cheapest is bought
    expect(end.status).toEqual(['frozen', 'on-air', 'on-air']);
    expect(end.payment[0]).toBeGreaterThan(0.48);
    expect(end.payment[0]).toBeLessThanOrEqual(0.51);
  });

  it('keeps every on-air set repackable on a random market', () => {
    const stations = makeStations(mulberry32(7), 22);
    const g = interferenceGraph(stations, 0.28);
    for (const channels of [1, 3, 6]) {
      let s = startReverseClock(stations);
      for (let t = 0; t < 120 && s.status.includes('bidding'); t++) {
        s = tickReverseClock(stations, g, channels, s, 0.01);
        const onAir = s.status.flatMap((x, i) => (x === 'on-air' ? [i] : []));
        expect(repack(onAir, g, channels)).not.toBeNull();
      }
      expect(s.status.includes('bidding')).toBe(false);
      expect(s.payment.every((p) => Number.isFinite(p) && p >= 0)).toBe(true);
    }
  });
});

describe('the 1999 German GSM auction', () => {
  it('ends in two rounds with a 5–5 split at about DM 20 million per MHz when T-Mobil accepts', async () => {
    const { gsmAuction } = await import('@/lib/auctions-and-market-design/multi-unit');
    const r = gsmAuction('accept', 35, 35);
    const last = r.rounds.at(-1)!;
    expect(last.holders.filter((h) => h === 'T')).toHaveLength(5);
    expect(last.prices.every((p) => Math.abs(p - 20) < 0.01)).toBe(true);
    // the bidding happened in rounds 1 and 2 only
    expect(r.rounds.filter((x, i) => i > 0 && x.prices.some((p, b) => p !== r.rounds[i - 1].prices[b]))).toHaveLength(1);
    expect(r.surplus.T).toBeCloseTo(5 * 15, 1);
  });

  it('bids every block up to the weaker value when T-Mobil fights', async () => {
    const { gsmAuction } = await import('@/lib/auctions-and-market-design/multi-unit');
    const r = gsmAuction('fight', 35, 30);
    const last = r.rounds.at(-1)!;
    expect(last.holders.every((h) => h === 'M')).toBe(true);
    expect(Math.min(...last.prices)).toBeGreaterThan(30 / 1.1 - 1e-6);
    expect(r.surplus.M).toBeLessThan(5 * 15);
    expect(r.surplus.T).toBe(0);
    for (const [vm, vt] of [[20, 20], [60, 60], [20, 60], [60, 20]]) {
      for (const s of ['accept', 'fight'] as const) {
        const g = gsmAuction(s, vm, vt);
        expect(g.rounds.length).toBeLessThan(80);
        expect(Number.isFinite(g.surplus.M) && Number.isFinite(g.surplus.T)).toBe(true);
      }
    }
  });
});

describe('incentive auction map layout', () => {
  it('keeps stations far enough apart that their labels do not overlap', () => {
    for (let layout = 0; layout < 40; layout++) {
      const stations = makeStations(mulberry32(layout * 7 + 1), 22);
      let closest = Infinity;
      for (let i = 0; i < stations.length; i++)
        for (let j = i + 1; j < stations.length; j++)
          closest = Math.min(closest, Math.hypot(stations[i].x - stations[j].x, stations[i].y - stations[j].y));
      expect(closest).toBeGreaterThanOrEqual(0.1);
    }
  });
});

describe('demand reduction integral', () => {
  it('matches a large simulation to a tenth of a cent on the $100 scale, for both pricing rules', () => {
    const draws = drawRivalSets(mulberry32(5), 100_000, 6);
    for (const format of ['uniform', 'vickrey'] as const)
      for (const [v, x, m] of [[0.7, 0.7, 3], [0.7, 0.35, 3], [0.9, 0.9, 2], [1, 0.5, 6]] as const)
        expect(Math.abs(exactLargeSurplus(format, v, x, m, 40) - expectedLargeSurplus(format, v, x, m, draws))).toBeLessThan(0.003);
  });
});
