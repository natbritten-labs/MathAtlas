import { describe, expect, it } from 'vitest';
import {
  CHANGING_DEFAULTS,
  DYNA_DEFAULTS,
  DYNA_MAZE,
  DynaQ,
  WORLDS,
  greedyPathLength,
  mazeStep,
  startOf,
  worldSpecAt,
} from '@/lib/rl/dyna';
import { shortestPathLength } from '@/lib/rl/td';

const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

describe('the mazes', () => {
  it('match Sutton & Barto: 14 steps in the Dyna maze, 16 then 10 in the shortcut maze', () => {
    expect(shortestPathLength(DYNA_MAZE)).toBe(14);
    expect(shortestPathLength(WORLDS.blocking.before)).toBe(10);
    expect(shortestPathLength(WORLDS.blocking.after)).toBe(16);
    expect(shortestPathLength(WORLDS.shortcut.before)).toBe(16);
    expect(shortestPathLength(WORLDS.shortcut.after)).toBe(10);
    expect(worldSpecAt(WORLDS.shortcut, 2999)).toBe(WORLDS.shortcut.before);
    expect(worldSpecAt(WORLDS.shortcut, 3000)).toBe(WORLDS.shortcut.after);
  });

  it('pays 1 on reaching the goal and nothing else', () => {
    const goal = DYNA_MAZE.cells.indexOf('goal');
    expect(mazeStep(DYNA_MAZE, goal + DYNA_MAZE.width, 0)).toEqual({ next: goal, reward: 1, done: true });
    expect(mazeStep(DYNA_MAZE, startOf(DYNA_MAZE), 3)).toEqual({ next: startOf(DYNA_MAZE), reward: 0, done: false });
  });
});

/** Run 50 episodes; report when the greedy path first reaches the goal in ≤ 16 steps (optimum 14). */
function runFifty(n: number, seed: number): { solved: number; steps: number; lengths: number[] } {
  const ag = new DynaQ(DYNA_MAZE, { ...DYNA_DEFAULTS, n, kappa: 0, seed });
  let solved = 99;
  let steps = Infinity;
  while (ag.episode < 50) {
    if (ag.step().episodeEnded && solved === 99) {
      const L = greedyPathLength(ag.Q, DYNA_MAZE);
      if (L > 0 && L <= 16) {
        solved = ag.episode;
        steps = ag.time;
      }
    }
  }
  return { solved, steps, lengths: ag.lengths };
}

const meanOf = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

describe('Dyna-Q on the Dyna maze (Example 8.1 settings)', () => {
  const seeds = Array.from({ length: 15 }, (_, i) => i + 1);
  const runs = new Map([0, 5, 50].map((n) => [n, seeds.map((s) => runFifty(n, s))]));
  /** Mean length of episodes a..b (1-based), averaged over seeds, as in Figure 8.2. */
  const avgLength = (n: number, a: number, b: number) =>
    meanOf(runs.get(n)!.map((r) => meanOf(r.lengths.slice(a - 1, b))));

  it('with n = 50 is near-optimal by episode 3; Q-learning needs about 25 episodes', () => {
    expect(median(runs.get(50)!.map((r) => r.solved))).toBeLessThanOrEqual(3);
    expect(median(runs.get(0)!.map((r) => r.solved))).toBeGreaterThanOrEqual(15);
    // ε-greedy episodes: 14 steps is optimal, exploration adds a few.
    expect(avgLength(50, 3, 10)).toBeLessThan(20);
    expect(avgLength(0, 3, 10)).toBeGreaterThan(100);
    expect(avgLength(0, 40, 50)).toBeLessThan(25);
    // The demo runs 200 real steps per second by default: n = 50 is done within about 8 seconds.
    expect(median(runs.get(50)!.map((r) => r.steps))).toBeLessThan(1600);
  });

  it('n = 5 sits in between', () => {
    const five = median(runs.get(5)!.map((r) => r.solved));
    expect(five).toBeLessThanOrEqual(8);
    expect(five).toBeGreaterThanOrEqual(median(runs.get(50)!.map((r) => r.solved)));
  });


  it('plans with the update it uses for real steps: with n = 0 the model is unused', () => {
    const a = new DynaQ(DYNA_MAZE, { ...DYNA_DEFAULTS, n: 0, kappa: 0, seed: 3 });
    for (let i = 0; i < 500; i++) a.step();
    expect(a.planningUpdates).toBe(0);
    const b = new DynaQ(DYNA_MAZE, { ...DYNA_DEFAULTS, n: 10, kappa: 0, seed: 3 });
    for (let i = 0; i < 500; i++) b.step();
    expect(b.planningUpdates).toBe(5000);
  });
});

describe('the shortcut maze', () => {
  it('Dyna-Q+ finds the shortcut and Dyna-Q does not (demo defaults, 10 seeds)', () => {
    const w = WORLDS.shortcut;
    let plusFound = 0;
    let plainFound = 0;
    let plusReward = 0;
    let plainReward = 0;
    for (let seed = 1; seed <= 10; seed++) {
      for (const kappa of [0, CHANGING_DEFAULTS.kappa]) {
        const ag = new DynaQ(w.before, { ...CHANGING_DEFAULTS, kappa, seed });
        while (ag.time < w.horizon) {
          if (ag.time === w.changeAt) ag.setSpec(w.after);
          ag.step();
        }
        const found = greedyPathLength(ag.Q, w.after) === 10;
        if (kappa > 0) {
          plusFound += +found;
          plusReward += ag.cumulativeReward;
        } else {
          plainFound += +found;
          plainReward += ag.cumulativeReward;
        }
      }
    }
    expect(plusFound).toBeGreaterThanOrEqual(9);
    expect(plainFound).toBeLessThanOrEqual(1);
    expect(plusReward).toBeGreaterThan(plainReward);
  });

  it('Dyna-Q+ earns more than Dyna-Q in the blocking maze too', () => {
    const w = WORLDS.blocking;
    let plus = 0;
    let plain = 0;
    for (let seed = 1; seed <= 10; seed++) {
      for (const kappa of [0, CHANGING_DEFAULTS.kappa]) {
        const ag = new DynaQ(w.before, { ...CHANGING_DEFAULTS, kappa, seed });
        while (ag.time < w.horizon) {
          if (ag.time === w.changeAt) ag.setSpec(w.after);
          ag.step();
        }
        if (kappa > 0) plus += ag.cumulativeReward;
        else plain += ag.cumulativeReward;
      }
    }
    expect(plus).toBeGreaterThan(plain);
  });
});
