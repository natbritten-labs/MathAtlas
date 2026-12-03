/**
 * Geodesic integration for the Schwarzschild metric.
 *
 * Uses the effective potential formulation and RK4 integration.
 * All quantities in geometrized units: G = c = 1, lengths in units of M.
 */

import type { OrbitPoint } from './types';

/**
 * Schwarzschild geodesic equations of motion using the
 * orbital equation: d²u/dphi² + u = M/L² + 3Mu²
 *
 * where u = 1/r, integrated in the (r, phi) plane.
 *
 * This formulation is more numerically stable for orbits than
 * integrating the full (t, r, phi) system.
 */

/**
 * Derivative of u = 1/r with respect to phi.
 * Uses the orbital equation:
 *   d²u/dphi² = -u + M/L² + 3*M*u²
 *
 * State: [u, du/dphi]
 * Returns: [du/dphi, d²u/dphi²]
 */
function orbitalDerivatives(
  u: number,
  duDphi: number,
  M: number,
  L: number,
): [number, number] {
  const d2uDphi2 = -u + M / (L * L) + 3 * M * u * u;
  return [duDphi, d2uDphi2];
}

/**
 * Newtonian orbital equation for comparison.
 *   d²u/dphi² = -u + M/L²
 * (no 3Mu² term — that's the GR correction)
 */
function orbitalDerivativesNewton(
  u: number,
  duDphi: number,
  M: number,
  L: number,
): [number, number] {
  const d2uDphi2 = -u + M / (L * L);
  return [duDphi, d2uDphi2];
}

/**
 * RK4 step for the orbital equation.
 */
function rk4Step(
  u: number,
  duDphi: number,
  dphi: number,
  M: number,
  L: number,
  newtonian: boolean = false,
): [number, number] {
  const deriv = newtonian ? orbitalDerivativesNewton : orbitalDerivatives;

  const [k1a, k1b] = deriv(u, duDphi, M, L);
  const [k2a, k2b] = deriv(
    u + 0.5 * dphi * k1a,
    duDphi + 0.5 * dphi * k1b,
    M, L,
  );
  const [k3a, k3b] = deriv(
    u + 0.5 * dphi * k2a,
    duDphi + 0.5 * dphi * k2b,
    M, L,
  );
  const [k4a, k4b] = deriv(
    u + dphi * k3a,
    duDphi + dphi * k3b,
    M, L,
  );

  const uNew = u + (dphi / 6) * (k1a + 2 * k2a + 2 * k3a + k4a);
  const duNew = duDphi + (dphi / 6) * (k1b + 2 * k2b + 2 * k3b + k4b);
  return [uNew, duNew];
}

/**
 * Integrate a Schwarzschild orbit.
 *
 * @param r0 - initial radial distance (in units of M)
 * @param drDphi0 - initial dr/dphi (0 for circular or aphelion/perihelion start)
 * @param L - specific angular momentum
 * @param M - central mass (default 1)
 * @param totalPhi - total angle to integrate over (default 20*pi for ~10 orbits)
 * @param stepsPerOrbit - integration steps per 2*pi (default 1000)
 * @param newtonian - if true, use Newtonian equation for comparison
 * @returns array of (x, y) orbit points
 */
export function integrateOrbit(
  r0: number,
  drDphi0: number,
  L: number,
  M: number = 1,
  totalPhi: number = 20 * Math.PI,
  stepsPerOrbit: number = 1000,
  newtonian: boolean = false,
): OrbitPoint[] {
  const rs = 2 * M;
  const nSteps = Math.ceil((totalPhi / (2 * Math.PI)) * stepsPerOrbit);
  const dphi = totalPhi / nSteps;

  let u = 1 / r0;
  let duDphi = -drDphi0 / (r0 * r0); // du/dphi = -(1/r²) * dr/dphi

  const points: OrbitPoint[] = [];
  let phi = 0;
  let tau = 0;

  for (let i = 0; i <= nSteps; i++) {
    const r = 1 / u;

    // Stop if we hit the event horizon or go to infinity
    if (r <= rs * 1.01 || r > 1000 * M) break;

    const x = r * Math.cos(phi);
    const y = r * Math.sin(phi);

    points.push({ x, y, r, phi, properTime: tau });

    // Proper time increment (approximate)
    const dtauDphi = r * r / L;
    tau += dtauDphi * dphi;

    // RK4 step
    [u, duDphi] = rk4Step(u, duDphi, dphi, M, L, newtonian);
    phi += dphi;
  }

  return points;
}

