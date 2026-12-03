import { describe, expect, it } from 'vitest';
import {
  createCrowd,
  expectedTarget,
  hierarchyGuesses,
  judge,
  levelKGuess,
  playRounds,
  poissonShares,
} from '@/lib/economics/bubbles-and-panics/beauty-contest';

describe('level-k reasoning', () => {
  it('multiplies by p at every step', () => {
    expect(levelKGuess(0, 2 / 3)).toBe(50);
    expect(levelKGuess(1, 2 / 3)).toBeCloseTo(33.333, 3);
    expect(levelKGuess(2, 2 / 3)).toBeCloseTo(22.222, 3);
    expect(levelKGuess(3, 2 / 3)).toBeCloseTo(14.815, 3);
    expect(levelKGuess(2, 1 / 2)).toBe(12.5);
  });
});

describe('cognitive hierarchy', () => {
  it('uses Poisson shares of levels', () => {
    const f = poissonShares(1.5, 40);
    expect(f.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    expect(f[0]).toBeCloseTo(Math.exp(-1.5), 9);
    expect(f[1] / f[0]).toBeCloseTo(1.5, 9);
  });

  it('best-responds to the mix of lower levels', () => {
    // level 2 faces levels 0 and 1 in the ratio 1 : τ = 1 : 1.5, so the average
    // it expects is (50 + 1.5 · 33.33) / 2.5 = 40, and it picks 2/3 of that
    const g = hierarchyGuesses(1.5, 2 / 3, 3);
    expect(g[0]).toBe(50);
    expect(g[1]).toBeCloseTo(100 / 3, 9);
    expect(g[2]).toBeCloseTo(80 / 3, 9);
  });

  it('wins with lower numbers when the crowd thinks further ahead', () => {
    expect(expectedTarget('hierarchy', 3, 2 / 3, 8)).toBeLessThan(expectedTarget('hierarchy', 1, 2 / 3, 8));
  });
});

describe('the contest', () => {
  it('finds the average, the target and the winner', () => {
    const r = judge([0, 30, 60], 2 / 3);
    expect(r.mean).toBe(30);
    expect(r.target).toBe(20);
    expect(r.winner).toBe(1);
  });

  it('draws a crowd whose average lands in the range seen in experiments', () => {
    const crowd = createCrowd({ n: 2000, tau: 1.5, seed: 4 });
    const { mean } = judge(
      crowd.map((c) => c.guess),
      2 / 3
    );
    expect(mean).toBeGreaterThan(25);
    expect(mean).toBeLessThan(45);
    expect(crowd.every((c) => c.guess >= 0 && c.guess <= 100)).toBe(true);
  });

  it('slides toward zero with repeated play', () => {
    const crowd = createCrowd({ n: 300, seed: 2 });
    const rounds = playRounds(crowd, 2 / 3, 12, 5);
    const means = rounds.map((g) => g.reduce((a, b) => a + b, 0) / g.length);
    for (let r = 1; r < means.length; r++) expect(means[r]).toBeLessThan(means[r - 1]);
    expect(means[11]).toBeLessThan(1);
  });
});
