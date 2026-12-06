import { describe, expect, it } from 'vitest';
import {
  citySummary,
  proposerManipulation,
  randomSchoolMarket,
  receiverManipulation,
  receiversPartners,
} from '@/lib/auctions-and-market-design/matching';
import {
  BLOOD_TYPES,
  donorMatchChance,
  poolComposition,
  randomPool,
  solvePool,
  studyAtSize,
  subPool,
} from '@/lib/auctions-and-market-design/kidney';
import { expectedGains, FIRST_BEST, SECOND_BEST, trades } from '@/lib/auctions-and-market-design/mechanism';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';

// a market where receiver 0 gains by truncating her list
const proposers = [
  [0, 1, 2],
  [1, 0, 2],
  [0, 1, 2],
];
const receivers = [
  [1, 0, 2],
  [0, 1, 2],
  [0, 1, 2],
];

describe('lying in deferred acceptance', () => {
  it('lets a receiver gain by misreporting', () => {
    expect(receiversPartners(proposers, receivers)).toEqual([0, 1, 2]);
    const g = receiverManipulation(proposers, receivers, 0, 3);
    expect(g.truthful).toBe(0);
    expect(g.best).toBe(1);
    expect(g.report[0]).toBe(1);
  });

  it('never lets a proposer gain', () => {
    const rand = mulberry32(5);
    for (let t = 0; t < 30; t++) {
      const deal = () => Array.from({ length: 4 }, () => [0, 1, 2, 3].sort(() => rand() - 0.5));
      const P = deal();
      const R = deal();
      for (let p = 0; p < 4; p++) {
        const g = proposerManipulation(P, R, p, 4);
        expect(P[p].indexOf(g.best)).toBe(P[p].indexOf(g.truthful));
      }
    }
  });
});

describe('city simulation', () => {
  it('shows DA stable and unmanipulable, Boston gameable', () => {
    const m = randomSchoolMarket(mulberry32(3), 60, [10, 10, 10, 10, 10, 10], [1, 0.8, 0.6, 0.4, 0.2, 0], 0.6, 4);
    const da = citySummary('da', m, 6, 2);
    const bo = citySummary('boston', m, 6, 2);
    const ttc = citySummary('ttc', m, 6, 2);
    expect(da.justifiedEnvy).toBe(0);
    expect(da.couldGain).toBe(0);
    expect(ttc.couldGain).toBe(0);
    expect(bo.firstChoice).toBeGreaterThanOrEqual(da.firstChoice);
    expect(bo.couldGain).toBeGreaterThan(0);
  });

  it('stays finite at the extremes', () => {
    for (const [n, noise, len] of [
      [10, 0, 1],
      [120, 2, 6],
      [120, 0, 1],
    ] as const) {
      const m = randomSchoolMarket(mulberry32(1), n, [3, 3, 3, 3, 3, 3], [1, 0.8, 0.6, 0.4, 0.2, 0], noise, len);
      for (const mech of ['boston', 'da', 'ttc'] as const) {
        const s = citySummary(mech, m, 10, 2);
        expect(Number.isFinite(s.firstChoice) && s.unassigned >= 0 && s.unassigned <= 1).toBe(true);
      }
    }
  });
});

describe('blood-type barriers', () => {
  it('knows O patients can only take O kidneys and AB patients take any', () => {
    expect(donorMatchChance('O', 0)).toBeCloseTo(0.44, 12);
    expect(donorMatchChance('AB', 0)).toBeCloseTo(1, 12);
    expect(donorMatchChance('A', 0.9)).toBeCloseTo(0.086, 12);
  });

  it('over-represents O patients in the pool', () => {
    const c = poolComposition();
    expect(BLOOD_TYPES.reduce((s, t) => s + c[t].pool, 0)).toBeCloseTo(1, 12);
    expect(c.O.pool).toBeGreaterThan(c.O.population);
    expect(c.AB.pool).toBeLessThan(c.AB.population);
  });
});

