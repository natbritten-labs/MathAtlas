import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/rl/random';
import {
  BernoulliBandit,
  EpsilonGreedyAgent,
  GradientBanditAgent,
  GreedyAgent,
  RegretExperiment,
  ThompsonAgent,
  UCBAgent,
  betaPdf,
  klBernoulli,
  laiRobbinsBound,
  laiRobbinsConstant,
  makeArms,
  runAgent,
  thompsonPickProbabilities,
  uniformRegret,
  type MethodSpec,
} from '@/lib/rl/bandits';

/** The Regret Race defaults: 5 arms, easy gaps, 5000 pulls, 200 runs. */
const RACE_ARMS = makeArms(5, 'easy', mulberry32(1));

describe('environments', () => {
  it('Bernoulli arms pay at their rates', () => {
    const b = new BernoulliBandit([0.2, 0.7]);
    const rng = mulberry32(3);
    let wins = 0;
    for (let i = 0; i < 20000; i++) wins += b.pull(1, rng);
    expect(Math.abs(wins / 20000 - 0.7)).toBeLessThan(0.015);
    expect(b.bestArm).toBe(1);
    expect(b.gap(0)).toBeCloseTo(0.5);
  });

  it('makeArms gives a unique best arm in every difficulty', () => {
    for (const d of ['easy', 'medium', 'hard'] as const) {
      for (let seed = 1; seed <= 20; seed++) {
        const probs = makeArms(8, d, mulberry32(seed));
        expect(probs).toHaveLength(8);
        const best = Math.max(...probs);
        expect(probs.filter((p) => p === best)).toHaveLength(1);
        for (const p of probs) expect(p > 0 && p < 1).toBe(true);
      }
    }
  });
});

describe('agents', () => {
  it('Thompson posterior counts are prior + wins and prior + losses', () => {
    const a = new ThompsonAgent(3);
    a.update(0, 1);
    a.update(0, 1);
    a.update(0, 0);
    a.update(2, 0);
    expect(a.posteriors()).toEqual([
      { a: 3, b: 2 },
      { a: 1, b: 1 },
      { a: 1, b: 2 },
    ]);
    expect(a.t).toBe(4);
  });

  it('UCB1 indices are mean + √(2 ln t / n), and untried arms come first', () => {
    const a = new UCBAgent(3);
    const rng = mulberry32(1);
    const first = new Set([a.select(rng)]);
    a.update([...first][0], 1);
    const second = a.select(rng);
    expect(first.has(second)).toBe(false);
    const b = new UCBAgent(2);
    b.update(0, 1);
    b.update(0, 0);
    b.update(1, 1);
    const idx = b.indices();
    expect(idx[0]).toBeCloseTo(0.5 + Math.sqrt((2 * Math.log(3)) / 2), 12);
    expect(idx[1]).toBeCloseTo(1 + Math.sqrt(2 * Math.log(3)), 12);
  });

  it('runs are deterministic for a seed', () => {
    const bandit = new BernoulliBandit([0.3, 0.5, 0.6]);
    const run = () => runAgent(new ThompsonAgent(3), bandit, 300, mulberry32(42));
    expect(Array.from(run())).toEqual(Array.from(run()));
    const exp = () => {
      const e = new RegretExperiment({ probs: [0.3, 0.6], horizon: 100, runs: 5, methods: [{ kind: 'ucb' }], seed: 9 });
      while (e.step(1e9));
      return Array.from(e.regretSum[0]);
    };
    expect(exp()).toEqual(exp());
  });

  it('pure greedy locks onto a bad arm in a sizeable share of runs', () => {
    const bandit = new BernoulliBandit([0.4, 0.5, 0.6]);
    let stuck = 0;
    for (let r = 0; r < 300; r++) {
      const a = new GreedyAgent(3);
      runAgent(a, bandit, 1000, mulberry32(r + 1));
      if (a.counts[2] < 500) stuck++;
    }
    expect(stuck / 300).toBeGreaterThan(0.15);
  });

  it('decaying ε fades and the gradient bandit learns the best arm', () => {
    const e = new EpsilonGreedyAgent(4, 0.5, 10);
    e.t = 1000;
    expect(e.currentEpsilon()).toBeCloseTo(0.01);
    const g = new GradientBanditAgent(3, 0.1);
    runAgent(g, new BernoulliBandit([0.2, 0.5, 0.8]), 3000, mulberry32(5));
    expect(g.policy()[2]).toBeGreaterThan(0.8);
  });
});

describe('regret', () => {
  const methods: MethodSpec[] = [{ kind: 'epsilonGreedy', epsilon: 0.1 }, { kind: 'ucb' }, { kind: 'thompson' }];
  const exp = new RegretExperiment({ probs: RACE_ARMS, horizon: 5000, runs: 100, methods, seed: 1 });
  while (exp.step(1e9));

  it('UCB1 and Thompson beat ε-greedy(0.1) at T = 5000 and are far below linear', () => {
    const eps = exp.meanRegret(0, 5000);
    const ucb = exp.meanRegret(1, 5000);
    const ts = exp.meanRegret(2, 5000);
    const linear = uniformRegret(RACE_ARMS, 5000);
    expect(ucb).toBeLessThan(0.75 * eps);
    expect(ts).toBeLessThan(0.25 * eps);
    expect(ucb).toBeLessThan(0.1 * linear);
    expect(ts).toBeLessThan(0.02 * linear);
  });

  it('Thompson regret grows sublinearly; ε-greedy(0.1) grows linearly', () => {
    const ts = exp.meanRegret(2, 4000) / exp.meanRegret(2, 1000);
    const eps = exp.meanRegret(0, 4000) / exp.meanRegret(0, 1000);
    expect(ts).toBeLessThan(1.6);
    expect(eps).toBeGreaterThan(2.8);
  });

  it('Thompson ends up on the best arm almost always', () => {
    expect(exp.bestFraction(2, 5000)).toBeGreaterThan(0.95);
  });
});

