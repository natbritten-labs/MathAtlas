import { fftInPlace } from '@/lib/fourier/fft';
import { gaussians } from './nbody';

/**
 * A random sky with a given power spectrum: spherical harmonics summed ring by ring. The same seed
 * always throws the same dice, so changing the spectrum changes the strength of each pattern and
 * not the pattern itself.
 */
export interface SkyMap {
  /** Longitudes (a power of two) and rings from pole to pole. */
  width: number;
  height: number;
  /** Row 0 is next to the north pole. */
  values: Float32Array;
  rms: number;
  /** Strength D_l of each multipole as this sky happens to have it, by l. */
  strength: Float64Array;
}
/** `power` holds D_l = l(l+1)C_l/2π; multipoles from 2 to `top` are used. */
export function skyMap(power: ArrayLike<number>, top: number, width: number, seed: number): SkyMap {
  const height = width / 2;
  const lMax = Math.min(top, power.length - 1, height - 1);
  const g = gaussians(seed);
  const idx = (l: number, m: number) => (l * (l + 1)) / 2 + m;
  const size = idx(lMax, lMax) + 1;
  const ar = new Float64Array(size);
  const ai = new Float64Array(size);
  for (let l = 2; l <= lMax; l++) {
    const s = Math.sqrt(Math.max(0, (2 * Math.PI * power[l]) / (l * (l + 1))));
    ar[idx(l, 0)] = s * g();
    for (let m = 1; m <= l; m++) {
      ar[idx(l, m)] = (s * g()) / Math.SQRT2;
      ai[idx(l, m)] = (s * g()) / Math.SQRT2;
    }
  }
  const strength = new Float64Array(lMax + 1);
  for (let l = 2; l <= lMax; l++) {
    let s = ar[idx(l, 0)] ** 2;
    for (let m = 1; m <= l; m++) s += 2 * (ar[idx(l, m)] ** 2 + ai[idx(l, m)] ** 2);
    strength[l] = (s / (2 * l + 1)) * ((l * (l + 1)) / (2 * Math.PI));
  }
  // Recurrence factors for normalised Legendre functions.
  const A = new Float64Array(size);
  const B = new Float64Array(size);
  for (let m = 0; m <= lMax; m++)
    for (let l = m + 1; l <= lMax; l++) {
      A[idx(l, m)] = Math.sqrt((4 * l * l - 1) / (l * l - m * m));
      B[idx(l, m)] = l > m + 1 ? Math.sqrt(((2 * l + 1) * ((l - 1) ** 2 - m * m)) / ((2 * l - 3) * (l * l - m * m))) : 0;
    }
  const values = new Float32Array(width * height);
  const re = new Float64Array(width);
  const im = new Float64Array(width);
  const nr = new Float64Array(lMax + 1);
  const ni = new Float64Array(lMax + 1);
  const sr = new Float64Array(lMax + 1);
  const si = new Float64Array(lMax + 1);
  let sum = 0;
  let weight = 0;
  for (let j = 0; j < height / 2; j++) {
    const theta = (Math.PI * (j + 0.5)) / height;
    const x = Math.cos(theta);
    const lnSin = Math.log(Math.sin(theta));
    nr.fill(0);
    ni.fill(0);
    sr.fill(0);
    si.fill(0);
    let lnMM = -0.5 * Math.log(4 * Math.PI);
    for (let m = 0; m <= lMax; m++) {
      if (m > 0) lnMM += 0.5 * Math.log((2 * m + 1) / (2 * m)) + lnSin;
      // Start scaled down if P_mm is too small to hold; it grows back along the recurrence.
      let shift = lnMM < -600 ? lnMM : 0;
      let p0 = 0;
      let p1 = (m % 2 ? -1 : 1) * Math.exp(lnMM - shift);
      let scale = shift === 0 ? 1 : 0;
      let q = idx(m, m);
      for (let l = m; l <= lMax; l++) {
        if (l > m) {
          q += l;
          const p = A[q] * x * p1 - B[q] * p0;
          p0 = p1;
          p1 = p;
          if (scale === 0 && Math.abs(p1) > 1e100) {
            p0 *= 1e-100;
            p1 *= 1e-100;
            shift += 100 * Math.LN10;
            if (shift > -200) {
              scale = 1;
              const e = Math.exp(shift);
              p0 *= e;
              p1 *= e;
            }
          }
        }
        if (scale === 0) continue;
        const cr = ar[q] * p1;
        const ci = ai[q] * p1;
        nr[m] += cr;
        ni[m] += ci;
        if ((l + m) % 2) {
          sr[m] -= cr;
          si[m] -= ci;
        } else {
          sr[m] += cr;
          si[m] += ci;
        }
      }
    }
    for (const [fr, fi, row] of [
      [nr, ni, j],
      [sr, si, height - 1 - j],
    ] as const) {
      re.fill(0);
      im.fill(0);
      re[0] = fr[0];
      for (let m = 1; m <= lMax; m++) {
        re[m] = fr[m];
        im[m] = fi[m];
        re[width - m] = fr[m];
        im[width - m] = -fi[m];
      }
      fftInPlace(re, im, true);
      const w = Math.sin(theta);
      for (let i = 0; i < width; i++) {
        const v = re[i] * width;
        values[row * width + i] = v;
        sum += w * v * v;
      }
      weight += w * width;
    }
  }
  return { width, height, values, rms: Math.sqrt(sum / weight), strength };
}
/** The mean square a map should have: Σ (2l+1) C_l / 4π. */
export function expectedSquare(power: ArrayLike<number>, top: number): number {
  let s = 0;
  for (let l = 2; l <= top; l++) s += ((2 * l + 1) * power[l]) / (2 * l * (l + 1));
  return s;
}
