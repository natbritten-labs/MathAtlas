import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/rl/random';
import { backward, createMLP, forward, zeroGrads } from '@/lib/rl/nn';
import {
  CATCH_PIXELS,
  CATCH_SIZE,
  CATCH_STEPS,
  catchOptimalValues,
  catchStep,
  encodeCatch,
  landingColumn,
  litPixels,
  resetCatch,
} from '@/lib/rl/catch';
import { ReplayBuffer } from '@/lib/rl/replay';
import {
  ABLATION_DEFAULTS,
  ABLATION_VARIANTS,
  DQNAgent,
  DQN_DEFAULTS,
  DQN_NORMAL_STEPS_PER_SECOND,
  backwardSparse,
  forwardSparse,
} from '@/lib/rl/dqn';

describe('Catch', () => {
  it('the ball reaches the bottom in exactly 9 steps and pays ±1', () => {
    const rng = mulberry32(3);
    for (const drift of [false, true]) {
      for (let e = 0; e < 200; e++) {
        let s = resetCatch(rng, drift);
        let steps = 0;
        for (;;) {
          const r = catchStep(s, Math.floor(rng() * 3));
          steps++;
          if (r.done) {
            expect(steps).toBe(CATCH_STEPS);
            expect(r.state.ballY).toBe(CATCH_SIZE - 1);
            expect(Math.abs(r.reward)).toBe(1);
            expect(r.reward === 1).toBe(Math.abs(r.state.ballX - r.state.paddle) <= 1);
            break;
          }
          expect(r.reward).toBe(0);
          expect(r.state.ballX).toBeGreaterThanOrEqual(0);
          expect(r.state.ballX).toBeLessThan(CATCH_SIZE);
          expect(r.state.paddle).toBeGreaterThanOrEqual(1);
          expect(r.state.paddle).toBeLessThanOrEqual(CATCH_SIZE - 2);
          s = r.state;
        }
      }
    }
  });

  it('the frame lights exactly the ball pixel and the three paddle pixels', () => {
    const rng = mulberry32(4);
    for (let i = 0; i < 300; i++) {
      const s = resetCatch(rng, true);
      s.ballY = Math.floor(rng() * CATCH_STEPS);
      const f = encodeCatch(s);
      expect(f.length).toBe(CATCH_PIXELS);
      const lit = [...f].map((v, k) => (v ? k : -1)).filter((k) => k >= 0);
      expect(lit.length).toBe(4);
      expect(f[s.ballY * CATCH_SIZE + s.ballX]).toBe(1);
      for (let k = -1; k <= 1; k++) expect(f[(CATCH_SIZE - 1) * CATCH_SIZE + s.paddle + k]).toBe(1);
      expect([...litPixels(s)].sort((a, b) => a - b)).toEqual(lit);
    }
  });

  it('a player that moves towards the landing column always catches', () => {
    const rng = mulberry32(5);
    for (let e = 0; e < 300; e++) {
      let s = resetCatch(rng, true);
      for (;;) {
        const target = landingColumn(s);
        const r = catchStep(s, target > s.paddle ? 2 : target < s.paddle ? 0 : 1);
        if (r.done) {
          expect(r.caught).toBe(true);
          break;
        }
        s = r.state;
      }
    }
  });

  it('optimal values: γᵏ for a catchable ball k steps from landing; 1 / (1 − γ⁹) at most in continuing play', () => {
    const g = 0.95;
    const v = catchOptimalValues(g);
    expect(v({ ballX: 4, ballY: 8, dx: 0, paddle: 4 })).toBeCloseTo(1, 10);
    expect(v({ ballX: 4, ballY: 0, dx: 0, paddle: 4 })).toBeCloseTo(g ** 8, 10);
    // Ball in column 0, paddle at 8, one step left: uncatchable.
    expect(v({ ballX: 0, ballY: 8, dx: 0, paddle: 8 })).toBeCloseTo(-1, 10);
    const vc = catchOptimalValues(0.99, { continuing: true });
    expect(vc({ ballX: 4, ballY: 8, dx: 0, paddle: 4 })).toBeCloseTo(1 / (1 - 0.99 ** 9), 6);
  });
});