describe('theory', () => {
  it('Bernoulli KL matches known values', () => {
    expect(klBernoulli(0.5, 0.5)).toBe(0);
    expect(klBernoulli(0.5, 0.25)).toBeCloseTo(0.5 * Math.log(2) + 0.5 * Math.log(0.5 / 0.75), 12);
    expect(klBernoulli(0, 0.5)).toBeCloseTo(Math.log(2), 12);
    expect(klBernoulli(0.2, 0.8)).toBeCloseTo(0.6 * Math.log(4), 12);
  });

  it('Lai–Robbins constant sums Δ / KL over the suboptimal arms', () => {
    const c = laiRobbinsConstant([0.5, 0.25, 0.75]);
    const expected = 0.25 / klBernoulli(0.5, 0.75) + 0.5 / klBernoulli(0.25, 0.75);
    expect(c).toBeCloseTo(expected, 12);
    expect(laiRobbinsBound([0.5, 0.25, 0.75], Math.E ** 2)).toBeCloseTo(2 * expected, 10);
  });

  it('Beta density integrates to 1', () => {
    for (const [a, b] of [
      [1, 1],
      [3, 2],
      [20, 7],
    ]) {
      let s = 0;
      const n = 4000;
      for (let i = 0; i < n; i++) s += betaPdf((i + 0.5) / n, a, b) / n;
      expect(s).toBeCloseTo(1, 4);
    }
  });

  it('Thompson pick probabilities sum to 1 and favour the stronger posterior', () => {
    const p = thompsonPickProbabilities(
      [
        { a: 30, b: 10 },
        { a: 10, b: 30 },
        { a: 1, b: 1 },
      ],
      2000,
      mulberry32(2)
    );
    expect(p.reduce((s, x) => s + x, 0)).toBeCloseTo(1, 12);
    expect(p[0]).toBeGreaterThan(0.7);
    expect(p[1]).toBeLessThan(0.02);
  });
});

describe('demo defaults', () => {
  it('the Regret Race default (5 arms, 5000 pulls, 200 runs, 6 methods) finishes (timing is logged, not asserted)', () => {
    const methods: MethodSpec[] = [
      { kind: 'greedy' },
      { kind: 'epsilonGreedy', epsilon: 0.01 },
      { kind: 'epsilonGreedy', epsilon: 0.1 },
      { kind: 'epsilonGreedy', epsilon: 0.05 },
      { kind: 'ucb' },
      { kind: 'thompson' },
    ];
    const e = new RegretExperiment({ probs: RACE_ARMS, horizon: 5000, runs: 200, methods, seed: 1 });
    const t0 = performance.now();
    while (e.step(1e9));
    const ms = performance.now() - t0;
    console.log(`Regret Race default: ${ms.toFixed(0)} ms headless`);
    // the story the chart tells: Thompson lowest, then UCB1, with ε = 0.1 bending upwards
    expect(e.meanRegret(5, 5000)).toBeLessThan(e.meanRegret(4, 5000));
    expect(e.meanRegret(4, 5000)).toBeLessThan(e.meanRegret(2, 5000));
  }, 30_000);

  it('Beliefs at Work: at the default 5 pulls/s, Thompson favours the best arm within 30 s (150 pulls)', () => {
    const bandit = new BernoulliBandit([0.3, 0.5, 0.65, 0.45]);
    let share = 0;
    for (let r = 0; r < 200; r++) {
      const a = new ThompsonAgent(4);
      const rng = mulberry32(r + 1);
      let late = 0;
      for (let s = 0; s < 150; s++) {
        const arm = a.select(rng);
        a.update(arm, bandit.pull(arm, rng));
        if (s >= 100 && arm === 2) late++;
      }
      share += late / 50 / 200;
    }
    // four arms: uniform choice would give 25%
    expect(share).toBeGreaterThan(0.65);
  });

  it('Slot Machines: the agent finds the best easy machine within 100 pulls', () => {
    let good = 0;
    for (let r = 0; r < 100; r++) {
      const probs = makeArms(6, 'easy', mulberry32(r + 1));
      const bandit = new BernoulliBandit(probs);
      const a = new ThompsonAgent(6);
      const rng = mulberry32(1000 + r);
      let lastBest = 0;
      for (let s = 0; s < 100; s++) {
        const arm = a.select(rng);
        a.update(arm, bandit.pull(arm, rng));
        if (s >= 80 && arm === bandit.bestArm) lastBest++;
      }
      if (lastBest >= 12) good++;
    }
    expect(good).toBeGreaterThan(70);
  });
});
