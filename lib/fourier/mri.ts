/**
 * MRI as a Fourier machine. The scanner records the image's 2D Fourier
 * transform ("k-space") one line at a time; the picture is the inverse FFT
 * of whatever has been recorded so far, with unrecorded samples left at
 * zero. Skipping lines saves time and folds copies of the image ("ghosts")
 * on top of itself.
 */

import { fft2dInPlace } from './fft';
import { seededRandom } from './signals';
import type { ImageSpectrum } from './image';

export type ScanPattern = 'sequential' | 'center-out' | 'skip2' | 'skip4' | 'random' | 'radial';

/** Natural-order indices of k-space row ky (signed, −n/2 … n/2 − 1). */
function row(ky: number, n: number): number[] {
  const r = ((ky % n) + n) % n;
  return Array.from({ length: n }, (_, x) => r * n + x);
}

/**
 * The acquisition plan: one entry per readout ("line"), each a list of
 * k-space indices in natural FFT order.
 */
export function scanPlan(pattern: ScanPattern, n: number, seed = 3): number[][] {
  const half = n / 2;
  const all = Array.from({ length: n }, (_, i) => i - half); // top of the display to the bottom
  switch (pattern) {
    case 'sequential':
      return all.map((ky) => row(ky, n));
    case 'center-out':
      return [...all].sort((a, b) => Math.abs(a) - Math.abs(b) || a - b).map((ky) => row(ky, n));
    case 'skip2':
      return all.filter((ky) => ky % 2 === 0).map((ky) => row(ky, n));
    case 'skip4':
      return all.filter((ky) => ky % 4 === 0).map((ky) => row(ky, n));
    case 'random': {
      // a fully sampled centre (where the energy is) plus a random quarter of the rest
      const rand = seededRandom(seed);
      const centre = all.filter((ky) => Math.abs(ky) < n / 16);
      const outer = all.filter((ky) => Math.abs(ky) >= n / 16 && rand() < 0.25);
      const lines = [...centre, ...outer];
      for (let i = lines.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [lines[i], lines[j]] = [lines[j], lines[i]];
      }
      return lines.map((ky) => row(ky, n));
    }
    case 'radial': {
      // n/2 spokes through the centre, snapped to the grid: about a third of the ≈ πn/2 that full sampling needs
      const spokes = n / 2;
      const plan: number[][] = [];
      for (let s = 0; s < spokes; s++) {
        // golden-angle ordering spreads early spokes evenly
        const theta = (s * Math.PI * (3 - Math.sqrt(5))) % Math.PI;
        const set = new Set<number>();
        for (let r = -half; r < half; r += 0.5) {
          const kx = Math.round(r * Math.cos(theta));
          const ky = Math.round(r * Math.sin(theta));
          if (kx < -half || kx >= half || ky < -half || ky >= half) continue;
          set.add((((ky % n) + n) % n) * n + (((kx % n) + n) % n));
        }
        plan.push([...set]);
      }
      return plan;
    }
  }
}

/** Magnitude image |IFFT(k-space × mask)|, as a scanner displays it. */
export function reconstructMagnitude(spec: ImageSpectrum, mask: ArrayLike<number>): Float64Array {
  const { n } = spec;
  const re = new Float64Array(n * n);
  const im = new Float64Array(n * n);
  for (let i = 0; i < n * n; i++) {
    if (!mask[i]) continue;
    re[i] = spec.re[i];
    im[i] = spec.im[i];
  }
  fft2dInPlace(re, im, n, n, true);
  for (let i = 0; i < n * n; i++) re[i] = Math.hypot(re[i], im[i]);
  return re;
}

/** Root-mean-square difference between two images. */
export function rmsError(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2;
  return Math.sqrt(s / a.length);
}
