import { describe, expect, it } from 'vitest';
import {
  BT_DEFAULTS,
  CELL_FEATURES,
  COLS,
  NF,
  ROWS,
  START_ROW,
  TASTES,
  TURN_COST,
  agreementCurve,
  btHessian,
  btLoss,
  choosePair,
  cosine,
  dot,
  fitBT,
  gdStep,
  heldOutPairs,
  invert,
  leaveOneOutAccuracy,
  makePool,
  pathFeatures,
  planPath,
  simulatedAnswer,
  stepSize,
  type Comparison,
  type Path,
} from '@/lib/rl/preferences';
import { mulberry32 } from '@/lib/rl/random';

const POOL = makePool(300, 1);
const PAIRS = heldOutPairs(POOL.length, 400);

function objective(w: number[], path: Path): number {
  let turns = 0;
  for (let c = 1; c < COLS; c++) turns += path[c] !== path[c - 1] ? 1 : 0;
  return dot(w, pathFeatures(path)) - (TURN_COST / COLS) * turns;
}

function simulate(wTrue: number[], n: number, seed: number, active = false): { w: number[]; data: Comparison[] } {
  const rng = mulberry32(seed);
  const data: Comparison[] = [];
  let w = new Array(NF).fill(0);
  for (let i = 0; i < n; i++) {
    const cov = invert(btHessian(w, POOL, data, BT_DEFAULTS.l2));
    const [a, b] = choosePair(POOL, w, cov, active, rng);
    data.push({ a, b, y: simulatedAnswer(wTrue, POOL[a].phi, POOL[b].phi, rng) });
    w = fitBT(POOL, data, { w0: w, iters: 150 });
  }
  return { w, data };
}

describe('the arena and the planner', () => {
  it('features lie in [0, 1] and paths are legal', () => {
    for (const col of CELL_FEATURES) for (const f of col) for (const v of f) expect(v >= 0 && v <= 1).toBe(true);
    for (const t of POOL) {
      expect(t.path.length).toBe(COLS);
      expect(t.path[0]).toBe(START_ROW);
      for (let c = 1; c < COLS; c++) {
        expect(Math.abs(t.path[c] - t.path[c - 1])).toBeLessThanOrEqual(1);
        expect(t.path[c] >= 0 && t.path[c] < ROWS).toBe(true);
      }
      for (const v of t.phi) expect(v >= 0 && v <= 1).toBe(true);
    }
  });

  it('the planner beats every path in the pool for its own reward', () => {
    for (const taste of TASTES) {
      const best = objective(taste.w, planPath(taste.w));
      for (const t of POOL) expect(objective(taste.w, t.path)).toBeLessThanOrEqual(best + 1e-9);
    }
  });
});

describe('Bradley–Terry fitting', () => {
  it('gradient descent decreases the loss at every step', () => {
    const { data } = simulate(TASTES[0].w, 30, 5);
    const w = new Array(NF).fill(0);
    const lr = stepSize(POOL, data, BT_DEFAULTS.l2);
    let prev = btLoss(w, POOL, data, BT_DEFAULTS.l2);
    const start = prev;
    for (let i = 0; i < 200; i++) {
      gdStep(w, POOL, data, lr, BT_DEFAULTS.l2);
      const l = btLoss(w, POOL, data, BT_DEFAULTS.l2);
      expect(l).toBeLessThanOrEqual(prev + 1e-12);
      prev = l;
    }
    expect(prev).toBeLessThan(0.8 * start);
  });

  it('recovers the hidden reward direction from 200 random comparisons (cosine > 0.9)', () => {
    for (const taste of TASTES) {
      const data: Comparison[] = [];
      const rng = mulberry32(42);
      for (let i = 0; i < 200; i++) {
        const [a, b] = choosePair(POOL, [], [], false, rng);
        data.push({ a, b, y: simulatedAnswer(taste.w, POOL[a].phi, POOL[b].phi, rng) });
      }
      const w = fitBT(POOL, data, { iters: 2000, l2: 0.01 });
      expect(cosine(w, taste.w)).toBeGreaterThan(0.9);
    }
  });

  it('active querying agrees with the hidden reward sooner than random pairs', () => {
    let act = 0;
    let rnd = 0;
    for (const taste of TASTES) {
      for (let seed = 1; seed <= 6; seed++) {
        act += agreementCurve(POOL, taste.w, PAIRS, 10, true, seed)[10];
        rnd += agreementCurve(POOL, taste.w, PAIRS, 10, false, seed)[10];
      }
    }
    const n = TASTES.length * 6;
    act /= n;
    rnd /= n;
    expect(act).toBeGreaterThan(rnd + 0.03);
    expect(act).toBeGreaterThan(0.8);
  });

  it('after 20 active comparisons the planned path is nearly as good as the true optimum', () => {
    for (const taste of TASTES) {
      const opt = objective(taste.w, planPath(taste.w));
      const base = POOL.reduce((s, t) => s + objective(taste.w, t.path), 0) / POOL.length;
      let frac = 0;
      for (let seed = 1; seed <= 6; seed++) {
        const { w } = simulate(taste.w, 20, seed, true);
        frac += (objective(taste.w, planPath(w)) - base) / (opt - base);
      }
      expect(frac / 6).toBeGreaterThan(0.8);
    }
  });

  it('leave-one-out accuracy is high for a consistent human', () => {
    const { w, data } = simulate(TASTES[2].w, 20, 3, true);
    expect(leaveOneOutAccuracy(POOL, data, w)).toBeGreaterThan(0.75);
  });
});
