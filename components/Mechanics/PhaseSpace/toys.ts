import { fixed } from '@/components/QFT/Vacuum/plot';
import {
  type Hamiltonian,
  type State,
  type System,
  ballSystem,
  levelCurves,
  doubleWellSystem,
  fixedPointType,
  fixedPoints,
  hamiltonianOf,
  hillSystem,
  separatrixEnergy,
  springSystem,
} from '@/lib/mechanics/hamiltonian';
import { G_EARTH } from '@/lib/mechanics/integrators';
import { DEG, PENDULUM, PENDULUM_TOP, TWO_PI, degrees } from './shared';

/** The systems of the first demo: what each is, how its phase plane is framed, and some starting states. */

export type ToyId = 'pendulum' | 'spring' | 'well' | 'ball' | 'hill';

interface Preset extends State {
  label: string;
}

export interface Toy {
  id: ToyId;
  label: string;
  system: System;
  H: Hamiltonian;
  qLabel: string;
  pLabel: string;
  pUnit: string;
  qRange: [number, number];
  pRange: [number, number];
  qTicks: number[];
  pTicks: number[];
  fmtQ: (q: number) => string;
  presets: Preset[];
  second: State;
  /** How far to look for turning points. */
  reach: number;
  /** A region whose occupancy is timed: the neighbourhood of an unstable point. */
  watch?: { label: string; inside: (q: number) => boolean };
  /** Equally spaced level curves of H, and the separatrix on its own. */
  contours: number[][][];
  separatrix: number[][];
  /** Energy of the separatrix, NaN if there is none. */
  top: number;
  fixed: { q: number; stable: boolean }[];
}

const metres = (v: number) => fixed(v, Number.isInteger(v) ? 0 : 1);

function toy(spec: Omit<Toy, 'H' | 'contours' | 'separatrix' | 'top' | 'fixed'> & { spacing: number; max: number }): Toy {
  const { spacing, max, ...rest } = spec;
  const { system, qRange, pRange } = rest;
  const H = hamiltonianOf(system);
  const top = separatrixEnergy(system, qRange[0], qRange[1]);
  const levels: number[] = [];
  for (let e = spacing; e <= max + 1e-9; e += spacing) if (!(Math.abs(e - top) < 1e-6 * top)) levels.push(e);
  // Below a floor there is no phase space to draw.
  const q: [number, number] = system.floor ? [0, qRange[1]] : qRange;
  const contours = levelCurves(H, q, pRange, 120, 100, levels);
  const separatrix = Number.isFinite(top) ? levelCurves(H, q, pRange, 240, 200, [top])[0] : [];
  return {
    ...rest,
    H,
    top,
    contours,
    separatrix,
    fixed: fixedPoints(system, qRange[0], qRange[1]).map((x) => ({ q: x, stable: fixedPointType(H, x).type !== 'saddle' })),
  };
}

// The momentum that just carries the pendulum from the bottom to the balance point.
const P_TOP = Math.sqrt(2 * PENDULUM.inertia * PENDULUM_TOP);

