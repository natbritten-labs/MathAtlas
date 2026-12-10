/**
 * Angle structures on the figure-eight knot complement, using the ideal triangulation (two
 * tetrahedra) and the Lobachevsky function from the Poincaré Conjecture module's lib/poincare/ideal.
 *
 * An angle structure gives each tetrahedron three positive dihedral angles α, β, γ adding to π (each
 * on a pair of opposite edges) such that the angles round every edge of the triangulation add to 2π.
 * Its volume is the sum over tetrahedra of Λ(α) + Λ(β) + Λ(γ), the volume each tetrahedron would have
 * as an ideal hyperbolic tetrahedron with those angles. Casson and Rivin showed that this volume is a
 * concave function on the space of angle structures, and that a maximum inside it is the complete
 * hyperbolic structure; for the figure-eight knot that is both tetrahedra regular, volume 2.02988….
 *
 * For this gluing the two edge classes give one independent equation,
 *     2α₀ + γ₀ + 2α₁ + γ₁ = 2π,   equivalently   α₀ − β₀ = β₁ − α₁,
 * so an angle structure is fixed by tetrahedron 0's angles (α₀, β₀) and s₁ = α₁ + β₁.
 */
import { analyseGluing, edgeParameter, lobachevsky } from '@/lib/poincare/ideal';

export type Angles = [number, number, number];

export interface AngleStructure {
  tet: [Angles, Angles];
}

/** The angle structure with tetrahedron 0 angles (a0, b0, π − a0 − b0) and α₁ + β₁ = s1. */
export function structureFrom(a0: number, b0: number, s1: number): AngleStructure {
  const k = a0 - b0; // = β₁ − α₁
  const a1 = (s1 - k) / 2;
  const b1 = (s1 + k) / 2;
  return { tet: [[a0, b0, Math.PI - a0 - b0], [a1, b1, Math.PI - s1]] };
}

/**
 * The lopsided but valid angle structure the Figure-Eight Volume demo starts from, as (a0, b0, s1):
 * s1 must lie strictly between |a0 − b0| and π, or some angle of tetrahedron 1 is negative.
 */
export const START: [number, number, number] = [0.5, 1.6, 1.9];

/** True when every angle is positive (and each triple adds to π, which structureFrom guarantees). */
export const isValid = (s: AngleStructure) => s.tet.every((t) => t.every((a) => a > 0 && a < Math.PI));

/** The range of s1 allowed for the given tetrahedron-0 angles: |α₀ − β₀| < s1 < π. */
export const s1Range = (a0: number, b0: number): [number, number] => [Math.abs(a0 - b0), Math.PI];

export const tetVolume = (t: Angles) => t.reduce((s, a) => s + lobachevsky(a), 0);
export const volume = (s: AngleStructure) => tetVolume(s.tet[0]) + tetVolume(s.tet[1]);

/** The angle sums round the two edge classes of the triangulation (each should be 2π). */
export function edgeSums(s: AngleStructure): number[] {
  return analyseGluing().edgeClasses.map((cls) => cls.reduce((sum, e) => sum + s.tet[e.tet][edgeParameter(e.a, e.b)], 0));
}

/** dΛ/dθ = −log|2 sin θ|. */
const dLob = (t: number) => -Math.log(Math.abs(2 * Math.sin(t)));

/**
 * One step of gradient ascent on the volume in the coordinates (a0, b0, s1), kept inside the space of
 * angle structures (every angle at least `margin`).
 */
export function ascend(a0: number, b0: number, s1: number, rate = 0.08, margin = 0.02): [number, number, number] {
  const [, , g0] = structureFrom(a0, b0, s1).tet[0];
  const [a1, b1, g1] = structureFrom(a0, b0, s1).tet[1];
  // Chain rule: γ₀ = π − a0 − b0, α₁ = (s1 − a0 + b0)/2, β₁ = (s1 + a0 − b0)/2, γ₁ = π − s1.
  const dA0 = dLob(a0) - dLob(g0) - dLob(a1) / 2 + dLob(b1) / 2;
  const dB0 = dLob(b0) - dLob(g0) + dLob(a1) / 2 - dLob(b1) / 2;
  const dS1 = dLob(a1) / 2 + dLob(b1) / 2 - dLob(g1);
  const clampStep = (g: number) => Math.max(-0.15, Math.min(0.15, rate * g));
  let na0 = a0 + clampStep(dA0);
  let nb0 = b0 + clampStep(dB0);
  na0 = Math.max(margin, Math.min(Math.PI - 2 * margin, na0));
  nb0 = Math.max(margin, Math.min(Math.PI - margin - na0, nb0));
  const [lo, hi] = s1Range(na0, nb0);
  const ns1 = Math.max(lo + 2 * margin, Math.min(hi - margin, s1 + clampStep(dS1)));
  return [na0, nb0, ns1];
}
