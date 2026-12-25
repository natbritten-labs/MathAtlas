/**
 * Coulomb's torsion balance. In the first of his memoirs of 1785 he reports three positions of the
 * two like-charged balls and the total twist of the wire that held them there. A wire's torque is
 * proportional to its twist, so the twist stands for the force.
 * Source: C. A. Coulomb, "Premier mémoire sur l'électricité et le magnétisme", Histoire de
 * l'Académie Royale des Sciences, 1785, pp. 569–577.
 */
export const COULOMB_1785 = [
  { apart: 36, twist: 36 },
  { apart: 18, twist: 144 },
  { apart: 8.5, twist: 575.5 },
] as const;

const DEG = Math.PI / 180;

/** Torque on the arm for a force ∝ 1/distance^n between balls `apart` degrees round a circle, up to a constant. */
export function balanceTorque(apart: number, n: number): number {
  const half = (apart * DEG) / 2;
  return Math.cos(half) / (2 * Math.sin(half)) ** n;
}

/** Where the arm settles (degrees from the fixed ball) when the knob is turned by `knob` degrees against the push. */
export function balanceAngle(knob: number, n: number, strength: number): number {
  let lo = 0.5;
  let hi = 179;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    // The push falls with distance and the wire's twist (knob + arm) grows, so they cross once.
    if (strength * balanceTorque(mid, n) > knob + mid) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Strength that makes the balance rest at 36° with the knob untouched, as Coulomb's did. */
export const strengthFor = (n: number) => COULOMB_1785[0].twist / balanceTorque(COULOMB_1785[0].apart, n);

function misses(n: number): number[] {
  const s = strengthFor(n);
  return COULOMB_1785.slice(1).map((d) => (s * balanceTorque(d.apart, n)) / d.twist - 1);
}

/** Root-mean-square relative error of the power law n against Coulomb's three readings, matched at the first. */
export function misfit(n: number): number {
  const e = misses(n);
  return Math.sqrt(e.reduce((a, b) => a + b * b, 0) / e.length);
}
/** The larger of the two misses. */
export const worst = (n: number) => Math.max(...misses(n).map(Math.abs));
