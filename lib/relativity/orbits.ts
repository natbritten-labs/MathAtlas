/**
 * Pre-configured orbit generators for the Schwarzschild orbit simulator.
 *
 * Provides preset initial conditions for various orbit types:
 * - Mercury-like precessing orbit
 * - Stable circular orbits
 * - ISCO orbit
 * - Plunge orbits
 * - Photon capture
 */

import { integrateOrbit } from './geodesics';
import { circularOrbitL, iscoAngularMomentum } from './schwarzschild';
import type { OrbitPoint } from './types';

export interface OrbitPreset {
  name: string;
  description: string;
  r0: number;
  drDphi0: number;
  L: number;
  M: number;
  totalPhi: number;
  color: string;
}

/**
 * Preset orbits for the simulator.
 */
export const ORBIT_PRESETS: OrbitPreset[] = [
  {
    name: 'Mercury-like',
    description: 'Precessing elliptical orbit showing perihelion advance',
    r0: 20,
    drDphi0: 0,
    L: 4.3,
    M: 1,
    totalPhi: 40 * Math.PI,
    color: '#f59e0b', // amber-500
  },
  {
    name: 'Stable circular',
    description: 'Circular orbit at r = 10M (well outside ISCO)',
    r0: 10,
    drDphi0: 0,
    L: circularOrbitL(10),
    M: 1,
    totalPhi: 6 * Math.PI,
    color: '#22d3ee', // cyan-400
  },
  {
    name: 'ISCO',
    description: 'Innermost stable circular orbit at r = 6M',
    r0: 6,
    drDphi0: 0,
    L: iscoAngularMomentum(),
    M: 1,
    totalPhi: 10 * Math.PI,
    color: '#a78bfa', // violet-400
  },
  {
    name: 'Plunge orbit',
    description: 'Orbit that spirals into the black hole',
    r0: 8,
    drDphi0: 0,
    L: 3.4,
    M: 1,
    totalPhi: 20 * Math.PI,
    color: '#f472b6', // pink-400
  },
  {
    name: 'Wide ellipse',
    description: 'Large eccentric orbit with visible precession',
    r0: 40,
    drDphi0: 0,
    L: 4.5,
    M: 1,
    totalPhi: 60 * Math.PI,
    color: '#34d399', // emerald-400
  },
  {
    name: 'Near-capture',
    description: 'Orbit that barely escapes the photon sphere',
    r0: 15,
    drDphi0: 0,
    L: 3.55,
    M: 1,
    totalPhi: 30 * Math.PI,
    color: '#fb923c', // orange-400
  },
];

/**
 * Generate orbit points for a preset.
 */
function generatePresetOrbit(
  preset: OrbitPreset,
  newtonian: boolean = false,
): OrbitPoint[] {
  return integrateOrbit(
    preset.r0,
    preset.drDphi0,
    preset.L,
    preset.M,
    preset.totalPhi,
    1000,
    newtonian,
  );
}

/**
 * Generate both GR and Newtonian orbits for comparison.
 */
export function generateComparisonOrbits(
  preset: OrbitPreset,
): { gr: OrbitPoint[]; newton: OrbitPoint[] } {
  return {
    gr: generatePresetOrbit(preset, false),
    newton: generatePresetOrbit(preset, true),
  };
}
