import {
  type Method,
  type Problem,
  type System,
  hamiltonianOf,
  planetProblem,
  problemEnergy,
  problemOf,
  springSystem,
} from '@/lib/mechanics/hamiltonian';
import { GM_SUN } from '@/lib/mechanics/orbits';
import { SERIES } from '../shared/canvas';
import { DEG, PENDULUM, PENDULUM_OMEGA } from './shared';

/** The systems, methods and long runs of the integrator comparison. */

export type RigId = 'spring' | 'pendulum' | 'planet';

export interface Rig {
  id: RigId;
  label: string;
  problem: Problem;
  /** Only for one coordinate: the system behind the problem, and its H. */
  system?: System;
  H?: (q: number, p: number) => number;
  start: number[];
  /** Angular frequency that turns a step of angle x into a time x/ω. */
  omega: number;
  timeUnit: string;
  /** Half-widths of the picture. */
  q: number;
  p: number;
  /** Typical size of each entry of the state, for differencing. */
  scale: number[];
  e0: number;
  x: { min: number; max: number; step: number; start: number };
}

const PERIHELION = 0.6;

function rig(spec: Omit<Rig, 'e0'>): Rig {
  return { ...spec, e0: problemEnergy(spec.problem, spec.start) };
}

const SPRING = springSystem(1, 1);

export const RIGS: Record<RigId, Rig> = {
  spring: rig({
    id: 'spring',
    label: 'Mass on a spring',
    problem: problemOf(SPRING),
    system: SPRING,
    H: hamiltonianOf(SPRING),
    start: [1, 0],
    omega: 1,
    timeUnit: 's',
    q: 1.9,
    p: 1.9,
    scale: [1, 1],
    x: { min: 0.05, max: 1, step: 0.05, start: 0.2 },
  }),
  pendulum: rig({
    id: 'pendulum',
    label: 'Pendulum from 100°',
    problem: problemOf(PENDULUM),
    system: PENDULUM,
    H: hamiltonianOf(PENDULUM),
    start: [100 * DEG, 0],
    omega: PENDULUM_OMEGA,
    timeUnit: 's',
    q: Math.PI,
    p: 24,
    scale: [1, PENDULUM.inertia * PENDULUM_OMEGA],
    x: { min: 0.05, max: 1, step: 0.05, start: 0.2 },
  }),
  planet: rig({
    id: 'planet',
    label: 'Planet round the Sun',
    problem: planetProblem(GM_SUN),
    // Semi-major axis 1 AU, eccentricity 0.4, starting at its closest point.
    start: [PERIHELION, 0, 0, Math.sqrt(GM_SUN * (2 / PERIHELION - 1))],
    omega: 2 * Math.PI,
    timeUnit: 'years',
    q: 2,
    p: 2,
    scale: [0.2, 0.2, 2, 2],
    x: { min: 0.02, max: 0.2, step: 0.01, start: 0.06 },
  }),
};

export const ECCENTRICITY = 1 - PERIHELION;

export const METHOD_NAME: Record<Method, string> = {
  euler: 'Explicit Euler',
  rk4: 'Runge–Kutta 4',
  symplectic: 'Symplectic Euler',
  leapfrog: 'Leapfrog',
};

export const METHOD_INK: Record<Method, string> = {
  euler: SERIES[0],
  rk4: SERIES[1],
  symplectic: SERIES[3],
  leapfrog: SERIES[2],
};

/** Has a run gone so far wrong that following it further is pointless? */
export function lost(rig: Rig, y: ArrayLike<number>): boolean {
  const e = problemEnergy(rig.problem, y);
  if (!Number.isFinite(e) || Math.abs(e / rig.e0) > 1e12) return true;
  return rig.id === 'planet' && e > 0 && Math.hypot(y[0], y[1]) > 20;
}

export const MILESTONES = [1, 100, 10_000, 1_000_000];
