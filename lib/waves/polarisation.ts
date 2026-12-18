/**
 * Polarisation by Jones calculus: the electric field of fully polarised light as a two-component
 * vector, and each optical element as a 2 × 2 matrix acting on it. Linear polarisers and wave
 * plates are enough for Malus's law, the three-polariser surprise and circular polarisation.
 *
 * Complex numbers are pairs [re, im]; a Jones vector is [Ex, Ey].
 */

type C = [number, number];
export type Jones = [C, C];
type Matrix = [[C, C], [C, C]];

const mul = (a: C, b: C): C => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const add = (a: C, b: C): C => [a[0] + b[0], a[1] + b[1]];
const re = (x: number): C => [x, 0];

/** Light linearly polarised at angle θ from the x axis, intensity 1. */
export function linear(theta: number): Jones {
  return [re(Math.cos(theta)), re(Math.sin(theta))];
}

/** Intensity |Ex|² + |Ey|². */
export function intensity([x, y]: Jones): number {
  return x[0] * x[0] + x[1] * x[1] + y[0] * y[0] + y[1] * y[1];
}

/** An ideal linear polariser with its transmission axis at angle θ: the projection onto (cos θ, sin θ). */
export function polariser(theta: number): Matrix {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return [
    [re(c * c), re(c * s)],
    [re(c * s), re(s * s)],
  ];
}

/**
 * A wave plate with its fast axis at angle θ that delays the slow component by `retardance`
 * radians (π/2 for a quarter-wave plate, π for a half-wave plate).
 */
export function wavePlate(theta: number, retardance: number): Matrix {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const e: C = [Math.cos(retardance), Math.sin(retardance)];
  // R(θ) · diag(1, e^{iδ}) · R(−θ)
  return [
    [add(re(c * c), mul(e, re(s * s))), add(re(c * s), mul(e, re(-c * s)))],
    [add(re(c * s), mul(e, re(-c * s))), add(re(s * s), mul(e, re(c * c)))],
  ];
}

export function apply(m: Matrix, [x, y]: Jones): Jones {
  return [add(mul(m[0][0], x), mul(m[0][1], y)), add(mul(m[1][0], x), mul(m[1][1], y))];
}

/** Malus's law: the fraction of polarised light a polariser at angle θ to it lets through, cos²θ. */
export function malus(theta: number): number {
  return Math.cos(theta) ** 2;
}

/**
 * Unpolarised light of intensity 1 through polarisers at the given angles in turn. The first
 * passes half (averaging cos² over all directions); each after it passes cos² of the angle
 * between it and the one before. Computed with Jones matrices.
 */
export function throughPolarisers(angles: readonly number[]): number {
  if (angles.length === 0) return 1;
  let field: Jones = linear(angles[0]);
  let I = 0.5;
  for (let i = 1; i < angles.length; i++) field = apply(polariser(angles[i]), field);
  I *= intensity(field);
  return I;
}

/** N polarisers turning in equal steps from 0 to 90°: transmission ½ cos^{2(N−1)}(π / (2(N − 1))). */
export function equalStepsTransmission(N: number): number {
  if (N <= 1) return N === 1 ? 0.5 : 1;
  return 0.5 * Math.cos(Math.PI / (2 * (N - 1))) ** (2 * (N - 1));
}

/**
 * The tip of the electric field over one cycle, for drawing the polarisation ellipse:
 * E(t) = Re(J e^{−iωt}) at `samples` points.
 */
export function fieldEllipse([x, y]: Jones, samples = 64): [number, number][] {
  const out: [number, number][] = [];
  for (let k = 0; k <= samples; k++) {
    const p = (2 * Math.PI * k) / samples;
    const c = Math.cos(p);
    const s = Math.sin(p);
    out.push([x[0] * c + x[1] * s, y[0] * c + y[1] * s]);
  }
  return out;
}
