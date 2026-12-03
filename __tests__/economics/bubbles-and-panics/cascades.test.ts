import { describe, expect, it } from 'vitest';
import {
  cascadeOdds,
  cascadeOf,
  createLine,
  decide,
  majorityCorrect,
  nextPerson,
  publicBelief,
  releasePublicSignal,
  simulateLines,
} from '@/lib/economics/bubbles-and-panics/cascades';

describe('Bayesian choices', () => {
  it('turn evidence into beliefs', () => {
    expect(publicBelief(0, 0.7)).toBeCloseTo(0.5, 12);
    // one signal of accuracy q leaves you believing it with probability q
    expect(publicBelief(1, 0.7)).toBeCloseTo(0.7, 12);
    // two agreeing signals: 0.49 / (0.49 + 0.09)
    expect(publicBelief(2, 0.7)).toBeCloseTo(0.49 / 0.58, 12);
  });

  it('follow your own signal until the public evidence outweighs it', () => {
    expect(decide(0, 'B')).toBe('B');
    expect(decide(1, 'B')).toBe('B'); // a tie, broken by your own signal
    expect(decide(2, 'B')).toBe('A');
    expect(cascadeOf(1)).toBeNull();
    expect(cascadeOf(2)).toBe('A');
    expect(cascadeOf(-2)).toBe('B');
  });

  it('lock in after two matching choices and then stop learning', () => {
    const line = createLine({ q: 0.6, seed: 3 });
    for (let k = 0; k < 40; k++) nextPerson(line);
    const firstCopy = line.people.findIndex((p) => !p.informative);
    expect(firstCopy % 2).toBe(0);
    expect(line.people.slice(firstCopy).every((p) => p.choice === line.people[firstCopy].choice)).toBe(true);
    expect(Math.abs(line.evidence)).toBe(2);
  });

  it('can be broken by public information', () => {
    const line = createLine({ q: 0.6, seed: 1 });
    line.evidence = -2;
    // a report of accuracy 0.8 is worth ln 4 / ln 1.5 ≈ 3.42 private signals
    const says = releasePublicSignal(line, 0.8);
    expect(Math.abs(line.evidence + 2)).toBeCloseTo(Math.log(4) / Math.log(1.5), 9);
    expect(cascadeOf(line.evidence)).toBe(says);
  });
});

describe('the odds of a wrong cascade', () => {
  it('match the random-walk formula', () => {
    // q = 0.6: 0.36 / (0.36 + 0.16)
    expect(cascadeOdds(0.6).right).toBeCloseTo(0.36 / 0.52, 12);
    expect(cascadeOdds(0.6).noneAfter(4)).toBeCloseTo(0.48 ** 2, 12);
    const sim = simulateLines(0.6, 4000, 60, 9);
    expect(sim.none).toBe(0);
    expect(sim.wrong / 4000).toBeGreaterThan(0.28);
    expect(sim.wrong / 4000).toBeLessThan(0.34);
  });

  it('waste information a majority vote would use', () => {
    expect(majorityCorrect(0.6, 1)).toBeCloseTo(0.6, 12);
    // two signals: both right 0.36, a tie 0.48 split evenly
    expect(majorityCorrect(0.6, 2)).toBeCloseTo(0.6, 12);
    expect(majorityCorrect(0.6, 3)).toBeCloseTo(0.648, 12);
    expect(majorityCorrect(0.6, 21)).toBeGreaterThan(cascadeOdds(0.6).right + 0.1);
  });
});
