import { describe, expect, it } from 'vitest';
import { averages } from '@/lib/quantum-mechanics/line';
import { TROUGH, launchTrough, stepTrough } from '@/lib/quantum-mechanics/trough';

/** The largest distance between the wave's average and the ball during the first small swing. */
const apart = (mass: number) => {
  const run = launchTrough(mass);
  let worst = 0;
  for (let i = 0; i < 20; i++) {
    stepTrough(run, TROUGH.steps / 20);
    worst = Math.max(worst, Math.abs(averages(run.grid, run.wave).x - run.ball.x));
  }
  expect(averages(run.grid, run.wave).norm).toBeCloseTo(1, 6);
  return worst;
};

describe('a packet and a ball in a trough', () => {
  it('agree better the heavier the particle', () => {
    const [light, middle, heavy] = [1, 16, 256].map(apart);
    expect(light).toBeGreaterThan(middle);
    expect(middle).toBeGreaterThan(heavy);
    expect(heavy).toBeLessThan(0.06);
  }, 30000);
  it('keeps the energy of the ball', () => {
    const run = launchTrough(4);
    stepTrough(run, 5 * TROUGH.steps);
    expect(Math.abs(run.ball.x)).toBeLessThanOrEqual(Math.abs(TROUGH.start) + 1e-3);
  });
});
