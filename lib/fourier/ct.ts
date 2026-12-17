/**
 * Computed tomography. An X-ray through the body measures the line integral of its attenuation
 * along the beam; one angle's worth of parallel beams is a projection, and all angles together a
 * sinogram. The projection-slice theorem says the 1D Fourier transform of the projection at angle
 * θ is the slice of the image's 2D Fourier transform along the line at angle θ, so projections
 * from all angles fill in the 2D spectrum. Filtered back-projection inverts this: sharpen each
 * projection with the ramp filter |ω|, then smear it back across the image along its beams.
 *
 * Coordinates: the image is the square [−1, 1]², x to the right and y up; image row 0 is y = 1.
 * The detector coordinate is s = x cos θ + y sin θ.
 */

import { fftInPlace, nextPowerOfTwo } from './fft';
import { SHEPP_LOGAN } from './image';

/** Exact line integral of the modified Shepp–Logan phantom along s = x cos θ + y sin θ. */
export function phantomProjection(theta: number, s: number): number {
  let p = 0;
  for (const [A, a, b, x0, y0, deg] of SHEPP_LOGAN) {
    const alpha = (deg * Math.PI) / 180;
    const sp = s - (x0 * Math.cos(theta) + y0 * Math.sin(theta));
    const phi = theta - alpha;
    const r2 = a * a * Math.cos(phi) ** 2 + b * b * Math.sin(phi) ** 2;
    if (sp * sp <= r2) p += (A * 2 * a * b * Math.sqrt(r2 - sp * sp)) / r2;
  }
  return p;
}

/** Detector positions: D bins of width 2/D across [−1, 1], at their centres. */
export function detectorPositions(D: number): Float64Array {
  return Float64Array.from({ length: D }, (_, j) => -1 + ((j + 0.5) * 2) / D);
}

/** Angles 0 ≤ θ < π, evenly spaced. */
export function projectionAngles(count: number): Float64Array {
  const m = Math.max(1, Math.floor(count));
  return Float64Array.from({ length: m }, (_, i) => (i * Math.PI) / m);
}

/** The phantom's sinogram: sino[i * D + j] is the projection at angle i, detector j. */
export function phantomSinogram(angles: ArrayLike<number>, D: number): Float64Array {
  const s = detectorPositions(D);
  const out = new Float64Array(angles.length * D);
  for (let i = 0; i < angles.length; i++) for (let j = 0; j < D; j++) out[i * D + j] = phantomProjection(angles[i], s[j]);
  return out;
}

/**
 * The Ram–Lak (ramp) filter applied to one projection, as a discrete convolution with
 * h(0) = 1/(4τ²), h(k) = −1/(πkτ)² for odd k and 0 for even k (τ the detector spacing),
 * computed with a zero-padded FFT. The result includes the factor τ of the convolution sum.
 */
export function rampFilter(projection: ArrayLike<number>, tau: number): Float64Array {
  const D = projection.length;
  const P = nextPowerOfTwo(2 * D);
  const hr = new Float64Array(P);
  const hi = new Float64Array(P);
  for (let k = -(D - 1); k <= D - 1; k++) {
    const v = k === 0 ? 1 / (4 * tau * tau) : k % 2 ? -1 / (Math.PI * k * tau) ** 2 : 0;
    hr[(k + P) % P] = v;
  }
  const xr = new Float64Array(P);
  const xi = new Float64Array(P);
  for (let j = 0; j < D; j++) xr[j] = projection[j];
  fftInPlace(hr, hi);
  fftInPlace(xr, xi);
  for (let k = 0; k < P; k++) {
    const r = xr[k] * hr[k] - xi[k] * hi[k];
    const i = xr[k] * hi[k] + xi[k] * hr[k];
    xr[k] = r;
    xi[k] = i;
  }
  fftInPlace(xr, xi, true);
  return Float64Array.from({ length: D }, (_, j) => xr[j] * tau);
}

/**
 * Reconstruct an n × n image from a sinogram by filtered back-projection (or plain
 * back-projection, unfiltered, with `filter` false: a blurred image, for comparison).
 */
