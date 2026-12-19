import { describe, expect, it } from 'vitest';
import {
  BOARD,
  ONEGIN,
  boardFinishDistribution,
  boardMatrix,
  boardMove,
  expectedStepsToAbsorb,
  normaliseRows,
  occupancy,
  oneginChain,
  pageRank,
  pairCounts,
  playBoard,
  powerIterate,
  simulateChain,
  solve,
  stationary,
  surf,
  tvDistance,
} from '@/lib/probability/markov';
import {
  INTEGRANDS,
  LAZZARINI,
  buffonProbability,
  dropNeedle,
  importanceEstimate,
  importanceVariance,
  piEstimate,
  piFromNeedles,
  throwDarts,
} from '@/lib/probability/monte-carlo';
import {
  BERTRAND_ANSWERS,
  doublingConditionalOther,
  envelopeGame,
  randomChord,
  reliability,
  testRetest,
  topGroup,
  type ChordMethod,
} from '@/lib/probability/paradoxes';
import {
  axiomCheck,
  coverIntervals,
  measure,
  playOut,
  pointsShare,
  pointsShareRecursive,
  rationals,
  unionLength,
} from '@/lib/probability/foundations';
import { mulberry32 } from '@/lib/probability/random';

const WEATHER = [
  [0.7, 0.2, 0.1],
  [0.3, 0.4, 0.3],
  [0.2, 0.3, 0.5],
];

