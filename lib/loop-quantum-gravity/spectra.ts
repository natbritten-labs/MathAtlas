/**
 * The discrete spectra of quantum geometry.
 *
 * In loop quantum gravity area and volume are not numbers attached to a surface,
 * they are self-adjoint operators on the kinematical Hilbert space, and their
 * spectra turn out to be discrete. Area is the easy one: a surface only picks up
 * area where a spin network link punctures it, and each puncture of spin j
 * contributes 8*pi*gamma*sqrt(j(j+1)) in Planck areas.
 */

import { BARBERO_IMMIRZI, areaCoefficient, PLANCK_AREA, PLANCK_VOLUME } from './constants';

/** The Casimir length sqrt(j(j+1)) of the SU(2) irrep of spin j. */
export function casimirLength(j: number): number {
  return Math.sqrt(j * (j + 1));
}

/**
 * The area, in Planck areas, contributed by a single puncture of spin j.
 * The j = 1/2 puncture gives the area gap: 4*sqrt(3)*pi*gamma ~ 5.17 Planck areas.
 */
export function punctureArea(j: number, gamma: number = BARBERO_IMMIRZI): number {
  return areaCoefficient(gamma) * casimirLength(j);
}

/** The smallest nonzero area a surface can have: one j = 1/2 puncture. */
export function areaGap(gamma: number = BARBERO_IMMIRZI): number {
  return punctureArea(0.5, gamma);
}

/**
 * Total area of a surface pierced by punctures of the given spins, in Planck areas.
 * Punctures simply add: the area operator is a sum of commuting contributions.
 */
export function totalArea(spins: number[], gamma: number = BARBERO_IMMIRZI): number {
  return spins.reduce((sum, j) => sum + punctureArea(j, gamma), 0);
}

/** Convert an area in Planck areas to square metres. */
export function areaInSquareMetres(planckAreas: number): number {
  return planckAreas * PLANCK_AREA;
}

/** Convert a volume in Planck volumes to cubic centimetres. */
export function volumeInCubicCentimetres(planckVolumes: number): number {
  return planckVolumes * PLANCK_VOLUME * 1e6;
}

/**
 * All half-integer spins from 1/2 up to jMax, the labels an area eigenvalue
 * can be built from.
 */
export function spinLadder(jMax: number): number[] {
  const out: number[] = [];
  for (let twoJ = 1; twoJ <= Math.round(2 * jMax); twoJ++) out.push(twoJ / 2);
  return out;
}

export interface AreaLevel {
  /** The multiset of spins realising this eigenvalue, sorted descending. */
  spins: number[];
  /** Eigenvalue in Planck areas. */
  area: number;
}

/**
 * Enumerate every area eigenvalue reachable with at most `maxPunctures`
 * punctures of spin at most `jMax`, sorted by area.
 *
 * This is what makes the spectrum interesting: near zero the levels are widely
 * and irregularly spaced, but the number of ways to hit a given large area grows
 * fast, so the spectrum crowds towards a continuum exactly where classical
 * geometry is supposed to take over.
 */
export function areaSpectrum(
  maxPunctures: number,
  jMax: number,
  gamma: number = BARBERO_IMMIRZI
): AreaLevel[] {
  const ladder = spinLadder(jMax);
  const levels: AreaLevel[] = [];

  const walk = (start: number, chosen: number[]) => {
    if (chosen.length > 0) {
      levels.push({ spins: [...chosen].reverse(), area: totalArea(chosen, gamma) });
    }
    if (chosen.length === maxPunctures) return;
    for (let i = start; i < ladder.length; i++) {
      chosen.push(ladder[i]);
      walk(i, chosen);
      chosen.pop();
    }
  };

  walk(0, []);
  levels.sort((a, b) => a.area - b.area);
  return levels;
}

/**
 * Mean gap between consecutive area eigenvalues in a window around `area`.
 * Falls off roughly exponentially, which is the technical statement of
 * "discreteness is invisible above the Planck scale".
 */
export function meanLevelSpacing(levels: AreaLevel[], area: number, window: number): number {
  const inWindow = levels.filter((l) => Math.abs(l.area - area) <= window / 2);
  if (inWindow.length < 2) return window;
  return window / (inWindow.length - 1);
}

/**
 * Semiclassical volume of a node, in Planck volumes.
 *
 * The exact volume operator is a messy antisymmetric matrix on the intertwiner
 * space, but its large-spin eigenvalues track the volume of the classical
 * polyhedron whose faces have the corresponding areas. `dimensionlessVolume` is
 * that polyhedron's volume with faces measured in units of sqrt(j(j+1)); the
 * prefactor restores the units.
 */
export function nodeVolume(
  dimensionlessVolume: number,
  gamma: number = BARBERO_IMMIRZI
): number {
  return Math.pow(areaCoefficient(gamma), 1.5) * dimensionlessVolume;
}
