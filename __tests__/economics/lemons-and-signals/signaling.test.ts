import { describe, expect, it } from 'vitest';
import {
  displayCost,
  displaySchedule,
  intuitiveDeviation,
  leastCostSeparating,
  meanDisplayCost,
  poolingMax,
  poolingWage,
  requirementChoices,
  separatingPayoffs,
  separatingRange,
} from '@/lib/economics/lemons-and-signals/signaling';

const m = { low: 1, high: 2, costLow: 1, costHigh: 0.5, shareHigh: 0.5 };

describe('two-type signaling', () => {
  it('finds the separating range and the least-cost requirement', () => {
    expect(separatingRange(m)).toEqual([1, 2]);
    expect(leastCostSeparating(m)).toBe(1);
    expect(separatingPayoffs(m, 1)).toEqual({ high: 1.5, low: 1 });
  });

  it('classifies requirements', () => {
    expect(requirementChoices(m, 0.5).outcome).toBe('everyone');
    expect(requirementChoices(m, 1).outcome).toBe('separating');
    expect(requirementChoices(m, 1.6).outcome).toBe('separating');
    expect(requirementChoices(m, 2).outcome).toBe('separating');
    expect(requirementChoices(m, 2.5).outcome).toBe('nobody');
  });

  it('pools at the average wage', () => {
    expect(poolingWage(m)).toBe(1.5);
    expect(poolingMax(m)).toBe(0.5);
    // with 80% high types, pooling at zero (1.8) beats separating (1.5) for the high type too
    expect(poolingWage({ ...m, shareHigh: 0.8 })).toBeCloseTo(1.8, 12);
  });

  it('breaks pooling with the intuitive criterion', () => {
    // from a pool at zero, education between 0.5 and 1 is worth it only to a high type
    expect(intuitiveDeviation(m, 0)).toEqual([0.5, 1]);
  });
});

describe('peacock displays', () => {
  const birds = { lo: 1, hi: 2, gamma: 1 };
  it('solves s′(θ) = θ^γ from zero at the weakest bird', () => {
    expect(displaySchedule(birds, 1)).toBe(0);
    expect(displaySchedule(birds, 2)).toBe(1.5);
    expect(displayCost(birds, 2)).toBe(0.75);
  });

  it('averages the cost across the flock', () => {
    // ∫ from 1 to 2 of (θ² − 1)/(2θ) dθ = 3/4 − ln(2)/2
    expect(meanDisplayCost(birds)).toBeCloseTo(0.75 - Math.LN2 / 2, 8);
  });
});
