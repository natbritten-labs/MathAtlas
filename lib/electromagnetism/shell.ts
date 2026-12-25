/**
 * What a charged shell would do if the force between charges fell off as 1/r^n. Unit sphere, total
 * charge 1, constants dropped, so that n = 2 gives a field of 1/r² outside. Inside, the inverse
 * square is the only law of this family that gives exactly nothing.
 */

/** Outward radial force on a unit test charge at distance r from the centre of a unit shell of unit charge. */
export function shellForce(r: number, n: number): number {
  if (r <= 1e-9) return 0;
  // With s the distance to a point of the shell, dA ∝ s ds; the radial part of the push is (s² + r² − 1)/2rs.
  const a = Math.abs(1 - r);
  const b = 1 + r;
  const power = (p: number) => (Math.abs(p + 1) < 1e-9 ? Math.log(b / a) : (b ** (p + 1) - a ** (p + 1)) / (p + 1));
  // F = 1/(4r²) ∫ (s² + r² − 1) s^(−n) ds
  return (power(2 - n) + (r * r - 1) * power(-n)) / (4 * r * r);
}

/** Tests of the exponent: the force falls as 1/r^(2 + q). The figure is the largest |q| each allowed. */
export const EXPONENT_TESTS = [
  { who: 'Henry Cavendish', year: 1773, limit: 0.02, note: 'two globes and a pith-ball electrometer; unpublished until 1879' },
  { who: 'Charles-Augustin de Coulomb', year: 1785, limit: null, note: 'torsion balance, direct measurement' },
  { who: 'James Clerk Maxwell and Donald MacAlister', year: 1878, limit: 1 / 21600, note: 'Cavendish’s method with a better electrometer' },
  { who: 'Samuel Plimpton and Willard Lawton', year: 1936, limit: 2e-9, note: 'an alternating voltage on concentric spheres' },
  { who: 'Edwin Williams, James Faller and Henry Hill', year: 1971, limit: 5.8e-16, note: 'measured q = (2.7 ± 3.1) × 10^{−16}' },
] as const;
