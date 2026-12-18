/**
 * Electromagnetism as a U(1) gauge theory: the cube whose six fluxes cannot help adding to zero,
 * the integer left over when each flux is only known modulo 2π, and Dirac's sphere, where the two
 * descriptions agree on the equator only if the total flux is a whole number of quanta.
 */
import { wrapAngle } from './gauge-graph';

/** The twelve edges of a unit cube as [from, to]; corners are numbered x + 2y + 4z. */
export const CUBE_EDGES: readonly (readonly [number, number])[] = (() => {
  const out: [number, number][] = [];
  for (let v = 0; v < 8; v++) for (const bit of [1, 2, 4]) if (!(v & bit)) out.push([v, v | bit]);
  return out;
})();

export interface CubeFace {
  name: string;
  /** Corners in order, anticlockwise seen from outside. */
  corners: readonly [number, number, number, number];
}

export const CUBE_FACES: readonly CubeFace[] = [
  { name: 'bottom', corners: [0, 2, 3, 1] },
  { name: 'top', corners: [4, 5, 7, 6] },
  { name: 'front', corners: [0, 1, 5, 4] },
  { name: 'back', corners: [2, 6, 7, 3] },
  { name: 'left', corners: [0, 4, 6, 2] },
  { name: 'right', corners: [1, 3, 7, 5] },
];

/** The sum of link angles round a face, not reduced. */
export function faceAngle(edges: readonly number[], face: CubeFace): number {
  let sum = 0;
  for (let i = 0; i < 4; i++) {
    const a = face.corners[i];
    const b = face.corners[(i + 1) % 4];
    const k = CUBE_EDGES.findIndex(([p, q]) => (p === a && q === b) || (p === b && q === a));
    sum += CUBE_EDGES[k][0] === a ? edges[k] : -edges[k];
  }
  return sum;
}

export interface CubeReport {
  /** Flux through each face reduced to (−π, π], outward positive. */
  physical: number[];
  /** Sum of the unreduced angles: zero, because every edge is walked once each way. */
  rawTotal: number;
  /** Sum of the physical fluxes divided by 2π: the magnetic charge inside (DeGrand and Toussaint, 1980). */
  monopole: number;
}

export function cubeReport(edges: readonly number[]): CubeReport {
  const raw = CUBE_FACES.map((f) => faceAngle(edges, f));
  const physical = raw.map(wrapAngle);
  return {
    physical,
    rawTotal: raw.reduce((s, x) => s + x, 0),
    monopole: Math.round(physical.reduce((s, x) => s + x, 0) / (2 * Math.PI)),
  };
}

/** Flux, in quanta, through the polar cap down to colatitude θ when `n` quanta spread evenly over the sphere. */
export const capFlux = (n: number, theta: number): number => (n * (1 - Math.cos(theta))) / 2;

/**
 * The phase collected round the circle at colatitude θ in quanta, described from the north (the cap
 * above it) and from the south (minus the cap below). They differ by n for every θ.
 */
export function sphereMismatch(n: number, theta: number): { north: number; south: number; gap: number } {
  const north = capFlux(n, theta);
  const south = -capFlux(n, Math.PI - theta);
  return { north, south, gap: north - south };
}

/** How far e^{2πi·gap} is from 1: zero exactly when the wave can be defined on the whole sphere. */
export const seam = (n: number): number => Math.abs(2 * Math.sin(Math.PI * n));
