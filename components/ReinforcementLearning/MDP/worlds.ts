/**
 * The worlds used by the Markov Decision Processes lesson, and the bridge
 * analysis behind the Discount Factor demo. Plain TypeScript (no React), so
 * the tests can check the claims the demos make.
 */

import { GRID_PRESETS, buildGridMDP, parseGrid, type GridSpec } from '@/lib/rl/gridworld';
import { greedyPolicy, valueIteration } from '@/lib/rl/mdp';
import { mostLikelyPath } from '@/lib/rl/returns';

/** Presets for the world builder. */
export const BUILDER_PRESETS = {
  classic: GRID_PRESETS.classic,
  maze: GRID_PRESETS.maze,
  bridge: GRID_PRESETS.bridge,
  room: ['........', '........', '........', '........', '........', 'S......G'],
} satisfies Record<string, string[]>;

export type BuilderPreset = keyof typeof BUILDER_PRESETS;

/** Russell and Norvig’s settings for the 4×3 world: 0.8 / 0.1 / 0.1 moves, −0.04 per step, +1 and −1 exits. */
export const BUILDER_DEFAULTS = { slip: 0.2, stepReward: -0.04, goalReward: 1, pitReward: -1 };

// ---------------------------------------------------------------------------
// A Thousand Futures
// ---------------------------------------------------------------------------

/** A 7 × 5 world with one exit and three pits, for the swarm of futures. */
export const FUTURES_GRID = ['......G', '.#.#.P.', 'S..P...', '.#...#.', '...P...'];

export const FUTURES_SETTINGS = { slip: 0.2, stepReward: 0, goalReward: 1, pitReward: -1, gamma: 0.95 };

// ---------------------------------------------------------------------------
// The Discount Factor: the bridge
// ---------------------------------------------------------------------------

const BRIDGE_GRID = GRID_PRESETS.bridge;

/** Defaults chosen so the agent takes the bridge until slip passes about 0.15. */
export const BRIDGE_DEFAULTS = { gamma: 0.9, slip: 0.1, stepReward: -0.1 };

function bridgeSpec(slip: number, stepReward: number): GridSpec {
  return parseGrid(BRIDGE_GRID, { slip, stepReward, goalReward: 1, pitReward: -1 });
}

/** Floor cells directly above a pit: one slip downward from disaster. */
function bridgeCells(spec: GridSpec): Set<number> {
  const out = new Set<number>();
  spec.cells.forEach((c, i) => {
    const above = i - spec.width;
    if (c === 'pit' && above >= 0 && (spec.cells[above] === 'floor')) out.add(above);
  });
  return out;
}

export type Route = 'bridge' | 'around' | 'nowhere';

export interface BridgeAnalysis {
  spec: GridSpec;
  V: Float64Array;
  policy: number[];
  path: number[];
  route: Route;
  iterations: number;
}

/** Solve the bridge world for (γ, slip, step reward) and classify the most likely route from the start. */
export function bridgeRoute(gamma: number, slip: number, stepReward: number): BridgeAnalysis {
  const spec = bridgeSpec(slip, stepReward);
  const mdp = buildGridMDP(spec);
  const vi = valueIteration(mdp, gamma, { tol: 1e-7, maxIter: 20_000 });
  const policy = greedyPolicy(mdp, vi.V, gamma);
  const { path, reachesTerminal } = mostLikelyPath(mdp, policy, mdp.start, 100);
  const end = path[path.length - 1];
  const risky = bridgeCells(spec);
  let route: Route = 'nowhere';
  if (reachesTerminal && spec.cells[end] === 'goal') route = path.some((s) => risky.has(s)) ? 'bridge' : 'around';
  return { spec, V: vi.V, policy, path, route, iterations: vi.iterations };
}

/** The γ slider works on log₁₀ of the effective horizon H = 1 / (1 − γ), from H = 1 (γ = 0) to H = 1000. */
export function gammaFromSlider(u: number): number {
  const H = 10 ** u;
  return H <= 1.0000001 ? 0 : 1 - 1 / H;
}

export function sliderFromGamma(gamma: number): number {
  return gamma <= 0 ? 0 : Math.log10(1 / (1 - gamma));
}
