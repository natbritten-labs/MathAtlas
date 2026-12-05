import { describe, expect, it } from 'vitest';
import {
  bestBidOnGrid,
  drawValues,
  dutchClock,
  englishClock,
  firstPriceBid,
  firstPriceBidNumeric,
  firstPriceExpectedProfit,
  firstPriceOutcome,
  runFormat,
  secondPriceExpectedProfit,
  secondPriceOutcome,
  uniformExpectedRevenue,
  FORMATS,
  proxyAuction,
  proxyWithReader,
  rivalBid,
  secondPricePayoff,
  secondPriceProfitAgainst,
  settleReader,
  shadingRuleRun,
  tallyFormats,
} from '@/lib/auctions-and-market-design/auctions';
import { mean, mulberry32, permutations, runningMean, shuffled, stdev } from '@/lib/auctions-and-market-design/random';

describe('auction rules', () => {
  it('awards first and second price correctly, with reserves', () => {
    expect(firstPriceOutcome([0.3, 0.8, 0.5])).toEqual({ winner: 1, price: 0.8 });
    expect(secondPriceOutcome([0.3, 0.8, 0.5])).toEqual({ winner: 1, price: 0.5 });
    expect(secondPriceOutcome([0.3, 0.8, 0.5], 0.6)).toEqual({ winner: 1, price: 0.6 });
    expect(secondPriceOutcome([0.3, 0.4], 0.6)).toEqual({ winner: -1, price: 0 });
    expect(secondPriceOutcome([0.7])).toEqual({ winner: 0, price: 0 });
    expect(firstPriceOutcome([])).toEqual({ winner: -1, price: 0 });
  });

  it('runs an English clock to the second-highest limit', () => {
    const { dropouts, outcome } = englishClock([0.42, 0.9, 0.61, 0.15], 0.01);
    expect(outcome.winner).toBe(1);
    expect(outcome.price).toBeCloseTo(0.62, 10);
    expect(dropouts.map((d) => d.bidder)).toEqual([3, 0, 2]);
    expect(englishClock([], 0.01).outcome.winner).toBe(-1);
    expect(englishClock([0.5], 0.01).outcome).toEqual({ winner: 0, price: 0 });
  });

  it('runs a Dutch clock to the highest stopping price', () => {
    const r = dutchClock([0.2, 0.55, 0.4], 1, 0.01);
    expect(r.winner).toBe(1);
    expect(r.price).toBeLessThanOrEqual(0.55);
    expect(r.price).toBeGreaterThan(0.53);
    expect(dutchClock([], 1, 0.01).winner).toBe(-1);
  });
});

describe('first-price equilibrium', () => {
  it('shades to (n−1)/n of value for uniform bidders', () => {
    expect(firstPriceBid(0.9, 2)).toBeCloseTo(0.45, 12);
    expect(firstPriceBid(0.9, 10)).toBeCloseTo(0.81, 12);
    expect(firstPriceBid(0.9, 1)).toBe(0);
  });

  it('matches the general integral formula for F(v) = v^a', () => {
    for (const a of [1, 2, 0.5]) {
      for (const n of [2, 3, 6]) {
        expect(firstPriceBidNumeric(0.7, n, (x) => x ** a)).toBeCloseTo(firstPriceBid(0.7, n, a), 4);
      }
    }
  });

  it('makes the equilibrium bid a best response', () => {
    for (const n of [2, 4, 8]) {
      for (const v of [0.3, 0.6, 0.95]) {
        const best = bestBidOnGrid((b) => firstPriceExpectedProfit(v, b, n), 0, 1, 4000);
        expect(best).toBeCloseTo(firstPriceBid(v, n), 3);
      }
    }
  });

  it('makes bidding your value optimal in a second-price auction', () => {
    for (const n of [2, 5]) {
      for (const v of [0.2, 0.5, 0.9]) {
        expect(bestBidOnGrid((b) => secondPriceExpectedProfit(v, b, n), 0, 1, 4000)).toBeCloseTo(v, 3);
      }
    }
    // at v=1 with one uniform rival, expected profit of truth is 1/2
    expect(secondPriceExpectedProfit(1, 1, 2)).toBeCloseTo(0.5, 12);
  });
});

