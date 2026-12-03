/**
 * Step-by-step optimizers for the Loss Landscapes lesson.
 *
 * Each optimizer is a pure function: state in → state out.
 * Designed for animation — one frame, one step.
 */

import type { LossSurface, Vec2, Mat2 } from './loss-surfaces';

export interface OptimizerState {
  position: Vec2;
  /** History of positions, newest last. Used to render the path. */
  trail: Vec2[];
  /** Per-optimizer extras (momentum velocity, etc.) */
  velocity?: Vec2;
}

export function initState(start: Vec2): OptimizerState {
  return { position: [start[0], start[1]], trail: [[start[0], start[1]]], velocity: [0, 0] };
}

interface GradientDescentParams {
  learningRate: number;
}

export function gradientDescentStep(
  surface: LossSurface,
  state: OptimizerState,
  params: GradientDescentParams
): OptimizerState {
  const [gx, gy] = surface.gradient(state.position[0], state.position[1]);
  const next: Vec2 = [
    state.position[0] - params.learningRate * gx,
    state.position[1] - params.learningRate * gy,
  ];
  return { position: next, trail: [...state.trail, next] };
}

interface MomentumParams {
  learningRate: number;
  /** Friction coefficient, typically 0.9 */
  beta: number;
}

export function momentumStep(
  surface: LossSurface,
  state: OptimizerState,
  params: MomentumParams
): OptimizerState {
  const v = state.velocity ?? [0, 0];
  const [gx, gy] = surface.gradient(state.position[0], state.position[1]);
  const newVel: Vec2 = [params.beta * v[0] - params.learningRate * gx, params.beta * v[1] - params.learningRate * gy];
  const next: Vec2 = [state.position[0] + newVel[0], state.position[1] + newVel[1]];
  return { position: next, trail: [...state.trail, next], velocity: newVel };
}

/**
 * Newton's method: x ← x − H⁻¹ ∇f
 * Uses a damping factor (step size) and falls back to gradient descent
 * when the Hessian is poorly conditioned.
 */
interface NewtonParams {
  /** Damping factor, between 0 and 1. 1 = full Newton step. */
  damping: number;
  /** Fallback step size when the Hessian is near-singular */
  fallbackLearningRate: number;
}

export function newtonStep(
  surface: LossSurface,
  state: OptimizerState,
  params: NewtonParams
): OptimizerState {
  const [gx, gy] = surface.gradient(state.position[0], state.position[1]);
  const h = surface.hessian(state.position[0], state.position[1]);
  const det = h[0][0] * h[1][1] - h[0][1] * h[1][0];

  let dx: number, dy: number;
  if (Math.abs(det) < 1e-4) {
    // Near-singular: gradient descent fallback
    dx = -params.fallbackLearningRate * gx;
    dy = -params.fallbackLearningRate * gy;
  } else {
    // H⁻¹ ∇f for the 2×2 case
    const invH: Mat2 = [
      [h[1][1] / det, -h[0][1] / det],
      [-h[1][0] / det, h[0][0] / det],
    ];
    dx = -params.damping * (invH[0][0] * gx + invH[0][1] * gy);
    dy = -params.damping * (invH[1][0] * gx + invH[1][1] * gy);
  }

  const next: Vec2 = [state.position[0] + dx, state.position[1] + dy];
  return { position: next, trail: [...state.trail, next] };
}

/**
 * Stochastic gradient descent: same step as GD but with isotropic Gaussian
 * noise added to the gradient, simulating a noisy minibatch estimate.
 */
interface SGDParams {
  learningRate: number;
  /** Standard deviation of noise added to the gradient */
  noise: number;
}

function gaussian(): number {
  const u = Math.max(1e-9, Math.random());
  const v = Math.max(1e-9, Math.random());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function sgdStep(
  surface: LossSurface,
  state: OptimizerState,
  params: SGDParams
): OptimizerState {
  const [gx, gy] = surface.gradient(state.position[0], state.position[1]);
  const noisyGx = gx + params.noise * gaussian();
  const noisyGy = gy + params.noise * gaussian();
  const next: Vec2 = [
    state.position[0] - params.learningRate * noisyGx,
    state.position[1] - params.learningRate * noisyGy,
  ];
  return { position: next, trail: [...state.trail, next] };
}

/** Cap a trail length to avoid unbounded memory growth in long-running animations. */
export function trimTrail(state: OptimizerState, maxLength: number): OptimizerState {
  if (state.trail.length <= maxLength) return state;
  return { ...state, trail: state.trail.slice(-maxLength) };
}
