/**
 * Matter waves off a crystal. C. Davisson and L. H. Germer (Phys. Rev. 30, 705, 1927) sent electrons
 * straight at the face of a nickel crystal whose rows of atoms are 0.215 nm apart, and at 54 volts
 * found a beam at 50°. Rows of atoms act as a grating: strong beams leave where d·sin φ is a whole
 * number of wavelengths.
 */
export const NICKEL_ROWS = 0.215;
export const DAVISSON_GERMER = { volts: 54, degrees: 50 };

/** Brightness at angle φ from N rows a distance d apart, 1 at the top of a beam. */
export function gratingPattern(phi: number, d: number, wavelength: number, rows: number): number {
  const half = (Math.PI * d * Math.sin(phi)) / wavelength;
  const s = Math.sin(half);
  if (Math.abs(s) < 1e-9) return 1;
  return (Math.sin(rows * half) / (rows * s)) ** 2;
}

/** Angles (radians) of the beams other than the one straight back, or none if the wave is too long. */
export function beamAngles(d: number, wavelength: number): number[] {
  const out: number[] = [];
  for (let n = 1; n * wavelength <= d; n++) out.push(Math.asin((n * wavelength) / d));
  return out;
}
