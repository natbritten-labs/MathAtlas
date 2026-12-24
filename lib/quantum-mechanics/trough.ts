/** A packet and a classical ball released together in a pendulum-shaped trough. */

import { averages, makeLine, makeStepper, packet, type Line, type Wave } from './line';
import { HBAR, HBAR_M } from './units';

/** Lengths in nm, the depth in eV (half the height of the rim), and time steps per small swing. */
export const TROUGH = { half: Math.PI, depth: 1.5, start: -1.7, steps: 1040 } as const;

export const troughHeight = (x: number): number => TROUGH.depth * (1 - Math.cos(x));

export interface TroughRun {
  mass: number;
  /** The period of small swings, in fs. */
  period: number;
  sigma: number;
  grid: Line;
  wave: Wave;
  ball: { x: number; v: number };
  t: number;
  step: (w: Wave) => void;
}

/**
 * Heavier particles have shorter waves and need a finer grid. Energy is counted from the packet's
 * own average: otherwise its phase turns so far in one step that the stepper slows it down.
 */
export function launchTrough(mass: number): TroughRun {
  const { half, depth, start, steps } = TROUGH;
  const n = mass > 64 ? 6000 : mass > 16 ? 3000 : 1800;
  const omega = Math.sqrt((depth * HBAR_M) / (HBAR * mass));
  const period = (2 * Math.PI) / omega;
  // As wide as the lowest state of the trough, and at rest.
  const sigma = Math.sqrt(HBAR_M / mass / (2 * omega));
  const plain = makeLine(-half, half, n, troughHeight, mass);
  const E = averages(plain, packet(plain, start, sigma, 0)).E;
  const grid = makeLine(-half, half, n, (x) => troughHeight(x) - E, mass);
  return { mass, period, sigma, grid, wave: packet(grid, start, sigma, 0), ball: { x: start, v: 0 }, t: 0, step: makeStepper(grid, period / steps) };
}

export function stepTrough(run: TroughRun, count: number): void {
  const h = run.period / TROUGH.steps;
  const push = (x: number) => (-TROUGH.depth * Math.sin(x) * HBAR_M) / (HBAR * run.mass);
  for (let i = 0; i < count; i++) {
    run.step(run.wave);
    run.ball.v += (h / 2) * push(run.ball.x);
    run.ball.x += h * run.ball.v;
    run.ball.v += (h / 2) * push(run.ball.x);
    run.t += h;
  }
}