export function backProject(sino: ArrayLike<number>, angles: ArrayLike<number>, D: number, n: number, filter = true): Float64Array {
  const tau = 2 / D;
  const out = new Float64Array(n * n);
  const m = angles.length;
  if (m === 0) return out;
  for (let i = 0; i < m; i++) {
    const row = Array.from({ length: D }, (_, j) => sino[i * D + j]);
    const q = filter ? rampFilter(row, tau) : Float64Array.from(row);
    const c = Math.cos(angles[i]);
    const s = Math.sin(angles[i]);
    for (let py = 0; py < n; py++) {
      const y = 1 - (2 * py) / (n - 1);
      for (let px = 0; px < n; px++) {
        const x = (2 * px) / (n - 1) - 1;
        const pos = (x * c + y * s + 1) / tau - 0.5; // fractional detector index
        const j = Math.floor(pos);
        if (j < 0 || j >= D - 1) continue;
        const f = pos - j;
        out[py * n + px] += q[j] * (1 - f) + q[j + 1] * f;
      }
    }
  }
  const scale = filter ? Math.PI / m : 1 / m;
  for (let k = 0; k < n * n; k++) out[k] *= scale;
  return out;
}

/**
 * The projection of an n × n pixel image at angle θ, by sharing each pixel's value (times its
 * area) between the two nearest of D detector bins.
 */
export function projectImage(img: ArrayLike<number>, n: number, theta: number, D: number): Float64Array {
  const out = new Float64Array(D);
  const tau = 2 / D;
  const area = (2 / n) ** 2;
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  for (let py = 0; py < n; py++) {
    const y = 1 - ((py + 0.5) * 2) / n;
    for (let px = 0; px < n; px++) {
      const v = img[py * n + px];
      if (!v) continue;
      const x = ((px + 0.5) * 2) / n - 1;
      const pos = (x * c + y * s + 1) / tau - 0.5;
      const j = Math.floor(pos);
      const f = pos - j;
      if (j >= 0 && j < D) out[j] += (v * area * (1 - f)) / tau;
      if (j + 1 >= 0 && j + 1 < D) out[j + 1] += (v * area * f) / tau;
    }
  }
  return out;
}

/**
 * Both sides of the projection-slice theorem at angle θ, at the angular frequencies ω given:
 * |P̂(ω)|, the 1D Fourier transform of the projection, and |F̂(ω cos θ, ω sin θ)|, the 2D Fourier
 * transform of the image along the slice, each computed directly as a sum.
 */
export function projectionSlice(img: ArrayLike<number>, n: number, theta: number, D: number, omegas: ArrayLike<number>): { projection: Float64Array; slice: Float64Array } {
  const p = projectImage(img, n, theta, D);
  const s = detectorPositions(D);
  const tau = 2 / D;
  const area = (2 / n) ** 2;
  const c = Math.cos(theta);
  const sn = Math.sin(theta);
  const projection = new Float64Array(omegas.length);
  const slice = new Float64Array(omegas.length);
  for (let k = 0; k < omegas.length; k++) {
    const w = omegas[k];
    let re = 0;
    let im = 0;
    for (let j = 0; j < D; j++) {
      re += p[j] * Math.cos(w * s[j]) * tau;
      im -= p[j] * Math.sin(w * s[j]) * tau;
    }
    projection[k] = Math.hypot(re, im);
    let fr = 0;
    let fi = 0;
    for (let py = 0; py < n; py++) {
      const y = 1 - ((py + 0.5) * 2) / n;
      for (let px = 0; px < n; px++) {
        const v = img[py * n + px];
        if (!v) continue;
        const x = ((px + 0.5) * 2) / n - 1;
        const arg = w * (x * c + y * sn);
        fr += v * Math.cos(arg) * area;
        fi -= v * Math.sin(arg) * area;
      }
    }
    slice[k] = Math.hypot(fr, fi);
  }
  return { projection, slice };
}
