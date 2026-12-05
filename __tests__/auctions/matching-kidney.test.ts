import { describe, expect, it } from 'vitest';
import {
  allStableMatchings,
  bestManipulation,
  blockingPairs,
  boston,
  bostonAssignment,
  choiceRank,
  daAssignment,
  deferredAcceptance,
  oneToOne,
  randomSchoolMarket,
  receiverOptimal,
  topTradingCycles,
  type Market,
} from '@/lib/auctions-and-market-design/matching';
import {
  bloodCompatible,
  enumerateChains,
  enumerateCycles,
  greedyTransplants,
  maxTransplants,
  randomPool,
  solvePool,
  type Pair,
} from '@/lib/auctions-and-market-design/kidney';
import {
  buyerExpectedGain,
  csAsk,
  csBid,
  directMechanismProfit,
  doubleAuction,
  FIRST_BEST,
  gainsWithGap,
  naiveDirectProfit,
  postedPriceGains,
  SECOND_BEST,
  tradeChanceWithGap,
  vcgTrade,
} from '@/lib/auctions-and-market-design/mechanism';
import { bestBidOnGrid } from '@/lib/auctions-and-market-design/auctions';
import { mulberry32, permutations } from '@/lib/auctions-and-market-design/random';

// Gale & Shapley's own 3×3 example with two stable matchings
const men = [
  [0, 1, 2],
  [1, 2, 0],
  [2, 0, 1],
];
const women = [
  [1, 2, 0],
  [2, 0, 1],
  [0, 1, 2],
];

describe('deferred acceptance', () => {
  it('gives each side its best stable matching when it proposes', () => {
    const m = oneToOne(men, women);
    expect(deferredAcceptance(m).assignment).toEqual([0, 1, 2]);
    expect(receiverOptimal(m)).toEqual([2, 0, 1]);
    const stable = allStableMatchings(m);
    expect(stable).toHaveLength(3);
    expect(blockingPairs(m, [0, 1, 2])).toEqual([]);
  });

  it('always ends stable, whatever the preferences', () => {
    const rand = mulberry32(21);
    for (let t = 0; t < 60; t++) {
      const n = 5;
      const prefs = () => Array.from({ length: n }, () => permutations([0, 1, 2, 3, 4])[Math.floor(rand() * 120)]);
      const m = oneToOne(prefs(), prefs());
      const a = deferredAcceptance(m).assignment;
      expect(blockingPairs(m, a)).toEqual([]);
      // proposer-optimal: every stable matching is weakly worse for every proposer
      for (const s of allStableMatchings(m)) a.forEach((c, i) => expect(choiceRank(m, i, c)).toBeLessThanOrEqual(choiceRank(m, i, s[i])));
    }
  });

  it('records every proposal and handles capacities and unacceptable schools', () => {
    const m: Market = {
      studentPrefs: [[0, 1], [0], [0, 1]],
      schoolPriorities: [[2, 0, 1], [0, 2]],
      capacities: [1, 1],
    };
    const r = deferredAcceptance(m);
    expect(r.assignment).toEqual([1, -1, 0]);
    expect(r.events.filter((e) => e.result === 'held').length).toBeGreaterThan(0);
    expect(r.events.some((e) => e.bumped !== undefined)).toBe(true);
    expect(deferredAcceptance({ studentPrefs: [[0]], schoolPriorities: [[0]], capacities: [0] }).assignment).toEqual([-1]);
  });
});

describe('Boston mechanism and manipulation', () => {
  // three students, three schools with one seat each; everyone likes school 0 best
  const m: Market = {
    studentPrefs: [
      [0, 1, 2],
      [0, 1, 2],
      [1, 0, 2],
    ],
    schoolPriorities: [
      [0, 1, 2],
      [0, 1, 2],
      [0, 1, 2],
    ],
    capacities: [1, 1, 1],
  };

  it('accepts permanently round by round', () => {
    const b = boston(m);
    expect(b.assignment).toEqual([0, 2, 1]);
    expect(b.rounds[0].accepted).toEqual([
      [0, 0],
      [2, 1],
    ]);
    // student 2 took school 1 from student 1, who has higher priority there: Boston is not stable
    expect(blockingPairs(m, b.assignment)).toContainEqual([1, 1]);
    expect(daAssignment(m)).toEqual([0, 1, 2]);
  });

  it('rewards gaming under Boston but never under deferred acceptance', () => {
    // student 1 loses school 0 and then school 1 under Boston; ranking school 1 first gets it
    const g = bestManipulation(bostonAssignment, m, 1, 3);
    expect(choiceRank(m, 1, g.best)).toBeLessThan(choiceRank(m, 1, g.truthful));
    const rand = mulberry32(6);
    for (let t = 0; t < 25; t++) {
      const mk = randomSchoolMarket(rand, 8, [2, 2, 2, 2], [1, 0.6, 0.3, 0], 0.8, 4);
      for (let s = 0; s < 8; s += 3) {
        const d = bestManipulation(daAssignment, mk, s, 3);
        expect(choiceRank(mk, s, d.best)).toBe(choiceRank(mk, s, d.truthful));
      }
    }
  });

  it('runs top trading cycles to an efficient assignment', () => {
    const t = topTradingCycles(m);
    expect(new Set(t.filter((c) => c >= 0)).size).toBe(3);
    const mk = randomSchoolMarket(mulberry32(4), 10, [3, 3, 3], [1, 0.5, 0], 1, 3);
    const a = topTradingCycles(mk);
    const seats = [0, 0, 0];
    a.forEach((c) => c >= 0 && seats[c]++);
    seats.forEach((n, c) => expect(n).toBeLessThanOrEqual(mk.capacities[c]));
  });
});