export const TOYS: Record<ToyId, Toy> = {
  pendulum: toy({
    id: 'pendulum',
    label: 'Pendulum',
    system: PENDULUM,
    qLabel: 'angle θ',
    pLabel: 'angular momentum p (kg·m²/s)',
    pUnit: 'kg·m²/s',
    qRange: [-225 * DEG, 225 * DEG],
    pRange: [-27, 27],
    qTicks: [-180, -90, 0, 90, 180].map((d) => d * DEG),
    pTicks: [-20, -10, 0, 10, 20],
    fmtQ: degrees,
    reach: TWO_PI,
    spacing: PENDULUM_TOP / 5,
    max: PENDULUM_TOP * 2.6,
    second: { q: 0, p: 21 },
    watch: { label: 'within 30° of the top', inside: (q) => Math.cos(q) < Math.cos(150 * DEG) },
    presets: [
      { label: 'Small swing, 20°', q: 20 * DEG, p: 0 },
      { label: '90°', q: 90 * DEG, p: 0 },
      { label: '170°', q: 170 * DEG, p: 0 },
      { label: 'Exactly upside down', q: Math.PI, p: 0 },
      { label: 'A hair off', q: 179.9 * DEG, p: 0 },
      { label: 'Just over the top', q: 0, p: P_TOP * 1.002 },
      { label: 'Whirling', q: 0, p: 23 },
    ],
  }),
  spring: toy({
    id: 'spring',
    label: 'Mass on a spring',
    system: springSystem(4, 1),
    qLabel: 'position q (m)',
    pLabel: 'momentum p (kg·m/s)',
    pUnit: 'kg·m/s',
    qRange: [-2, 2],
    pRange: [-4, 4],
    qTicks: [-2, -1, 0, 1, 2],
    pTicks: [-4, -2, 0, 2, 4],
    fmtQ: metres,
    reach: 6,
    spacing: 1,
    max: 12,
    second: { q: 0.7, p: 0 },
    presets: [
      { label: 'Pulled 0.5 m', q: 0.5, p: 0 },
      { label: 'Pulled 1.5 m', q: 1.5, p: 0 },
      { label: 'Struck at rest', q: 0, p: 2 },
      { label: 'At rest', q: 0, p: 0 },
    ],
  }),
  well: toy({
    id: 'well',
    label: 'Double well',
    system: doubleWellSystem(2, 1, 1),
    qLabel: 'position q (m)',
    pLabel: 'momentum p (kg·m/s)',
    pUnit: 'kg·m/s',
    qRange: [-1.8, 1.8],
    pRange: [-3.4, 3.4],
    qTicks: [-1, 0, 1],
    pTicks: [-3, -2, -1, 0, 1, 2, 3],
    fmtQ: metres,
    reach: 4,
    spacing: 0.5,
    max: 7,
    second: { q: -1.3, p: 0 },
    watch: { label: 'within 0.2 m of the hump', inside: (q) => Math.abs(q) < 0.2 },
    presets: [
      { label: 'In the right valley', q: 1.25, p: 0 },
      { label: 'Almost over the hump', q: 1.41, p: 0 },
      { label: 'Over the hump', q: 1.55, p: 0 },
      { label: 'On the hump', q: 0, p: 0 },
    ],
  }),
  ball: toy({
    id: 'ball',
    label: 'Bouncing ball',
    system: ballSystem(1),
    qLabel: 'height q (m)',
    pLabel: 'momentum p (kg·m/s)',
    pUnit: 'kg·m/s',
    qRange: [-0.4, 5],
    pRange: [-10.5, 10.5],
    qTicks: [0, 1, 2, 3, 4, 5],
    pTicks: [-10, -5, 0, 5, 10],
    fmtQ: metres,
    reach: 12,
    spacing: G_EARTH / 2,
    max: 50,
    second: { q: 1.5, p: 0 },
    presets: [
      { label: 'Dropped from 3 m', q: 3, p: 0 },
      { label: 'Dropped from 1 m', q: 1, p: 0 },
      { label: 'Thrown up', q: 0, p: 9 },
    ],
  }),
  hill: toy({
    id: 'hill',
    label: 'Particle and a hill',
    system: hillSystem(10, 1, 1),
    qLabel: 'position q (m)',
    pLabel: 'momentum p (kg·m/s)',
    pUnit: 'kg·m/s',
    qRange: [-4, 4],
    pRange: [-7, 7],
    qTicks: [-4, -2, 0, 2, 4],
    pTicks: [-6, -3, 0, 3, 6],
    fmtQ: metres,
    reach: 10,
    spacing: 2,
    max: 34,
    second: { q: -3.8, p: 5 },
    watch: { label: 'within 0.5 m of the hilltop', inside: (q) => Math.abs(q) < 0.5 },
    presets: [
      { label: 'Too slow', q: -3.8, p: 4 },
      { label: 'Only just too slow', q: -3.8, p: 4.47 },
      { label: 'Over the top', q: -3.8, p: 5 },
      { label: 'On the hilltop', q: 0, p: 0 },
    ],
  }),
};

export const TOY_IDS: ToyId[] = ['pendulum', 'spring', 'well', 'ball', 'hill'];

/** The state each toy starts in. */
export const START: Record<ToyId, State> = {
  pendulum: { q: 120 * DEG, p: 0 },
  spring: { q: 1.2, p: 0 },
  well: { q: 1.25, p: 0 },
  ball: { q: 3, p: 0 },
  hill: { q: -3.8, p: 4 },
};
