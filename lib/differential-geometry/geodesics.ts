/**
 * Geodesic computation on surfaces
 * Numerical integration using Runge-Kutta 4
 */

import {
  Vec3,
  Vec2,
  ParametricSurface,
  GeodesicState,
  ChristoffelSymbols,
  vec2,
} from './types';
import { computeChristoffelSymbols, computeFirstFundamentalForm } from './curvature';

/**
 * Compute the geodesic equation derivative
 * d²u^k/dt² + Γ^k_ij (du^i/dt)(du^j/dt) = 0
 */
function geodesicDerivative(
  christoffel: ChristoffelSymbols,
  state: GeodesicState
): GeodesicState {
  const { G111, G112, G122, G211, G212, G222 } = christoffel;
  const dudt = state.velocity.u;
  const dvdt = state.velocity.v;

  // Geodesic equations
  const d2udt2 =
    -G111 * dudt * dudt - 2 * G112 * dudt * dvdt - G122 * dvdt * dvdt;
  const d2vdt2 =
    -G211 * dudt * dudt - 2 * G212 * dudt * dvdt - G222 * dvdt * dvdt;

  return {
    position: { u: dudt, v: dvdt }, // derivative of position = velocity
    velocity: { u: d2udt2, v: d2vdt2 }, // derivative of velocity = acceleration
  };
}

/**
 * Add two geodesic states
 */
function addStates(a: GeodesicState, b: GeodesicState): GeodesicState {
  return {
    position: vec2.add(a.position, b.position),
    velocity: vec2.add(a.velocity, b.velocity),
  };
}

/**
 * Scale a geodesic state
 */
function scaleState(state: GeodesicState, s: number): GeodesicState {
  return {
    position: vec2.scale(state.position, s),
    velocity: vec2.scale(state.velocity, s),
  };
}

/**
 * Perform one step of RK4 integration for geodesic
 */
function geodesicRK4Step(
  surface: ParametricSurface,
  state: GeodesicState,
  dt: number
): GeodesicState {
  // Get Christoffel symbols at current position
  const christoffel1 = computeChristoffelSymbols(
    surface,
    state.position.u,
    state.position.v
  );

  // k1
  const k1 = geodesicDerivative(christoffel1, state);

  // k2
  const state2 = addStates(state, scaleState(k1, dt / 2));
  const christoffel2 = computeChristoffelSymbols(
    surface,
    state2.position.u,
    state2.position.v
  );
  const k2 = geodesicDerivative(christoffel2, state2);

  // k3
  const state3 = addStates(state, scaleState(k2, dt / 2));
  const christoffel3 = computeChristoffelSymbols(
    surface,
    state3.position.u,
    state3.position.v
  );
  const k3 = geodesicDerivative(christoffel3, state3);

  // k4
  const state4 = addStates(state, scaleState(k3, dt));
  const christoffel4 = computeChristoffelSymbols(
    surface,
    state4.position.u,
    state4.position.v
  );
  const k4 = geodesicDerivative(christoffel4, state4);

  // Combine: new_state = state + (dt/6) * (k1 + 2*k2 + 2*k3 + k4)
  const weighted = addStates(
    addStates(k1, scaleState(k2, 2)),
    addStates(scaleState(k3, 2), k4)
  );

  return addStates(state, scaleState(weighted, dt / 6));
}

/**
 * Integrate a geodesic for multiple steps
 * Returns the path in 3D space
 */
export function integrateGeodesic(
  surface: ParametricSurface,
  initialPosition: Vec2,
  initialDirection: Vec2,
  speed: number,
  dt: number,
  steps: number
): { path3D: Vec3[]; pathParams: Vec2[]; states: GeodesicState[] } {
  // Normalize the initial direction using the metric
  const ff = computeFirstFundamentalForm(
    surface,
    initialPosition.u,
    initialPosition.v
  );
  const { E, F, G } = ff;

  // Compute the metric norm of the direction
  const metricNormSq =
    E * initialDirection.u * initialDirection.u +
    2 * F * initialDirection.u * initialDirection.v +
    G * initialDirection.v * initialDirection.v;

  const metricNorm = Math.sqrt(metricNormSq);
  const normalizedVelocity =
    metricNorm > 1e-10
      ? vec2.scale(initialDirection, speed / metricNorm)
      : { u: speed, v: 0 };

  let state: GeodesicState = {
    position: initialPosition,
    velocity: normalizedVelocity,
  };

  const path3D: Vec3[] = [surface.position(state.position.u, state.position.v)];
  const pathParams: Vec2[] = [{ ...state.position }];
  const states: GeodesicState[] = [{ ...state }];

  const [uMin, uMax] = surface.uDomain;
  const [vMin, vMax] = surface.vDomain;

  for (let i = 0; i < steps; i++) {
    state = geodesicRK4Step(surface, state, dt);

    // Handle boundary conditions
    if (surface.uPeriodic) {
      const uRange = uMax - uMin;
      while (state.position.u < uMin) state.position.u += uRange;
      while (state.position.u > uMax) state.position.u -= uRange;
    }
    if (surface.vPeriodic) {
      const vRange = vMax - vMin;
      while (state.position.v < vMin) state.position.v += vRange;
      while (state.position.v > vMax) state.position.v -= vRange;
    }

    // Stop if we go out of bounds (for non-periodic surfaces)
    if (
      !surface.uPeriodic &&
      (state.position.u < uMin || state.position.u > uMax)
    ) {
      break;
    }
    if (
      !surface.vPeriodic &&
      (state.position.v < vMin || state.position.v > vMax)
    ) {
      break;
    }

    path3D.push(surface.position(state.position.u, state.position.v));
    pathParams.push({ ...state.position });
    states.push({ ...state });
  }

  return { path3D, pathParams, states };
}