describe('cycle study', () => {
  it('gains from longer cycles and chains', () => {
    const r = studyAtSize(mulberry32(8), 12, 20);
    expect(r[1]).toBeGreaterThanOrEqual(r[0]);
    expect(r[2]).toBeGreaterThanOrEqual(r[1]);
    r.forEach((x) => expect(x).toBeLessThanOrEqual(1));
  });

  it('solves the largest pools the solver demo allows quickly and exactly', () => {
    const t0 = performance.now();
    for (let seed = 1; seed <= 6; seed++) {
      const { pool, edges } = randomPool(mulberry32(seed), 16, 2);
      const s = solvePool(pool, edges, 4, 4);
      expect(s.exact).toBe(true);
    }
    expect(performance.now() - t0).toBeLessThan(6000);
  });
});

describe('bilateral trade mechanisms', () => {
  it('trades in the right regions and ranks the gains', () => {
    expect(trades('first-best', 0.3, 0.31)).toBe(true);
    expect(trades('double-auction', 0.3, 0.5)).toBe(false);
    expect(trades('double-auction', 0.3, 0.56)).toBe(true);
    expect(trades('posted-price', 0.3, 0.6, 0.5)).toBe(true);
    expect(trades('posted-price', 0.55, 0.9, 0.5)).toBe(false);
    expect(expectedGains('first-best')).toBe(FIRST_BEST);
    expect(expectedGains('double-auction')).toBe(SECOND_BEST);
    expect(expectedGains('posted-price', 0)).toBe(0);
    expect(expectedGains('posted-price', 1)).toBe(0);
  });
});

describe('city simulation speed', () => {
  it('summarises the largest city quickly', () => {
    const t0 = performance.now();
    const m = randomSchoolMarket(mulberry32(9), 120, [20, 20, 20, 20, 20, 20], [1, 0.8, 0.6, 0.4, 0.2, 0], 0.3, 6);
    for (const mech of ['boston', 'da', 'ttc'] as const) citySummary(mech, m, 10, 2);
    expect(performance.now() - t0).toBeLessThan(3000);
  });
});

describe('sub-pools', () => {
  it('renumbers and never gains transplants by removing people', () => {
    const { pool, edges } = randomPool(mulberry32(12), 12, 1);
    const full = solvePool(pool, edges, 3, 3).transplants;
    const sub = subPool(pool, edges, new Set([0, 5]));
    expect(sub.pool).toHaveLength(pool.length - 2);
    sub.pool.forEach((p, k) => expect(p.id).toBe(k));
    expect(sub.original).not.toContain(5);
    expect(solvePool(sub.pool, sub.edges, 3, 3).transplants).toBeLessThanOrEqual(full);
  });

  it('stays exact and fast at the solver demo maximum: 18 pairs, 2 altruists, 4-cycles, 4-chains', () => {
    const t0 = performance.now();
    let worst = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const { pool, edges } = randomPool(mulberry32(seed), 18, 2);
      const s = solvePool(pool, edges, 4, 4);
      expect(s.exact).toBe(true);
      worst = Math.max(worst, s.nodesVisited);
    }
    expect(worst).toBeLessThan(400_000);
    expect(performance.now() - t0).toBeLessThan(10000);
  });
});

describe('city summary with short lists', () => {
  it('never counts an unassigned student as a top-three placement', () => {
    // three students each list only school 0, which has one seat
    const m = { studentPrefs: [[0], [0], [0]], schoolPriorities: [[0, 1, 2]], capacities: [1] };
    for (const mech of ['boston', 'da', 'ttc'] as const) {
      const s = citySummary(mech, m, 1, 1);
      expect(s.unassigned).toBeCloseTo(2 / 3);
      expect(s.topThree).toBeCloseTo(1 / 3);
      expect(s.firstChoice).toBeCloseTo(1 / 3);
    }
  });
});
