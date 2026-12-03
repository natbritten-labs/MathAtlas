/**
 * Default settings shared by the Learning from Experience demos and the tests
 * that check those defaults visibly succeed (`__tests__/rl/td.test.ts`).
 */

import type { ControlOptions } from '@/lib/rl/td';

/** The maze the Eligibility Traces demo opens with. */
export const DEMO_MAZE_SEED = 2;

/** SARSA(λ) defaults for the Eligibility Traces demo. */
export const TRACE_DEFAULTS: ControlOptions & { maxEpisodeSteps: number } = {
  method: 'sarsa',
  alpha: 0.2,
  gamma: 0.95,
  epsilon: 0.1,
  lambda: 0.9,
  trace: 'replacing',
  maxEpisodeSteps: 5000,
};

/** Sutton & Barto’s cliff settings (Example 6.6). */
export const CLIFF_DEFAULTS = { alpha: 0.5, epsilon: 0.1, gamma: 1 };
