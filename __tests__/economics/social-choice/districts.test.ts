import { describe, expect, it } from 'vitest';
import {
  DISTRICTS,
  PLAN_PRESETS,
  VOTERS,
  districtShares,
  districtTallies,
  efficiencyGap,
  isContiguous,
  isLegalPlan,
  parsePlan,
  recomStep,
  seats,
  seatsAtVoteShare,
} from '@/lib/economics/social-choice/districts';
import { seededRandom } from '@/lib/economics/social-choice/profiles';

const preset = (id: string) => PLAN_PRESETS.find((p) => p.id === id)!.plan;

describe('districting', () => {
  it('has 44 party A voters out of 100', () => {
    expect(VOTERS.filter((v) => v === 0)).toHaveLength(44);
  });

  it('computes wasted votes for a hand-checked plan', () => {
    // two districts of 10: A wins 6–4 and loses 2–8
    const t = [
      { a: 6, b: 4, size: 10 },
      { a: 2, b: 8, size: 10 },
    ];
    // A wastes 1 + 2 = 3, B wastes 4 + 3 = 7: gap (3 − 7)/20 = −0.2
    expect(efficiencyGap(t)).toBeCloseTo(-0.2, 12);
    expect(seats(t)).toEqual({ a: 1, b: 1, tied: 0 });
  });

  it('swings the same voters from 3 seats to 0 by redrawing lines', () => {
    for (const p of PLAN_PRESETS) expect(isLegalPlan(p.plan)).toBe(true);
    const result = (id: string) => seats(districtTallies(VOTERS, preset(id))).a;
    expect(result('blocks')).toBe(2);
    expect(result('stripes')).toBe(1);
    expect(result('favour-a')).toBe(3);
    expect(result('favour-b')).toBe(0);
    expect(efficiencyGap(districtTallies(VOTERS, preset('favour-b')))).toBeGreaterThan(0.3);
    expect(efficiencyGap(districtTallies(VOTERS, preset('favour-a')))).toBeLessThan(-0.15);
  });

  it('detects broken districts', () => {
    const plan = parsePlan(['0000000000', '1111111111']);
    expect(isContiguous(plan, 0)).toBe(true);
    const split = parsePlan(['0110000000', '1111111111']);
    expect(isContiguous([...split, ...new Array(80).fill(2)], 0)).toBe(false);
  });

  it('draws a seats–votes curve by uniform swing', () => {
    const shares = [0.3, 0.45, 0.55, 0.6];
    expect(seatsAtVoteShare(shares, 0.475, 0.475)).toBe(2);
    expect(seatsAtVoteShare(shares, 0.475, 0.525)).toBe(2.5); // one district lands exactly on 50%
    expect(seatsAtVoteShare(shares, 0.475, 0.53)).toBe(3);
    expect(seatsAtVoteShare(shares, 0.475, 0.425)).toBe(1.5);
    expect(districtShares([{ a: 3, b: 1, size: 4 }])).toEqual([0.75]);
  });

  it('keeps plans legal along the ReCom chain', () => {
    const rand = seededRandom(5);
    let plan = [...preset('stripes')];
    let changed = 0;
    for (let i = 0; i < 200; i++) {
      const next = recomStep(plan, rand);
      if (next.some((d, k) => d !== plan[k])) changed++;
      plan = next;
      expect(isLegalPlan(plan, DISTRICTS)).toBe(true);
    }
    expect(changed).toBeGreaterThan(100);
  });
});
