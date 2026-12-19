import { describe, expect, it } from 'vitest';
import {
  HAND_CATEGORIES,
  HAND_COUNTS,
  TOTAL_HANDS,
  birthdayGroup,
  birthdayShared,
  birthdayThreshold,
  classifyHand,
  dealHand,
  expectedSharedPairs,
  factorial,
  listSelections,
  selectionCount,
  type HandCategory,
  type SelectionMode,
} from '@/lib/probability/counting';
import { mulberry32 } from '@/lib/probability/random';

describe('selections', () => {
  it('match brute-force listing for every rule', () => {
    const modes: SelectionMode[] = ['ordered-without', 'unordered-without', 'ordered-with', 'unordered-with'];
    for (const mode of modes)
      for (let n = 0; n <= 6; n++)
        for (let k = 0; k <= 4; k++) expect(listSelections(n, k, mode).length, `${mode} ${n} ${k}`).toBe(selectionCount(n, k, mode));
  });

  it('gives the familiar values', () => {
    expect(factorial(10)).toBe(3_628_800);
    expect(selectionCount(52, 5, 'unordered-without')).toBe(2_598_960);
    expect(selectionCount(10, 3, 'ordered-without')).toBe(720);
    expect(selectionCount(3, 2, 'unordered-with')).toBe(6);
    expect(selectionCount(3, 5, 'ordered-without')).toBe(0);
  });
});

describe('birthday problem', () => {
  it('crosses one half at 23 people', () => {
    expect(birthdayShared(22)).toBeLessThan(0.5);
    expect(birthdayShared(23)).toBeCloseTo(0.507297, 6);
    expect(birthdayThreshold()).toBe(23);
    expect(birthdayShared(57)).toBeGreaterThan(0.99);
    expect(birthdayShared(366)).toBe(1);
    expect(birthdayThreshold(365, 0.99)).toBe(57);
  });

  it('agrees with simulation', () => {
    const rng = mulberry32(23);
    let hits = 0;
    const trials = 20_000;
    for (let i = 0; i < trials; i++) if (birthdayGroup(rng, 23).pair) hits++;
    expect(Math.abs(hits / trials - birthdayShared(23))).toBeLessThan(0.015);
  });

  it('expects about 0.69 shared pairs among 23', () => {
    expect(expectedSharedPairs(23)).toBeCloseTo(253 / 365, 10);
  });

  it('reports a real shared pair', () => {
    const rng = mulberry32(5);
    for (let i = 0; i < 200; i++) {
      const g = birthdayGroup(rng, 30);
      if (g.pair) expect(g.birthdays[g.pair[0]]).toBe(g.birthdays[g.pair[1]]);
      else expect(new Set(g.birthdays).size).toBe(30);
    }
  });
});

describe('poker hands', () => {
  it('formula counts sum to C(52, 5)', () => {
    expect(Object.values(HAND_COUNTS).reduce((a, b) => a + b, 0)).toBe(TOTAL_HANDS);
    expect(HAND_COUNTS['Full house']).toBe(3744);
    expect(HAND_COUNTS['Two pair']).toBe(123_552);
    expect(HAND_COUNTS['One pair']).toBe(1_098_240);
  });

  it('formula counts match classifying all 2,598,960 hands', () => {
    const tally = Object.fromEntries(HAND_CATEGORIES.map((c) => [c, 0])) as Record<HandCategory, number>;
    const hand = [0, 0, 0, 0, 0];
    for (let a = 0; a < 52; a++)
      for (let b = a + 1; b < 52; b++)
        for (let c = b + 1; c < 52; c++)
          for (let d = c + 1; d < 52; d++)
            for (let e = d + 1; e < 52; e++) {
              hand[0] = a;
              hand[1] = b;
              hand[2] = c;
              hand[3] = d;
              hand[4] = e;
              tally[classifyHand(hand)]++;
            }
    expect(tally).toEqual(HAND_COUNTS);
  }, 30_000);

  it('deals five distinct cards', () => {
    const rng = mulberry32(1);
    for (let i = 0; i < 500; i++) {
      const h = dealHand(rng);
      expect(new Set(h).size).toBe(5);
      expect(h.every((c) => c >= 0 && c < 52)).toBe(true);
    }
  });
});
