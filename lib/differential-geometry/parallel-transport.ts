/**
 * Parallel transport and holonomy computations
 */

import {
  Vec2,
  ParametricSurface,
  TransportState,
  vec2,
} from './types';
import { computeChristoffelSymbols, computeFirstFundamentalForm } from './curvature';

/**
 * Compute the parallel transport equation derivative
 * dV^k/dt + Γ^k_ij V^i (du^j/dt) = 0
 */
function transportDerivative(
  christoffel: { G111: number; G112: number; G122: number; G211: number; G212: number; G222: number },
  vector: Vec2,
  pathVelocity: Vec2
): Vec2 {
  const { G111, G112, G122, G211, G212, G222 } = christoffel;
  const Vu = vector.u;
  const Vv = vector.v;
  const du = pathVelocity.u;
  const dv = pathVelocity.v;

  // Parallel transport equations
  const dVu =
    -(G111 * Vu + G112 * Vv) * du - (G112 * Vu + G122 * Vv) * dv;
  const dVv =
    -(G211 * Vu + G212 * Vv) * du - (G212 * Vu + G222 * Vv) * dv;

  return { u: dVu, v: dVv };
}

/**
 * Perform one step of parallel transport using RK4
 */
function transportRK4Step(
  surface: ParametricSurface,
  position: Vec2,
  vector: Vec2,
  pathVelocity: Vec2,
  dt: number
): Vec2 {
  const christoffel = computeChristoffelSymbols(surface, position.u, position.v);

  // k1
  const k1 = transportDerivative(christoffel, vector, pathVelocity);

  // k2
  const v2 = vec2.add(vector, vec2.scale(k1, dt / 2));
  const pos2 = vec2.add(position, vec2.scale(pathVelocity, dt / 2));
  const chr2 = computeChristoffelSymbols(surface, pos2.u, pos2.v);
  const k2 = transportDerivative(chr2, v2, pathVelocity);

  // k3
  const v3 = vec2.add(vector, vec2.scale(k2, dt / 2));
  const k3 = transportDerivative(chr2, v3, pathVelocity);

  // k4
  const v4 = vec2.add(vector, vec2.scale(k3, dt));
  const pos4 = vec2.add(position, vec2.scale(pathVelocity, dt));
  const chr4 = computeChristoffelSymbols(surface, pos4.u, pos4.v);
  const k4 = transportDerivative(chr4, v4, pathVelocity);

  // Combine
  const weighted = vec2.add(
    vec2.add(k1, vec2.scale(k2, 2)),
    vec2.add(vec2.scale(k3, 2), k4)
  );

  return vec2.add(vector, vec2.scale(weighted, dt / 6));
}

/**
 * Transport a vector along a path in parameter space
 */
export function transportAlongPath(
  surface: ParametricSurface,
  path: Vec2[],
  initialVector: Vec2,
  stepsPerSegment: number = 10
): TransportState[] {
  if (path.length < 2) {
    return [{ position: path[0], vector: initialVector, accumulatedAngle: 0 }];
  }

  const states: TransportState[] = [];
  let currentVector = { ...initialVector };
  let accumulatedAngle = 0;
  let previousAngle = Math.atan2(initialVector.v, initialVector.u);

  for (let i = 0; i < path.length - 1; i++) {
    const start = path[i];
    const end = path[i + 1];
    const pathVelocity = vec2.sub(end, start);
    const dt = 1 / stepsPerSegment;

    for (let j = 0; j <= stepsPerSegment; j++) {
      const t = j / stepsPerSegment;
      const position = {
        u: start.u + t * pathVelocity.u,
        v: start.v + t * pathVelocity.v,
      };

      if (j > 0) {
        currentVector = transportRK4Step(
          surface,
          position,
          currentVector,
          pathVelocity,
          dt
        );
      }

      // Track accumulated angle (for holonomy visualization)
      const currentAngle = Math.atan2(currentVector.v, currentVector.u);
      let angleDiff = currentAngle - previousAngle;

      // Handle angle wrapping
      while (angleDiff > Math.PI) angleDiff -= 2 * Math.PI;
      while (angleDiff < -Math.PI) angleDiff += 2 * Math.PI;

      accumulatedAngle += angleDiff;
      previousAngle = currentAngle;

      if (i < path.length - 2 || j < stepsPerSegment) {
        states.push({
          position,
          vector: { ...currentVector },
          accumulatedAngle,
        });
      }
    }
  }

  // Final state
  states.push({
    position: path[path.length - 1],
    vector: currentVector,
    accumulatedAngle,
  });

  return states;
}

/**
 * Compute the holonomy angle around a closed loop
 * This is the angle by which a vector rotates after parallel transport around the loop
 */
export function computeHolonomy(
  surface: ParametricSurface,
  closedPath: Vec2[],
  stepsPerSegment: number = 20
): number {
  // Start with a reference vector
  const initialVector: Vec2 = { u: 1, v: 0 };

  const states = transportAlongPath(
    surface,
    closedPath,
    initialVector,
    stepsPerSegment
  );

  if (states.length === 0) return 0;

  const finalVector = states[states.length - 1].vector;

  // Measure the rotation with the surface metric at the loop's base point:
  // raw (u, v) components only give the true angle when {Su, Sv} is orthonormal
  const base = closedPath[0];
  const { E, F, G } = computeFirstFundamentalForm(surface, base.u, base.v);
  const dot =
    E * initialVector.u * finalVector.u +
    F * (initialVector.u * finalVector.v + initialVector.v * finalVector.u) +
    G * initialVector.v * finalVector.v;
  const cross =
    Math.sqrt(Math.max(0, E * G - F * F)) *
    (initialVector.u * finalVector.v - initialVector.v * finalVector.u);

  return Math.atan2(cross, dot);
}