describe('Markov chains', () => {
  it('solves linear systems', () => {
    expect(solve([[2, 1], [1, 3]], [3, 5])!.map((v) => +v.toFixed(12))).toEqual([0.8, 1.4]);
    expect(solve([[1, 2], [2, 4]], [1, 2])).toBeNull();
  });

  it('the stationary distribution: linear solve, power iteration and long runs agree', () => {
    const pi = stationary(WEATHER)!;
    expect(pi.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    const it = powerIterate(WEATHER, [1, 0, 0]);
    expect(tvDistance(pi, it.pi)).toBeLessThan(1e-10);
    const path = simulateChain(mulberry32(1), WEATHER, 0, 200_000);
    expect(tvDistance(occupancy(path, 3), pi)).toBeLessThan(0.01);
  });

  it('a reducible chain has no unique stationary distribution', () => {
    expect(stationary([[1, 0], [0, 1]])).toBeNull();
    expect(normaliseRows([[0, 0], [2, 2]])).toEqual([[1, 0], [0.5, 0.5]]);
  });

  it('the board: expected turns from the fundamental matrix match the exact distribution and play', () => {
    const P = boardMatrix(BOARD);
    P.forEach((row) => expect(row.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12));
    const t = expectedStepsToAbsorb(P, P.map((_, i) => i === BOARD.size));
    const d = boardFinishDistribution(BOARD, 2000);
    expect(d.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
    expect(d.reduce((s, p, k) => s + k * p, 0)).toBeCloseTo(t[0], 6);
    const rng = mulberry32(30);
    let turns = 0;
    for (let i = 0; i < 20_000; i++) turns += playBoard(rng, BOARD).length - 1;
    expect(Math.abs(turns / 20_000 / t[0] - 1)).toBeLessThan(0.02);
    expect(boardMove(BOARD, 0, 3)).toBe(12);
    expect(boardMove(BOARD, 28, 6)).toBe(30);
    expect(boardMove({ ...BOARD, exact: true }, 28, 6)).toBe(28);
  });

  it('PageRank agrees with a random surfer and sums to 1', () => {
    const links = [[1, 2], [2], [0], [0, 2], []];
    const pr = pageRank(links, 0.85);
    expect(pr.pi.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    const visits = surf(mulberry32(2), links, 0.85, 400_000);
    expect(tvDistance(visits.map((v) => v / 400_000), pr.pi)).toBeLessThan(0.01);
    expect(tvDistance(pr.pi, stationary(pr.matrix)!)).toBeLessThan(1e-10);
  });

  it('Markov’s Onegin chain: 0.128 and 0.663, stationary share 0.432', () => {
    const { P, vowelShare } = oneginChain();
    expect(P[0][0]).toBeCloseTo(0.128, 3);
    expect(P[1][0]).toBeCloseTo(0.663, 3);
    expect(stationary(P)![0]).toBeCloseTo(vowelShare, 3);
    expect(ONEGIN.vv + ONEGIN.cc + ONEGIN.mixed).toBe(20_000);
    // Under independence about 3,731 of the 19,999 pairs would be vowel–vowel, against 1,104 counted.
    expect(Math.round(19_999 * vowelShare ** 2)).toBe(3731);
    const seq = simulateChain(mulberry32(3), P, 0, 199_999);
    const c = pairCounts(seq);
    expect(c.vv / 200_000).toBeCloseTo(ONEGIN.vv / ONEGIN.letters, 2);
  });
});

describe('Monte Carlo', () => {
  it('darts estimate π with error about the standard error', () => {
    const n = 400_000;
    const inside = throwDarts(mulberry32(1), n);
    const e = piEstimate(inside, n);
    expect(Math.abs(e.estimate - Math.PI)).toBeLessThan(4 * e.standardError);
    expect(e.standardError).toBeCloseTo(4 * Math.sqrt((Math.PI / 4) * (1 - Math.PI / 4) / n), 12);
  });

  it('Buffon: crossing frequency matches 2L/(πd), and the long-needle formula', () => {
    for (const L of [0.5, 1, 1.7, 3]) {
      const rng = mulberry32(Math.round(L * 10));
      let c = 0;
      const n = 200_000;
      for (let i = 0; i < n; i++) if (dropNeedle(rng, L, 1, 50, 50).crosses) c++;
      expect(Math.abs(c / n - buffonProbability(L, 1)), String(L)).toBeLessThan(0.005);
    }
    expect(buffonProbability(1, 1)).toBeCloseTo(2 / Math.PI, 12);
    expect(buffonProbability(1 + 1e-9, 1)).toBeCloseTo(2 / Math.PI, 6);
  });

  it('Lazzarini’s figures give 355/113', () => {
    expect(piFromNeedles(LAZZARINI.ratio, 1, LAZZARINI.throws, LAZZARINI.crossings)).toBeCloseTo(355 / 113, 12);
  });

  it('importance sampling is unbiased, and a good proposal cuts the variance', () => {
    for (const f of INTEGRANDS) {
      const plain = importanceEstimate(mulberry32(5), f.f, 0, 200_000);
      expect(Math.abs(plain.estimate - f.exact), f.id).toBeLessThan(5 * plain.standardError + 1e-12);
      expect(plain.perSampleSd ** 2 / importanceVariance(f.f, f.exact, 0), f.id).toBeCloseTo(1, 1);
    }
    const power = INTEGRANDS.find((f) => f.id === 'power')!;
    expect(importanceVariance(power.f, power.exact, 8)).toBeLessThan(1e-12);
    expect(importanceVariance(power.f, power.exact, 4)).toBeLessThan(importanceVariance(power.f, power.exact, 0) / 5);
    const peak = INTEGRANDS.find((f) => f.id === 'peak')!;
    expect(peak.exact).toBeCloseTo(Math.sqrt(Math.PI / 200) * 0.9772499, 6);
  });
});

describe('paradoxes', () => {
  it('regression to the mean: the top group falls back by the reliability factor', () => {
    const scores = testRetest(mulberry32(1), 50_000, 1);
    const top = topGroup(scores, 0.1);
    expect(top.secondMean / top.firstMean).toBeCloseTo(reliability(1), 1);
    expect(top.secondMean).toBeLessThan(top.firstMean);
    expect(reliability(0)).toBe(1);
  });

  it('Bertrand’s three methods give 1/3, 1/2 and 1/4', () => {
    for (const m of ['endpoints', 'radius', 'midpoint'] as ChordMethod[]) {
      const rng = mulberry32(m.length);
      let long = 0;
      for (let i = 0; i < 100_000; i++) {
        const c = randomChord(rng, m);
        expect(Math.abs(Math.hypot(c.x1, c.y1) - 1)).toBeLessThan(1e-9);
        if (c.length > Math.sqrt(3)) long++;
      }
      expect(Math.abs(long / 100_000 - BERTRAND_ANSWERS[m]), m).toBeLessThan(0.006);
    }
  });

  it('two envelopes: switching blindly gains nothing, a threshold gains', () => {
    const play = (strategy: 'never' | 'always' | 'threshold' | 'random-threshold', prior: 'uniform' | 'doubling', T = 100) => {
      const rng = mulberry32(42);
      let wins = 0;
      for (let i = 0; i < 100_000; i++) if (envelopeGame(rng, prior, strategy, T).won) wins++;
      return wins / 100_000;
    };
    expect(Math.abs(play('always', 'uniform') - 0.5)).toBeLessThan(0.01);
    expect(Math.abs(play('never', 'uniform') - 0.5)).toBeLessThan(0.01);
    expect(play('threshold', 'uniform', 100)).toBeGreaterThan(0.7);
    expect(play('random-threshold', 'doubling', 8)).toBeGreaterThan(0.53);
    expect(doublingConditionalOther(3) / 8).toBeCloseTo(1.1, 12);
    expect(doublingConditionalOther(0)).toBe(2);
  });
});

describe('foundations', () => {
  it('the problem of points: Fermat’s count equals Pascal’s recursion and play', () => {
    expect(pointsShare(1, 2)).toBeCloseTo(3 / 4, 12);
    expect(pointsShare(2, 3)).toBeCloseTo(11 / 16, 12);
    for (const [a, b, p] of [
      [3, 5, 0.5],
      [4, 2, 0.6],
      [7, 7, 0.45],
    ])
      expect(pointsShare(a, b, p)).toBeCloseTo(pointsShareRecursive(a, b, p), 12);
    const rng = mulberry32(1);
    let wins = 0;
    for (let i = 0; i < 50_000; i++) if (playOut(rng, 2, 3)) wins++;
    expect(Math.abs(wins / 50_000 - 11 / 16)).toBeLessThan(0.01);
    expect(pointsShare(0, 3)).toBe(1);
  });

  it('checks the axioms', () => {
    expect(axiomCheck([0.5, 0.25, 0.25])).toMatchObject({ nonNegative: true, normalised: true });
    expect(axiomCheck([0.5, -0.1, 0.6]).nonNegative).toBe(false);
    expect(measure([0.5, 0.25, 0.25], new Set([0, 2]))).toBe(0.75);
  });

  it('covers the rationals with total length below ε', () => {
    const r = rationals(11);
    expect(r.map((x) => `${x.p}/${x.q}`)).toEqual(['0/1', '1/1', '1/2', '1/3', '2/3', '1/4', '3/4', '1/5', '2/5', '3/5', '4/5']);
    const cover = coverIntervals(2000, 0.1);
    expect(cover.reduce((s, c) => s + c.length, 0)).toBeLessThanOrEqual(0.1);
    expect(unionLength(cover)).toBeLessThan(0.1);
    expect(unionLength([{ lo: 0.1, hi: 0.3 }, { lo: 0.2, hi: 0.4 }, { lo: 0.9, hi: 1.2 }])).toBeCloseTo(0.4, 12);
  });
});
