/**
 * Lorentz transformation utilities for special relativity demos.
 */

import { gamma } from './constants';
import type { SpacetimeEvent, LorentzBoostResult } from './types';

/**
 * Lorentz boost along the x-axis.
 * Transforms (t, x) from frame S to frame S' moving at velocity beta*c.
 *
 * t' = gamma * (t - beta * x)
 * x' = gamma * (x - beta * t)
 *
 * Uses natural units where c = 1.
 */
export function lorentzBoost(
  t: number,
  x: number,
  beta: number,
): LorentzBoostResult {
  const g = gamma(beta);
  return {
    tPrime: g * (t - beta * x),
    xPrime: g * (x - beta * t),
    gamma: g,
  };
}

/**
 * Relativistic velocity addition.
 * If object moves at v1 in frame S', and frame S' moves at v2 relative to S,
 * the velocity in S is (v1 + v2) / (1 + v1*v2/c²).
 *
 * All velocities in units of c.
 */
export function relativisticVelocityAddition(
  v1: number,
  v2: number,
): number {
  return (v1 + v2) / (1 + v1 * v2);
}

/**
 * Length contraction: proper length vs observed length.
 * L = L0 / gamma
 */
export function lengthContraction(L0: number, beta: number): number {
  return L0 / gamma(beta);
}

/**
 * Compute the spacetime interval between two events.
 * ds² = -(dt)² + (dx)² + (dy)² + (dz)²
 * Returns ds² (negative = timelike, positive = spacelike, zero = lightlike).
 * Uses natural units c = 1.
 */
export function spacetimeInterval(
  e1: SpacetimeEvent,
  e2: SpacetimeEvent,
): number {
  const dt = e2.t - e1.t;
  const dx = e2.x - e1.x;
  const dy = e2.y - e1.y;
  const dz = (e2.z ?? 0) - (e1.z ?? 0);
  return -(dt * dt) + dx * dx + dy * dy + dz * dz;
}

/**
 * Classify the interval between two events.
 */
export function classifyInterval(
  ds2: number,
): 'timelike' | 'lightlike' | 'spacelike' {
  const epsilon = 1e-10;
  if (ds2 < -epsilon) return 'timelike';
  if (ds2 > epsilon) return 'spacelike';
  return 'lightlike';
}

/**
 * Compute proper time along a straight worldline between two timelike-separated events.
 * tau = sqrt(-ds²) for timelike intervals.
 */
export function properTime(e1: SpacetimeEvent, e2: SpacetimeEvent): number {
  const ds2 = spacetimeInterval(e1, e2);
  if (ds2 >= 0) return 0; // not timelike
  return Math.sqrt(-ds2);
}

