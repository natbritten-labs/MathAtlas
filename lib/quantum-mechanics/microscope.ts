/**
 * The scanning tunnelling microscope in J. Tersoff and D. R. Hamann's picture (1983): the current is
 * proportional to the density of the surface's electrons at the centre of the tip. Out in the vacuum
 * each surface atom's density fades as e^(−2κr), with κ set by the work function.
 */
import { waveNumber } from './units';

/** Rate of decay κ of a wave outside a metal of this work function (eV), 1/nm. */
export const decayRate = (workFunction: number) => waveNumber(workFunction);

/** Factor by which the current falls when the tip moves away by `d` nm. */
export const currentRatio = (d: number, workFunction: number) => Math.exp(-2 * decayRate(workFunction) * d);

export interface Surface {
  /** Atoms along the scan as (x, height) in nm; one may be missing or raised. */
  atoms: readonly { x: number; z: number }[];
  workFunction: number;
}

/** A row of atoms this far apart, with one missing and one extra sitting on top. */
export function rowSurface(spacing: number, count: number, missing: number | null, extra: number | null, workFunction: number): Surface {
  const atoms: { x: number; z: number }[] = [];
  for (let i = 0; i < count; i++) if (i !== missing) atoms.push({ x: (i - (count - 1) / 2) * spacing, z: 0 });
  // An atom resting in the hollow between two others.
  if (extra !== null) atoms.push({ x: (extra + 0.5 - (count - 1) / 2) * spacing, z: spacing * Math.sqrt(0.75) });
  return { atoms, workFunction };
}

/** Current at a tip position, in units of that from a single atom at distance `unit`. */
export function current(s: Surface, x: number, z: number, unit = 0.6): number {
  const k = decayRate(s.workFunction);
  let sum = 0;
  for (const a of s.atoms) sum += Math.exp(-2 * k * (Math.hypot(x - a.x, z - a.z) - unit));
  return sum;
}

/** The height at which the current equals `target`: the path of a tip held at constant current. */
export function heightFor(s: Surface, x: number, target: number): number {
  let lo = 0.05;
  let hi = 4;
  for (let i = 0; i < 60; i++) {
    const mid = 0.5 * (lo + hi);
    if (current(s, x, mid) > target) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}
