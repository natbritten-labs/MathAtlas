import { describe, expect, it } from 'vitest';
import {
  EMPTY,
  GROUP_A,
  GROUP_B,
  checkerboardCity,
  createCity,
  discontented,
  dissimilarityIndex,
  isContent,
  measureCity,
  neighbourCounts,
  runToRest,
  schellingStep,
  type City,
} from '@/lib/economics/emergent-economies/schelling';
import { makeRng } from '@/lib/economics/emergent-economies/stats';

function cityFrom(rows: string[]): City {
  const size = rows.length;
  const cells = new Uint8Array(size * size);
  rows.forEach((row, y) => [...row].forEach((ch, x) => (cells[y * size + x] = ch === 'A' ? GROUP_A : ch === 'B' ? GROUP_B : EMPTY)));
  return { size, cells, rng: makeRng(1) };
}

function counts(city: City) {
  let a = 0;
  let b = 0;
  for (const c of city.cells) if (c === GROUP_A) a++; else if (c === GROUP_B) b++;
  return [a, b];
}

describe('neighbourhoods', () => {
  it('counts the eight surrounding cells, wrapping at the edges', () => {
    const city = cityFrom(['A.B.', '....', '....', 'B..A']);
    // the top-left A sees, across the wrap, the bottom-right A, the bottom-left B, and nothing else
    expect(neighbourCounts(city, 0)).toEqual({ like: 1, occupied: 2 });
    // judging an empty cell for a would-be group-B resident: two Bs and an A around it
    expect(neighbourCounts(city, 1, GROUP_B)).toEqual({ like: 2, occupied: 3 });
  });

  it('is content exactly at the threshold, and with no neighbours at all', () => {
    const city = cityFrom(['AAB..', 'BAB..', 'BB...', '.....', '...A.']);
    // centre A at (1,1): like = 2 of 7 occupied
    expect(neighbourCounts(city, 6)).toEqual({ like: 2, occupied: 7 });
    expect(isContent(city, 6, [2 / 7, 0.5])).toBe(true);
    expect(isContent(city, 6, [0.3, 0.5])).toBe(false);
    const lone = cityFrom(['....', '.A..', '....', '....']);
    expect(isContent(lone, 5, [1, 1])).toBe(true);
  });
});

describe('the integrated checkerboard', () => {
  it('is an equilibrium for anyone wanting at most half like neighbours, and collapses just above', () => {
    const city = checkerboardCity(20, 0);
    expect(measureCity(city, [0.5, 0.5]).similarity).toBeCloseTo(0.5, 12);
    expect(discontented(city, [0.5, 0.5]).length).toBe(0);
    expect(discontented(city, [0.51, 0.51]).length).toBe(400);
  });
});

describe('Schelling dynamics', () => {
  it('moves agents without creating or destroying any', () => {
    const city = createCity(30, { seed: 4 });
    const before = counts(city);
    for (let k = 0; k < 10; k++) schellingStep(city, { thresholds: [0.5, 0.5], rule: 'random' });
    expect(counts(city)).toEqual(before);
  });

  it('leaves everyone in place when nobody minds their neighbours', () => {
    const city = createCity(30, { seed: 2 });
    expect(runToRest(city, { thresholds: [0, 0], rule: 'random' }, 10)).toEqual({ rounds: 0, settled: true });
  });

  it('sorts a random city into a segregated one from a mild 3-in-8 preference', () => {
    const city = createCity(40, { seed: 3 });
    const before = measureCity(city, [0.375, 0.375]);
    expect(before.similarity).toBeGreaterThan(0.45);
    expect(before.similarity).toBeLessThan(0.55);
    const { settled } = runToRest(city, { thresholds: [0.375, 0.375], rule: 'random' }, 200);
    const after = measureCity(city, [0.375, 0.375]);
    expect(settled).toBe(true);
    expect(after.discontentedShare).toBe(0);
    // everyone asked for 37.5% like neighbours, and on average they now have about three quarters
    expect(after.similarity).toBeGreaterThan(0.7);
    expect(dissimilarityIndex(city, 5)).toBeGreaterThan(dissimilarityIndex(createCity(40, { seed: 3 }), 5) + 0.15);
  });

  it('settles faster when movers choose places where they would be content', () => {
    const rules = { thresholds: [0.5, 0.5] as const };
    const restless = runToRest(createCity(40, { seed: 3 }), { ...rules, rule: 'random' }, 300);
    const choosy = runToRest(createCity(40, { seed: 3 }), { ...rules, rule: 'content' }, 300);
    expect(choosy.rounds).toBeLessThan(restless.rounds);
  });

  it('is repeatable for a given seed', () => {
    const run = () => {
      const city = createCity(25, { seed: 9 });
      runToRest(city, { thresholds: [0.5, 0.3], rule: 'random' }, 50);
      return Array.from(city.cells);
    };
    expect(run()).toEqual(run());
  });
});

describe('dissimilarity index', () => {
  it('is 1 for two separate halves and 0 when every tract matches the city', () => {
    const halves = cityFrom(['AABB', 'AABB', 'AABB', 'AABB']);
    expect(dissimilarityIndex(halves, 2)).toBe(1);
    expect(dissimilarityIndex(checkerboardCity(8, 0), 2)).toBe(0);
  });
});