describe('revenue of the four formats', () => {
  it('equals (n−1)/(n+1) on average for every format', () => {
    const rand = mulberry32(7);
    const n = 4;
    const trials = 40000;
    const sums = Object.fromEntries(FORMATS.map((f) => [f, 0])) as Record<string, number>;
    for (let t = 0; t < trials; t++) {
      const values = drawValues(rand, n);
      for (const f of FORMATS) sums[f] += runFormat(f, values).price;
    }
    for (const f of FORMATS) expect(sums[f] / trials).toBeCloseTo(uniformExpectedRevenue(n), 2);
    expect(uniformExpectedRevenue(1)).toBe(0);
  });

  it('gives the item to the highest value in every format', () => {
    const rand = mulberry32(3);
    for (let t = 0; t < 200; t++) {
      const values = drawValues(rand, 5);
      const top = values.indexOf(Math.max(...values));
      for (const f of FORMATS) expect(runFormat(f, values).winner).toBe(top);
    }
  });
});

describe('random helpers', () => {
  it('is reproducible and summarises correctly', () => {
    const a = mulberry32(1);
    const b = mulberry32(1);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    expect(mean([1, 2, 3])).toBe(2);
    expect(mean([])).toBe(0);
    expect(stdev([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(2.138, 3);
    expect(stdev([1])).toBe(0);
    expect(runningMean([2, 4, 6])).toEqual([2, 3, 4]);
    expect(permutations([1, 2, 3])).toHaveLength(6);
    expect(shuffled([1, 2, 3, 4], mulberry32(2)).sort()).toEqual([1, 2, 3, 4]);
  });
});


describe('the reader against equilibrium rivals', () => {
  it('settles each format with the right price', () => {
    const rivals = [0.4, 0.7];
    const sp = settleReader('second-price', 0.9, 0.9, rivals);
    expect(sp).toMatchObject({ won: true, winner: 0, efficient: true });
    expect(sp.price).toBeCloseTo(0.7, 12);
    expect(sp.profit).toBeCloseTo(0.2, 12);
    const fp = settleReader('first-price', 0.9, 0.5, rivals);
    // rivals bid 2/3 of value: 0.267 and 0.467
    expect(fp.won).toBe(true);
    expect(fp.price).toBe(0.5);
    expect(settleReader('dutch', 0.9, 0.3, rivals).won).toBe(false);
    expect(rivalBid('english', 0.6, 4)).toBe(0.6);
    expect(rivalBid('dutch', 0.6, 4)).toBeCloseTo(0.45, 12);
    expect(settleReader('english', 0.5, 0.5, []).profit).toBe(0.5);
  });

  it('tallies efficiency: naive bidders only hurt the shading formats', () => {
    const eq = tallyFormats(mulberry32(4), 4, 1, 3000, 0);
    for (const f of FORMATS) expect(eq[f].efficiency).toBe(1);
    const mixed = tallyFormats(mulberry32(4), 4, 1, 3000, 0.5);
    expect(mixed.english.efficiency).toBe(1);
    expect(mixed['second-price'].efficiency).toBe(1);
    expect(mixed['first-price'].efficiency).toBeLessThan(0.97);
    expect(mixed['first-price'].meanPrice).toBeGreaterThan(eq['first-price'].meanPrice);
    const edge = tallyFormats(mulberry32(1), 1, 3, 0, 1);
    expect(Number.isFinite(edge.dutch.meanPrice)).toBe(true);
  });
});

describe('Vickrey dominance', () => {
  it('never pays to deviate from your value, whatever the highest rival bid', () => {
    for (const v of [0.2, 0.6]) {
      for (let r = 0; r <= 1; r += 0.05) {
        for (const b of [0, 0.3, 0.5, 0.8, 1]) expect(secondPricePayoff(v, b, r)).toBeLessThanOrEqual(secondPricePayoff(v, v, r) + 1e-12);
      }
    }
  });

  it('peaks at your value against any rival behaviour', () => {
    for (const beh of ['truthful', 'overbid', 'shade'] as const) {
      for (const n of [2, 6]) {
        expect(bestBidOnGrid((b) => secondPriceProfitAgainst(0.55, b, n, beh), 0, 1.3, 1300)).toBeCloseTo(0.55, 2);
      }
    }
    expect(secondPriceProfitAgainst(0.5, 0.5, 2, 'truthful')).toBeCloseTo(secondPriceExpectedProfit(0.5, 0.5, 2), 4);
    expect(secondPriceProfitAgainst(0.5, 0.2, 1, 'truthful')).toBe(0.5);
  });

  it('runs proxy bidding to the second-highest maximum plus an increment', () => {
    const ev = proxyAuction(
      [
        { bidder: 0, max: 0.5 },
        { bidder: 1, max: 0.3 },
        { bidder: 2, max: 0.6 },
        { bidder: 1, max: 0.55 },
        { bidder: 3, max: 0.6 },
      ],
      0.01
    );
    expect(ev[0]).toMatchObject({ leader: 0, price: 0 });
    expect(ev[1].price).toBeCloseTo(0.31, 12);
    expect(ev[2].leader).toBe(2);
    expect(ev[2].price).toBeCloseTo(0.51, 12);
    expect(ev[3].price).toBeCloseTo(0.56, 12);
    // a tie keeps the earlier bidder in front, at her maximum
    expect(ev[4].leader).toBe(2);
    expect(ev[4].price).toBeCloseTo(0.6, 12);
    expect(proxyAuction([{ bidder: 0, max: 0.5 }, { bidder: 0, max: 0.4 }], 0.01)).toHaveLength(1);
  });
});

describe('shading rules over many rounds', () => {
  it('beats truthful bidding and trails the equilibrium only when far from it', () => {
    const truthful = shadingRuleRun(mulberry32(2), 3, 1, 2000);
    expect(truthful.mine.at(-1)).toBeCloseTo(0, 12);
    const eq = shadingRuleRun(mulberry32(2), 3, 2 / 3, 4000);
    expect(eq.mine.at(-1)).toBeCloseTo(eq.equilibrium.at(-1)!, 9);
    const timid = shadingRuleRun(mulberry32(2), 3, 0.2, 4000);
    expect(timid.mine.at(-1)!).toBeLessThan(timid.equilibrium.at(-1)!);
    // expected profit per round at equilibrium with n = 3 is 1/12
    expect(eq.equilibrium.at(-1)! / 4000).toBeCloseTo(1 / 12, 2);
    expect(shadingRuleRun(mulberry32(1), 2, 0, 10).mine.every(Number.isFinite)).toBe(true);
  });
});

describe('proxy bidding for the reader', () => {
  const rivals = [
    { bidder: 1, max: 0.35 },
    { bidder: 2, max: 0.62 },
    { bidder: 3, max: 0.48 },
  ];

  it('ends with the same winner and nearly the same price either way', () => {
    for (const readerMax of [0.3, 0.55, 0.7, 0.9]) {
      const p = proxyWithReader(rivals, readerMax, 'proxy', 0.01).at(-1)!;
      const inc = proxyWithReader(rivals, readerMax, 'incremental', 0.01).at(-1)!;
      expect(inc.leader).toBe(p.leader);
      expect(Math.abs(inc.price - p.price)).toBeLessThanOrEqual(0.0100001);
    }
    // the winner pays about the second-highest maximum
    expect(proxyWithReader(rivals, 0.9, 'proxy', 0.01).at(-1)!.price).toBeCloseTo(0.63, 9);
  });

  it('stays finite at extremes', () => {
    expect(proxyWithReader([], 0, 'incremental', 0.01)).toEqual([]);
    // with a huge increment, bidding by hand can fall short where a proxy would not
    expect(proxyWithReader(rivals, 1, 'incremental', 0.5).at(-1)!.leader).toBe(2);
    expect(proxyWithReader(rivals, 1, 'proxy', 0.5).at(-1)).toMatchObject({ leader: 0, price: 1 });
  });
});
