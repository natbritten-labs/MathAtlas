import { describe, expect, it } from 'vitest';
import { coreViolations, itemsLabel, payAsBidRevenue, vcg, winnerDetermination, type PackageBid } from '@/lib/auctions-and-market-design/vcg';
import { bestResponse, eosEquilibriumBids, gfp, gsp, profitOf, sawtooth, vcgPositionPayments } from '@/lib/auctions-and-market-design/ads';

const A = 1;
const B = 2;

describe('winner determination and VCG', () => {
  it('finds the welfare-maximising package allocation', () => {
    const bids: PackageBid[] = [
      { bidder: 0, items: A | B, amount: 10 },
      { bidder: 1, items: A, amount: 6 },
      { bidder: 2, items: B, amount: 5 },
    ];
    const a = winnerDetermination(bids);
    expect(a.welfare).toBe(11);
    const r = vcg(bids);
    // bidder 1 pays 10 − 5 = 5, bidder 2 pays 10 − 6 = 4
    expect(r.payments.get(1)).toBe(5);
    expect(r.payments.get(2)).toBe(4);
    expect(r.revenue).toBe(9);
    expect(payAsBidRevenue(bids)).toBe(11);
    // the losing package bidder would have paid 10, more than the 9 collected
    expect(coreViolations(bids, r)).toEqual([{ coalition: [0], shortfall: 1 }]);
    // with substitutes only (no package bid) VCG prices are in the core
    const subs: PackageBid[] = [
      { bidder: 1, items: A, amount: 6 },
      { bidder: 2, items: B, amount: 5 },
      { bidder: 3, items: A, amount: 4 },
    ];
    expect(vcg(subs).revenue).toBe(4);
    expect(coreViolations(subs, vcg(subs))).toEqual([]);
  });

  it('can earn zero revenue, outside the core', () => {
    // Ausubel–Milgrom: two single-item bidders and a package bidder, all at 2
    const bids: PackageBid[] = [
      { bidder: 0, items: A | B, amount: 2 },
      { bidder: 1, items: A, amount: 2 },
      { bidder: 2, items: B, amount: 2 },
    ];
    const r = vcg(bids);
    expect(r.allocation.welfare).toBe(4);
    expect(r.revenue).toBe(0);
    const v = coreViolations(bids, r);
    expect(v[0].coalition).toEqual([0]);
    expect(v[0].shortfall).toBe(2);
  });

  it('lets revenue fall when a bidder is added', () => {
    const two: PackageBid[] = [
      { bidder: 0, items: A | B, amount: 2 },
      { bidder: 1, items: A, amount: 2 },
    ];
    expect(vcg(two).revenue).toBe(2);
    const three = [...two, { bidder: 2, items: B, amount: 2 }];
    expect(vcg(three).revenue).toBe(0);
  });

  it('rewards a shill: one bidder under two names', () => {
    // a single bidder wanting AB at 3 loses to a package bid of 4 when bidding honestly...
    const honest: PackageBid[] = [
      { bidder: 0, items: A | B, amount: 4 },
      { bidder: 1, items: A | B, amount: 3 },
    ];
    expect(vcg(honest).payments.get(1)).toBeUndefined();
    // ...but as two shills bidding 4 on A and 4 on B she wins both and pays nothing
    const shill: PackageBid[] = [
      { bidder: 0, items: A | B, amount: 4 },
      { bidder: 1, items: A, amount: 4 },
      { bidder: 2, items: B, amount: 4 },
    ];
    const r = vcg(shill);
    expect(r.payments.get(1)).toBe(0);
    expect(r.payments.get(2)).toBe(0);
  });

  it('handles XOR bids and empty markets', () => {
    expect(winnerDetermination([]).welfare).toBe(0);
    const xor: PackageBid[] = [
      { bidder: 0, items: A, amount: 3 },
      { bidder: 0, items: B, amount: 3 },
    ];
    expect(winnerDetermination(xor).welfare).toBe(3);
    expect(itemsLabel(0b101)).toBe('AC');
    expect(itemsLabel(0)).toBe('∅');
  });
});

describe('position auctions', () => {
  const ctr = [0.3, 0.2, 0.1];
  const values = [10, 8, 6, 4, 2];
  const ones = values.map(() => 1);

  it('charges GSP prices of the next score', () => {
    const r = gsp([5, 4, 3, 2], [1, 1, 1, 1], ctr);
    expect(r.order).toEqual([0, 1, 2]);
    expect(r.pricePerClick.slice(0, 3)).toEqual([4, 3, 2]);
    const q = gsp([5, 4], [0.5, 1], [0.3, 0.2]);
    // scores 2.5 and 4: bidder 1 tops and pays 2.5/1; bidder 0 pays 0
    expect(q.order).toEqual([1, 0]);
    expect(q.pricePerClick[1]).toBeCloseTo(2.5, 12);
    expect(gfp([5, 4], [1, 1], [0.3, 0.2]).pricePerClick).toEqual([5, 4]);
  });

  it('makes truthful bidding a non-equilibrium of GSP', () => {
    const br = bestResponse('gsp', values, ones, ctr, 0, values[0], 12, 1200);
    const truthful = profitOf(gsp(values, ones, ctr), 0, values[0]);
    expect(br.profit).toBeGreaterThan(truthful + 1e-9);
  });

  it('has an envy-free equilibrium with exactly the VCG revenue', () => {
    const bids = eosEquilibriumBids(values, ctr);
    const r = gsp(bids, ones, ctr);
    const gspRevenue = r.order.reduce((s, i) => s + r.clicks[i] * r.pricePerClick[i], 0);
    const vcgPay = vcgPositionPayments(values, ctr);
    expect(gspRevenue).toBeCloseTo(vcgPay.reduce((s, p) => s + p, 0), 9);
    // and nobody gains by deviating
    values.forEach((v, i) => {
      const here = profitOf(r, i, v);
      const br = bestResponse('gsp', bids, ones, ctr, i, v, 12, 2400);
      expect(br.profit).toBeLessThanOrEqual(here + 1e-3);
    });
  });

  it('cycles in a saw-tooth under first price', () => {
    const [p0] = sawtooth([2, 1.6], [0.5, 0.3], 200, 0.05, 0.05);
    const max = Math.max(...p0);
    const drops = p0.filter((b, k) => k > 0 && b < p0[k - 1] - 0.3).length;
    expect(max).toBeLessThanOrEqual(2);
    expect(drops).toBeGreaterThan(2);
  });
});

describe('winner determination cost', () => {
  it('counts search nodes and agrees with the welfare of the full search', async () => {
    const { searchNodes, randomPackageBids, allocationCount, winnerDetermination: wd } = await import('@/lib/auctions-and-market-design/vcg');
    const { mulberry32 } = await import('@/lib/auctions-and-market-design/random');
    const rand = mulberry32(8);
    for (const [n, m] of [[2, 3], [5, 6], [7, 10]]) {
      const bids = randomPackageBids(rand, n, m, 3);
      expect(bids).toHaveLength(n * 3);
      bids.forEach((b) => expect(b.items).toBeGreaterThan(0));
      const s = searchNodes(bids);
      expect(s.welfare).toBeCloseTo(wd(bids).welfare, 9);
      expect(s.nodes).toBeLessThanOrEqual((4 ** (n + 1) - 1) / 3);
    }
    expect(allocationCount(3, 4)).toBe(256);
  });
});