describe('replay buffer', () => {
  it('overwrites the oldest item once full', () => {
    const b = new ReplayBuffer<number>(5);
    for (let i = 0; i < 12; i++) b.push(i);
    expect(b.size).toBe(5);
    expect(b.pushed).toBe(12);
    const stored = [0, 1, 2, 3, 4].map((k) => b.get(k)).sort((x, y) => x - y);
    expect(stored).toEqual([7, 8, 9, 10, 11]);
    expect(b.get(b.newest)).toBe(11);
  });

  it('samples slots uniformly', () => {
    const b = new ReplayBuffer<number>(10);
    for (let i = 0; i < 10; i++) b.push(i);
    const counts = new Array(10).fill(0);
    const rng = mulberry32(9);
    const out: number[] = [];
    const draws = 50000;
    for (let i = 0; i < draws / 50; i++) for (const s of b.sampleSlots(50, rng, out)) counts[b.get(s)]++;
    // Chi-squared with 9 degrees of freedom; 27.9 is the 0.1% critical value.
    const e = draws / 10;
    const chi2 = counts.reduce((acc, c) => acc + (c - e) ** 2 / e, 0);
    expect(chi2).toBeLessThan(27.9);
  });
});

describe('sparse network evaluation', () => {
  it('matches the dense forward and backward passes exactly', () => {
    const rng = mulberry32(11);
    const net = createMLP([CATCH_PIXELS, 16, 3], rng, 'relu');
    for (let t = 0; t < 20; t++) {
      const s = resetCatch(rng, true);
      s.ballY = Math.floor(rng() * CATCH_STEPS);
      const lit = litPixels(s);
      const dense = forward(net, encodeCatch(s));
      const sparse = forwardSparse(net, lit);
      for (let k = 0; k < 3; k++) expect(sparse.out[k]).toBeCloseTo(dense.out[k], 12);
      const dOut = [rng() - 0.5, rng() - 0.5, rng() - 0.5];
      const g1 = zeroGrads(net);
      const g2 = zeroGrads(net);
      backward(net, dense.cache, dOut, g1);
      backwardSparse(net, sparse.cache, dOut, g2);
      for (let l = 0; l < 2; l++) {
        for (let i = 0; i < g1.W[l].length; i++) expect(g2.W[l][i]).toBeCloseTo(g1.W[l][i], 12);
        for (let i = 0; i < g1.b[l].length; i++) expect(g2.b[l][i]).toBeCloseTo(g1.b[l][i], 12);
      }
    }
  });
});

describe('DQN on Catch', () => {
  it('with the demo defaults, reaches an 80% catch rate within the default step budget', () => {
    // The Learning to Catch demo trains at DQN_NORMAL_STEPS_PER_SECOND; 30 s of it is the budget.
    const budget = 30 * DQN_NORMAL_STEPS_PER_SECOND;
    const reachedAt: number[] = [];
    const t0 = performance.now();
    for (const seed of [1, 2, 3]) {
      const ag = new DQNAgent({ seed });
      let reached = -1;
      while (ag.steps < budget && reached < 0) {
        const r = ag.step();
        if (r.done && ag.outcomes.length >= 100 && ag.recentCatchRate(100) >= 0.8) reached = ag.steps;
      }
      expect(reached).toBeGreaterThan(0);
      reachedAt.push(reached);
      expect(ag.evaluate(200)).toBeGreaterThanOrEqual(0.8);
    }
    const ms = performance.now() - t0;
    console.info(
      `DQN reached 80% at steps ${reachedAt.join(', ')} (≈ ${reachedAt.map((s) => (s / DQN_NORMAL_STEPS_PER_SECOND).toFixed(1)).join(', ')} s at Normal); ${ms.toFixed(0)} ms headless`
    );
    expect(DQN_DEFAULTS.bufferSize).toBe(5000);
  }, 60_000);

  it('ablation: no replay learns slower; no target network overestimates beyond the true values', () => {
    const steps = ABLATION_DEFAULTS.steps;
    const seeds = [1];
    const result: Record<string, { catchMid: number; peakQ: number }> = {};
    let truth = 0;
    for (const v of ABLATION_VARIANTS) {
      let catchMid = 0;
      let peakQ = -Infinity;
      for (const seed of seeds) {
        const ag = new DQNAgent({ ...ABLATION_DEFAULTS.agent, ...v.options, seed });
        truth = ag.trueMeanMaxQ();
        while (ag.steps < steps) {
          ag.step();
          if (ag.steps === Math.round(steps * 0.3)) catchMid += ag.recentCatchRate(200) / seeds.length;
          if (ag.steps % 1000 === 0) peakQ = Math.max(peakQ, ag.meanMaxQ());
        }
      }
      result[v.id] = { catchMid, peakQ };
    }
    console.info('ablation', JSON.stringify(result), 'true mean max Q', truth.toFixed(2));
    expect(result.full.catchMid).toBeGreaterThan(0.85);
    expect(result.noReplay.catchMid).toBeLessThan(result.full.catchMid - 0.15);
    expect(result.neither.catchMid).toBeLessThan(result.full.catchMid - 0.15);
    expect(result.full.peakQ).toBeLessThan(truth + 0.5);
    expect(result.noTarget.peakQ).toBeGreaterThan(truth + 1);
  }, 120_000);
});
