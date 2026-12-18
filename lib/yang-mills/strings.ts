/**
 * Two small models for the confinement lesson: the area of a stepped surface over a Wilson loop,
 * and the energy of two static charges joined by a string.
 */

/**
 * Number of plaquettes in the surface made by raising some tiles of an R × T sheet by one unit:
 * every tile still has a top, and each step between neighbours (or at the edge) adds one wall.
 */
export function raisedArea(raised: readonly boolean[], R: number, T: number): number {
  const h = (i: number, j: number) => (i >= 0 && i < R && j >= 0 && j < T && raised[j * R + i] ? 1 : 0);
  let area = R * T;
  for (let j = 0; j < T; j++) for (let i = 0; i <= R; i++) area += Math.abs(h(i, j) - h(i - 1, j));
  for (let i = 0; i < R; i++) for (let j = 0; j <= T; j++) area += Math.abs(h(i, j) - h(i, j - 1));
  return area;
}

/** ħc in GeV·fm, and the string tension in GeV/fm for the usual convention √σ = 440 MeV. */
export const HBAR_C = 0.197327;
export const STRING_TENSION = 0.44 ** 2 / HBAR_C;
/** One GeV/fm in newtons. */
export const GEV_PER_FM_IN_NEWTONS = 1.602177e-10 / 1e-15;

/** Distance at which the string between heavy quarks breaks when light quarks exist, in fm (Bali et al., 2005). */
export const BREAKING_DISTANCE = 1.25;

export type ChargePair = 'electric' | 'heavy' | 'light' | 'adjoint';

/** The Cornell form −(π/12)ħc/R + σR, with Lüscher's coefficient for the string's zero-point energy. */
export const stringEnergy = (r: number): number => (-Math.PI / 12) * (HBAR_C / r) + STRING_TENSION * r;

/** SU(2) Casimir ratio j(j + 1)/(3/4) for the triplet: the string between gluon charges starts 8/3 as strong. */
export const ADJOINT_RATIO = 8 / 3;

/**
 * Energy in GeV of two static charges a distance r (fm) apart, up to a constant. Strings to charges
 * that the surrounding field can screen stop growing once it is cheaper to make a screening pair.
 */
export function pairEnergy(kind: ChargePair, r: number): number {
  if (kind === 'electric') return -HBAR_C / 137.036 / r;
  if (kind === 'heavy') return stringEnergy(r);
  if (kind === 'light') return Math.min(stringEnergy(r), stringEnergy(BREAKING_DISTANCE));
  return Math.min(ADJOINT_RATIO * stringEnergy(r), ADJOINT_RATIO * stringEnergy(BREAKING_DISTANCE));
}

export const isBroken = (kind: ChargePair, r: number): boolean => (kind === 'light' || kind === 'adjoint') && r > BREAKING_DISTANCE;

/** The attractive force in GeV/fm: the derivative of the energy. */
export function pairForce(kind: ChargePair, r: number): number {
  if (kind === 'electric') return HBAR_C / 137.036 / (r * r);
  if (isBroken(kind, r)) return 0;
  return ((Math.PI / 12) * (HBAR_C / (r * r)) + STRING_TENSION) * (kind === 'adjoint' ? ADJOINT_RATIO : 1);
}
