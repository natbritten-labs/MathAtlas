import { describe, expect, it } from 'vitest';
import { classify, forward } from '@/lib/machine-learning/mlp';
import {
  apply, beadPattern, between, determinant, foldPoint, LAYERS, nearestTurn, rightBeads, silkFrame, silkGradient, silkLoss, startTraining, times, trainStep, transpose, type Vec3,
} from '@/lib/machine-learning/silk';
import { advance, answer, BEADS, createRun, sewOn, STEADY, stepAt, TRIED, type Run } from '@/lib/machine-learning/silk-run';

const finish = (run: Run) => { while (run.state === 'training') advance(run); return run; };
const beads = beadPattern('spirals', 200);
const trained = (steps: number) => {
  const t = startTraining(beads, 7);
  for (let i = 0; i < steps; i++) trainStep(t);
  return t;
};

describe('the silk', () => {
  it('has a gradient that agrees with finite differences for every weight', () => {
    const { net, X, Y } = trained(20);
    const grads = silkGradient(net, X, Y);
    const h = 1e-5;
    for (const [params, gradient] of [...net.W.map((w, l) => [w, grads.W[l]]), ...net.b.map((b, l) => [b, grads.b[l]])]) {
      params.forEach((v, i) => {
        params[i] = v + h;
        const up = silkLoss(net, beads);
        params[i] = v - h;
        const down = silkLoss(net, beads);
        params[i] = v;
        expect(gradient[i]).toBeCloseTo((up - down) / (2 * h), 7);
      });
    }
  });

  it('is shown where the network puts it, after every layer, up to a turn', () => {
    const { net } = trained(150);
    const frame = silkFrame(net);
    for (const { u, v } of beads.slice(0, 40)) {
      const acts = forward(net, [u, v]);
      for (let l = 1; l <= LAYERS; l++) {
        const there = apply(frame.folds[l - 1].turn, Array.from(acts[l]) as Vec3);
        foldPoint(frame, u, v, l).forEach((x, k) => expect(x).toBeCloseTo(there[k], 9));
      }
    }
  });

  it('is only turned by rotations and mirrors, and never folded flat on the way', () => {
    for (const { stretch, turn } of silkFrame(trained(150).net).folds) {
      times(turn, transpose(turn)).forEach((v, i) => expect(v).toBeCloseTo(i % 4 ? 0 : 1, 9));
      // Symmetric with all its stretches positive, so a mixture with standing still can always be undone
      transpose(stretch).forEach((v, i) => expect(v).toBeCloseTo(stretch[i], 9));
      expect(stretch[0]).toBeGreaterThan(0);
      expect(stretch[0] * stretch[4] - stretch[1] * stretch[3]).toBeGreaterThan(0);
      expect(determinant(stretch)).toBeGreaterThan(0);
    }
  });

  it('finds the turn in a turned stretch', () => {
    const [c, s] = [Math.cos(0.7), Math.sin(0.7)];
    const turn = [c, -s, 0, s, c, 0, 0, 0, -1];
    nearestTurn(times(turn, [2, 0.3, 0, 0.3, 1, 0.1, 0, 0.1, 0.2])).forEach((v, i) => expect(v).toBeCloseTo(turn[i], 9));
  });

  it('is cut by the pane exactly where the network changes its answer', () => {
    const { net } = trained(60);
    const right = beads.filter((b) => classify(net, [b.u, b.v]) === b.label).length;
    expect(right).toBeLessThan(beads.length);
    expect(rightBeads(silkFrame(net), beads)).toBe(right);
  });
});

describe('a run', () => {
  it.each(TRIED)('learns %s from weights %i, and stays right', (name, seed) => {
    const pattern = beadPattern(name, BEADS);
    const run = finish(createRun(pattern, seed));
    expect(run.state).toBe('learnt');
    const { net } = run.training;
    expect(pattern.every((b) => classify(net, [b.u, b.v]) === b.label)).toBe(true);
    expect(run.right[run.learntAt - 1]).toBeLessThan(pattern.length);
    expect(run.right.slice(run.learntAt).every((n) => n === pattern.length)).toBe(true);
    expect(run.nets.length).toBe(run.learntAt + STEADY + 1);
  }, 30_000);

  it('no straight cut separates any of the patterns', () => {
    for (const name of new Set(TRIED.map(([n]) => n))) {
      const pattern = beadPattern(name, BEADS);
      let best = 0;
      for (let k = 0; k < 90; k++) {
        const [c, s] = [Math.cos((k * Math.PI) / 90), Math.sin((k * Math.PI) / 90)];
        const line = pattern.map((b) => ({ at: b.u * c + b.v * s, blue: b.label })).sort((p, q) => p.at - q.at);
        const blue = line.reduce((n, b) => n + b.blue, 0);
        let left = 0;
        line.forEach((b, i) => {
          left += b.blue;
          const right = i + 1 - left + (blue - left); // gold before the cut, blue after it
          best = Math.max(best, right, line.length - right);
        });
      }
      expect(best).toBeLessThan(pattern.length);
    }
  });

  it('is shown from the first step to the last, never backwards', () => {
    const run = finish(createRun(beadPattern('petals', 300), 3));
    let before = 0;
    for (let i = 0; i <= 200; i++) {
      const at = stepAt(run, i / 200);
      expect(at).toBeGreaterThanOrEqual(before);
      before = at;
    }
    expect(stepAt(run, 0)).toBe(0);
    expect(before).toBeCloseTo(run.nets.length - 1, 6);
    expect(stepAt(run, 0.8)).toBeCloseTo(run.learntAt, 0);
    const [a, b] = [run.nets[4], run.nets[5]];
    expect(between(a, b, 0.25).W[1][3]).toBeCloseTo(0.75 * a.W[1][3] + 0.25 * b.W[1][3], 12);
  });

  it('goes on from what it knows when beads of the other colour are sewn on, and says so when it cannot', () => {
    const first = finish(createRun(beadPattern('petals', BEADS), 24));
    const sewn = ([u, v]: number[]) => {
      const other = answer(first.training.net, u, v) ? 0 : 1;
      const beads = sewOn(first.beads, u, v, other);
      expect(beads.filter((b) => b.label !== other && Math.hypot(b.u - u, b.v - v) < 0.3)).toEqual([]);
      const run = finish(createRun(beads, first.training.net));
      expect(run.right[0]).toBeLessThan(beads.length);
      return { run, fits: answer(run.training.net, u, v) === other };
    };
    const easy = sewn([0.2, -0.9]);
    expect(easy.run.state).toBe('learnt');
    expect(easy.fits).toBe(true);
    const hard = sewn([-1.1, -0.3]).run;
    expect(hard.state).toBe('stuck');
    expect(hard.right[hard.right.length - 1]).toBeLessThan(hard.beads.length);
  }, 30_000);
});
