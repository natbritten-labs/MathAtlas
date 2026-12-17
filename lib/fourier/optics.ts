/**
 * Far-field (Fraunhofer) diffraction. Light passing through a mask spreads out, and far away its
 * amplitude is the 2D Fourier transform of the mask; what a screen or film records is the
 * intensity, the squared magnitude. A crystal is a lattice of atoms, so X-rays scattered by it
 * show a lattice of bright spots, which is how crystal structures are read.
 */

import { imageSpectrum, logMagnitudeCentered } from './image';

export type Aperture = 'slit' | 'double-slit' | 'circle' | 'grating' | 'lattice';

/**
 * An n × n aperture mask (1 where light passes). `size` is the slit width, circle diameter or
 * hole diameter in pixels; `spacing` the distance between slits, lines or lattice points.
 */
export function aperture(kind: Aperture, n: number, size: number, spacing: number): Float64Array {
  const out = new Float64Array(n * n);
  const c = n / 2;
  // a slit `size` pixels wide centred on column offset `at` (pixel centres sit at whole offsets)
  const inSlit = (dx: number, at: number) => Math.abs(dx - at + 0.5) < size / 2;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const dx = x - c;
      const dy = y - c;
      let v = 0;
      switch (kind) {
        case 'slit':
          v = inSlit(dx, 0) && Math.abs(dy) < n / 4 ? 1 : 0;
          break;
        case 'double-slit':
          v = (inSlit(dx, -spacing / 2) || inSlit(dx, spacing / 2)) && Math.abs(dy) < n / 4 ? 1 : 0;
          break;
        case 'circle':
          v = dx * dx + dy * dy <= (size / 2) ** 2 ? 1 : 0;
          break;
        case 'grating':
          v = Math.abs(dy) < n / 4 && Math.abs(dx) < n / 4 && ((x % spacing) + spacing) % spacing < size ? 1 : 0;
          break;
        case 'lattice': {
          // a patch of a square lattice of small round holes
          if (dx * dx + dy * dy > (n / 3) ** 2) break;
          const lx = ((x % spacing) + spacing) % spacing - spacing / 2;
          const ly = ((y % spacing) + spacing) % spacing - spacing / 2;
          v = lx * lx + ly * ly <= (size / 2) ** 2 ? 1 : 0;
          break;
        }
      }
      out[y * n + x] = v;
    }
  }
  return out;
}

/** Diffraction intensity |F|², centred (zero frequency in the middle), normalised to peak 1. */
export function diffractionIntensity(mask: ArrayLike<number>, n: number): Float64Array {
  const spec = imageSpectrum(mask, n);
  const out = new Float64Array(n * n);
  let peak = 0;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = (((y + n / 2) % n) * n + ((x + n / 2) % n)) | 0;
      const v = spec.re[i] ** 2 + spec.im[i] ** 2;
      out[y * n + x] = v;
      if (v > peak) peak = v;
    }
  }
  if (peak > 0) for (let i = 0; i < out.length; i++) out[i] /= peak;
  return out;
}

/** The same pattern on a log scale in [0, 1], as a photograph with a long exposure shows it. */
export function diffractionImage(mask: ArrayLike<number>, n: number): Float64Array {
  return logMagnitudeCentered(imageSpectrum(mask, n));
}