describe('kidney exchange', () => {
  it('knows ABO compatibility', () => {
    expect(bloodCompatible('O', 'AB')).toBe(true);
    expect(bloodCompatible('A', 'O')).toBe(false);
    expect(bloodCompatible('AB', 'AB')).toBe(true);
    expect(bloodCompatible('B', 'A')).toBe(false);
  });

  // a hand-built pool: 0⇄1, a 3-cycle 2→3→4→2, and an altruist 5 → 4
  const pool: Pair[] = [0, 1, 2, 3, 4].map((id) => ({ id, patient: 'A', donor: 'B', pra: 0 }));
  pool.push({ id: 5, patient: 'O', donor: 'O', pra: 0, altruist: true });
  const edges = pool.map(() => pool.map(() => false));
  const link = (a: number, b: number) => (edges[a][b] = true);
  link(0, 1);
  link(1, 0);
  link(2, 3);
  link(3, 4);
  link(4, 2);
  link(5, 4);
  link(4, 0);

  it('enumerates cycles and chains', () => {
    const two = enumerateCycles(pool, edges, 2);
    expect(two.map((c) => c.nodes)).toEqual([[0, 1]]);
    const three = enumerateCycles(pool, edges, 3);
    expect(three).toHaveLength(2);
    const chains = enumerateChains(pool, edges, 3);
    expect(chains.map((c) => c.nodes)).toContainEqual([5, 4, 2, 3]);
  });

  it('finds the exact maximum and beats a greedy choice', () => {
    expect(solvePool(pool, edges, 2, 0).transplants).toBe(2);
    expect(solvePool(pool, edges, 3, 0).transplants).toBe(5);
    // a chain 5→4→0→1 (3) clashes with both cycles; the best is the two cycles
    const ex = [...enumerateCycles(pool, edges, 3), ...enumerateChains(pool, edges, 3)];
    const exact = maxTransplants(pool, ex);
    expect(exact.transplants).toBe(5);
    expect(exact.exact).toBe(true);
    expect(greedyTransplants(pool, ex).transplants).toBeLessThanOrEqual(5);
  });

  it('agrees with brute force on random pools', () => {
    const rand = mulberry32(14);
    for (let t = 0; t < 15; t++) {
      const { pool: p, edges: e } = randomPool(rand, 9, 1);
      const ex = [...enumerateCycles(p, e, 3), ...enumerateChains(p, e, 3)];
      const best = maxTransplants(p, ex).transplants;
      // brute force over all subsets of exchanges (small enough here)
      let brute = 0;
      const go = (k: number, used: Set<number>, count: number) => {
        brute = Math.max(brute, count);
        for (let j = k; j < ex.length; j++) {
          if (ex[j].nodes.some((v) => used.has(v))) continue;
          const next = new Set(used);
          ex[j].nodes.forEach((v) => next.add(v));
          go(j + 1, next, count + ex[j].transplants);
        }
      };
      if (ex.length <= 60) {
        go(0, new Set(), 0);
        expect(best).toBe(brute);
      }
    }
  });

  it('builds pools of incompatible pairs only and stays fast at the largest size', () => {
    const { pool: p, edges: e } = randomPool(mulberry32(3), 16, 2);
    expect(p.filter((x) => !x.altruist)).toHaveLength(16);
    e.forEach((row, i) => expect(row[i]).toBe(false));
    const s = solvePool(p, e, 3, 4);
    expect(s.exact).toBe(true);
    const used = s.exchanges.flatMap((x) => x.nodes);
    expect(new Set(used).size).toBe(used.length);
  });
});

describe('mechanism design', () => {
  it('ranks the bilateral-trade mechanisms', () => {
    expect(FIRST_BEST).toBeCloseTo(1 / 6, 12);
    expect(SECOND_BEST).toBeCloseTo(9 / 64, 12);
    expect(gainsWithGap(0)).toBeCloseTo(1 / 6, 12);
    expect(postedPriceGains(0.5)).toBeCloseTo(1 / 8, 12);
    expect(postedPriceGains(0.5)).toBeLessThan(SECOND_BEST);
    expect(tradeChanceWithGap(0)).toBeCloseTo(0.5, 12);
    expect(tradeChanceWithGap(0.25)).toBeCloseTo(9 / 32, 12);
  });

  it('makes the Chatterjee–Samuelson strategies trade exactly when v ≥ c + 1/4', () => {
    expect(doubleAuction(csAsk(0.2), csBid(0.46), 0.46, 0.2).trade).toBe(true);
    expect(doubleAuction(csAsk(0.2), csBid(0.44), 0.44, 0.2).trade).toBe(false);
    // and the buyer's linear bid is a best response to the seller's linear ask
    for (const v of [0.5, 0.8]) expect(bestBidOnGrid((b) => buyerExpectedGain(v, b), 0, 1, 1000)).toBeCloseTo(csBid(v), 2);
  });

  it('shows the VCG trade mechanism running a deficit equal to the gains', () => {
    expect(vcgTrade(0.7, 0.3)).toEqual({ trade: true, buyerPays: 0.3, sellerGets: 0.7, deficit: 0.7 - 0.3 });
    expect(vcgTrade(0.2, 0.3).trade).toBe(false);
  });

  it('makes truth optimal in the direct mechanism and shading optimal in the naive one', () => {
    for (const n of [2, 5]) {
      expect(bestBidOnGrid((r) => directMechanismProfit(0.7, r, n), 0, 1, 4000)).toBeCloseTo(0.7, 3);
      expect(bestBidOnGrid((r) => naiveDirectProfit(0.7, r, n), 0, 1, 4000)).toBeCloseTo((0.7 * (n - 1)) / n, 3);
    }
  });
});
