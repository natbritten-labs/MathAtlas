/**
 * Very-long-baseline interferometry, as done by the Event Horizon Telescope.
 *
 * Each pair of telescopes measures one Fourier component (a "visibility") of the sky's brightness:
 *   V(u, v) = ∬ I(l, m) e^(−2πi(ul + vm)) dl dm,
 * where (u, v) is the separation of the two telescopes as seen from the source, in wavelengths,
 * and (l, m) are angles on the sky in radians. As the Earth turns, each baseline's (u, v) traces an
 * arc, and the image is rebuilt from these sparse samples.
 *
 * Projection (A. R. Thompson, J. M. Moran and G. W. Swenson, Interferometry and Synthesis in Radio
 * Astronomy, 3rd ed., eq. 4.1), for a baseline B in Earth-fixed coordinates and a source at
 * Greenwich hour angle H and declination δ:
 *   u = (sin H Bx + cos H By)/λ,
 *   v = (−sin δ cos H Bx + sin δ sin H By + cos δ Bz)/λ.
 */

import { redshiftMap } from './raytrace';

export interface Station {
  id: string;
  name: string;
  /** Geodetic latitude and east longitude, degrees (approximate site coordinates). */
  lat: number;
  lon: number;
  /** First year it observed with the EHT. */
  since: number;
}

/**
 * EHT sites, positions to about 0.01° (enough for coverage diagrams), from the observatories'
 * published coordinates. The 2017 array observed M87* and Sgr A* in April 2017 (EHT
 * Collaboration, ApJL 875, L2, 2019); the Greenland Telescope joined in 2018 and NOEMA and the
 * Kitt Peak 12 m in 2021.
 */
export const STATIONS: readonly Station[] = [
  { id: 'ALMA', name: 'ALMA, Chile', lat: -23.029, lon: -67.755, since: 2017 },
  { id: 'APEX', name: 'APEX, Chile', lat: -23.006, lon: -67.759, since: 2017 },
  { id: 'JCMT', name: 'JCMT, Hawaii', lat: 19.823, lon: -155.477, since: 2017 },
  { id: 'SMA', name: 'SMA, Hawaii', lat: 19.824, lon: -155.478, since: 2017 },
  { id: 'LMT', name: 'LMT, Mexico', lat: 18.986, lon: -97.315, since: 2017 },
  { id: 'SMT', name: 'SMT, Arizona', lat: 32.702, lon: -109.891, since: 2017 },
  { id: 'PV', name: 'IRAM 30 m, Spain', lat: 37.066, lon: -3.393, since: 2017 },
  { id: 'SPT', name: 'South Pole Telescope', lat: -89.99, lon: -45.0, since: 2017 },
  { id: 'GLT', name: 'Greenland Telescope', lat: 76.535, lon: -68.686, since: 2018 },
  { id: 'NOEMA', name: 'NOEMA, France', lat: 44.634, lon: 5.907, since: 2021 },
  { id: 'KP', name: 'Kitt Peak 12 m, Arizona', lat: 31.957, lon: -111.612, since: 2021 },
];

export const EARTH_RADIUS = 6.371e6;
/** The EHT observes at 230 GHz: λ ≈ 1.3 mm. */
export const WAVELENGTH = 299_792_458 / 230e9;
/** One microarcsecond in radians. */
export const MICROARCSEC = Math.PI / (180 * 3600 * 1e6);

export interface Source {
  name: string;
  /** Declination, degrees. */
  dec: number;
}

export const M87: Source = { name: 'M87*', dec: 12.391 };
export const SGR_A: Source = { name: 'Sgr A*', dec: -29.008 };

const DEG = Math.PI / 180;

function ecef(s: Station): [number, number, number] {
  const la = s.lat * DEG;
  const lo = s.lon * DEG;
  return [EARTH_RADIUS * Math.cos(la) * Math.cos(lo), EARTH_RADIUS * Math.cos(la) * Math.sin(lo), EARTH_RADIUS * Math.sin(la)];
}

/** Elevation of the source above the horizon at a station, radians, at Greenwich hour angle H (radians). */
export function elevation(s: Station, src: Source, H: number): number {
  const la = s.lat * DEG;
  const d = src.dec * DEG;
  const h = H + s.lon * DEG;
  return Math.asin(Math.sin(la) * Math.sin(d) + Math.cos(la) * Math.cos(d) * Math.cos(h));
}

export interface UVPoint {
  u: number;
  v: number;
  /** Indices of the two stations. */
  a: number;
  b: number;
  /** Greenwich hour angle, radians. */
  H: number;
}

/** (u, v) in wavelengths for one baseline at hour angle H. */
export function baselineUV(s1: Station, s2: Station, src: Source, H: number, lambda = WAVELENGTH): [number, number] {
  const p = ecef(s1);
  const q = ecef(s2);
  const B = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
  const d = src.dec * DEG;
  const u = (Math.sin(H) * B[0] + Math.cos(H) * B[1]) / lambda;
  const v = (-Math.sin(d) * Math.cos(H) * B[0] + Math.sin(d) * Math.sin(H) * B[1] + Math.cos(d) * B[2]) / lambda;
  return [u, v];
}

/**
 * Sample the (u, v) plane over a full turn of the Earth: every `stepMinutes`, every pair of the
 * chosen stations that both see the source above `minElevation` degrees contributes a point and
 * its mirror image (−u, −v), which carries the same information for a real-valued sky.
 */
export function uvCoverage(stations: readonly Station[], src: Source, { stepMinutes = 10, minElevation = 15 } = {}): UVPoint[] {
  const out: UVPoint[] = [];
  const steps = Math.round((24 * 60) / stepMinutes);
  for (let k = 0; k < steps; k++) {
    const H = (2 * Math.PI * k) / steps;
    for (let a = 0; a < stations.length; a++) {
      if (elevation(stations[a], src, H) < minElevation * DEG) continue;
      for (let b = a + 1; b < stations.length; b++) {
        if (elevation(stations[b], src, H) < minElevation * DEG) continue;
        const [u, v] = baselineUV(stations[a], stations[b], src, H);
        if (Math.hypot(u, v) < 1e6) continue; // co-located sites (ALMA–APEX, JCMT–SMA) see only the total flux
        out.push({ u, v, a, b, H }, { u: -u, v: -v, a: b, b: a, H });
      }
    }
  }
  return out;
}

/** A square image: n × n pixels covering `fov` radians, row-major with row 0 at the top (north). */
export interface SkyImage {
  n: number;
  fov: number;
  pixels: Float64Array;
}

/** Sky angles (l east, m north) of pixel (i, j), radians. East is to the left, as astronomers draw it. */
export function pixelAngle(img: SkyImage, i: number, j: number): [number, number] {
  const d = img.fov / img.n;
  return [-(i - (img.n - 1) / 2) * d, -(j - (img.n - 1) / 2) * d];
}

export function makeImage(n: number, fov: number, brightness: (l: number, m: number) => number): SkyImage {
  const img: SkyImage = { n, fov, pixels: new Float64Array(n * n) };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) img.pixels[j * n + i] = Math.max(0, brightness(...pixelAngle(img, i, j)));
  return img;
}

/** Normalise an image to unit total flux, in place. */
export function normalise(img: SkyImage): SkyImage {
  const s = img.pixels.reduce((a, b) => a + b, 0);
  if (s > 0) for (let k = 0; k < img.pixels.length; k++) img.pixels[k] /= s;
  return img;
}

/** Visibilities of an image at the given (u, v) points by direct Fourier transform: [re, im] pairs. */
export function visibilities(img: SkyImage, uv: readonly { u: number; v: number }[]): Float64Array {
  const out = new Float64Array(uv.length * 2);
  const { n } = img;
  const ls = Array.from({ length: n }, (_, i) => pixelAngle(img, i, 0)[0]);
  const ms = Array.from({ length: n }, (_, j) => pixelAngle(img, 0, j)[1]);
  for (let k = 0; k < uv.length; k++) {
    const { u, v } = uv[k];
    let re = 0;
    let im = 0;
    for (let j = 0; j < n; j++) {
      const pm = -2 * Math.PI * v * ms[j];
      for (let i = 0; i < n; i++) {
        const I = img.pixels[j * n + i];
        if (I === 0) continue;
        const ph = pm - 2 * Math.PI * u * ls[i];
        re += I * Math.cos(ph);
        im += I * Math.sin(ph);
      }
    }
    out[2 * k] = re;
    out[2 * k + 1] = im;
  }
  return out;
}

/** Bessel function J₀ by its power series (|x| < 25) and asymptotic form beyond. */
export function besselJ0(x: number): number {
  const ax = Math.abs(x);
  if (ax < 25) {
    let term = 1;
    let sum = 1;
    const q = (ax * ax) / 4;
    for (let k = 1; k < 200; k++) {
      term *= -q / (k * k);
      sum += term;
      if (Math.abs(term) < 1e-17 * Math.abs(sum) && k > 5) break;
    }
    return sum;
  }
  return Math.sqrt(2 / (Math.PI * ax)) * Math.cos(ax - Math.PI / 4);
}

/** Visibility amplitude of a thin ring of angular diameter d (radians) at baseline length ρ (wavelengths): J₀(πdρ). */
export function ringVisibility(diameter: number, rho: number): number {
  return besselJ0(Math.PI * diameter * rho);
}

/** The first null of a thin ring's visibility: J₀ vanishes first at 2.4048, so ρ₀ = 2.4048/(πd). */
export function ringFirstNull(diameter: number): number {
  return 2.404825557695773 / (Math.PI * diameter);
}

/** The "dirty image": the inverse transform of the sampled visibilities, averaged over the samples. */
export function dirtyImage(n: number, fov: number, uv: readonly { u: number; v: number }[], vis: Float64Array): SkyImage {
  const img = makeImage(n, fov, () => 0);
  const raw = new Float64Array(n * n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const [l, m] = pixelAngle(img, i, j);
      let s = 0;
      for (let k = 0; k < uv.length; k++) {
        const ph = 2 * Math.PI * (uv[k].u * l + uv[k].v * m);
        s += vis[2 * k] * Math.cos(ph) - vis[2 * k + 1] * Math.sin(ph);
      }
      raw[j * n + i] = s / Math.max(1, uv.length);
    }
  }
  img.pixels = raw;
  return img;
}

/**
 * Regularised reconstruction: find a non-negative image of unit flux that fits the sampled
 * visibilities, preferring smooth images. Minimises
 *   χ² = Σ |V_model − V_data|² / N  +  μ Σ |∇I|²,
 * by projected gradient descent (step, clip negatives, renormalise). Stateful so a demo can run a
 * few iterations per frame.
 */
export interface Reconstruction {
  img: SkyImage;
  chi2: number;
  iterations: number;
  step: number;
}

/** Precomputed Fourier kernels for one coverage and grid, so iterations are cheap. */
export interface Kernel {
  n: number;
  fov: number;
  count: number;
  cos: Float32Array;
  sin: Float32Array;
}

export function makeKernel(n: number, fov: number, uv: readonly { u: number; v: number }[]): Kernel {
  const img: SkyImage = { n, fov, pixels: new Float64Array(0) };
  const N = n * n;
  const cos = new Float32Array(uv.length * N);
  const sin = new Float32Array(uv.length * N);
  for (let k = 0; k < uv.length; k++) {
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const [l, m] = pixelAngle(img, i, j);
        const ph = -2 * Math.PI * (uv[k].u * l + uv[k].v * m);
        cos[k * N + j * n + i] = Math.cos(ph);
        sin[k * N + j * n + i] = Math.sin(ph);
      }
    }
  }
  return { n, fov, count: uv.length, cos, sin };
}

export function startReconstruction(n: number, fov: number, blurDiameter: number): Reconstruction {
  // Start from a round Gaussian blob as wide as the expected source.
  const s = blurDiameter / 2.355;
  const img = normalise(makeImage(n, fov, (l, m) => Math.exp(-(l * l + m * m) / (2 * s * s))));
  return { img, chi2: Infinity, iterations: 0, step: 0.5 };
}

export function reconstructStep(state: Reconstruction, kernel: Kernel, data: Float64Array, iterations = 1, smooth = 0.02): Reconstruction {
  const { n } = kernel;
  const N = n * n;
  let pixels = new Float64Array(state.img.pixels);
  let chi2 = state.chi2;
  let step = state.step;
  const K = kernel.count;
  const evaluate = (p: Float64Array) => {
    const resid = new Float64Array(2 * K);
    let c = 0;
    for (let k = 0; k < K; k++) {
      let re = 0;
      let im = 0;
      const o = k * N;
      for (let q = 0; q < N; q++) {
        const I = p[q];
        if (I === 0) continue;
        re += I * kernel.cos[o + q];
        im += I * kernel.sin[o + q];
      }
      resid[2 * k] = re - data[2 * k];
      resid[2 * k + 1] = im - data[2 * k + 1];
      c += resid[2 * k] ** 2 + resid[2 * k + 1] ** 2;
    }
    let tv = 0;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const v = p[j * n + i];
        if (i + 1 < n) tv += (p[j * n + i + 1] - v) ** 2;
        if (j + 1 < n) tv += (p[(j + 1) * n + i] - v) ** 2;
      }
    }
    return { resid, chi2: c / K, total: c / K + smooth * tv * N };
  };
  let cur = evaluate(pixels);
  for (let it = 0; it < iterations; it++) {
    const grad = new Float64Array(N);
    for (let k = 0; k < K; k++) {
      const o = k * N;
      const rr = cur.resid[2 * k];
      const ri = cur.resid[2 * k + 1];
      for (let q = 0; q < N; q++) grad[q] += (2 / K) * (rr * kernel.cos[o + q] + ri * kernel.sin[o + q]);
    }
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const q = j * n + i;
        const v = pixels[q];
        let lap = 0;
        if (i > 0) lap += v - pixels[q - 1];
        if (i + 1 < n) lap += v - pixels[q + 1];
        if (j > 0) lap += v - pixels[q - n];
        if (j + 1 < n) lap += v - pixels[q + n];
        grad[q] += 2 * smooth * N * lap;
      }
    }
    // Keep the total flux fixed: remove the gradient's mean, so a step only moves brightness around.
    let mean = 0;
    for (let q = 0; q < N; q++) mean += grad[q] / N;
    for (let q = 0; q < N; q++) grad[q] -= mean;
    // Backtracking: shrink the step until the objective falls.
    let accepted = false;
    for (let tries = 0; tries < 10; tries++) {
      const next = new Float64Array(N);
      let sum = 0;
      for (let q = 0; q < N; q++) {
        next[q] = Math.max(0, pixels[q] - (step / N) * grad[q]);
        sum += next[q];
      }
      if (sum > 0) for (let q = 0; q < N; q++) next[q] /= sum;
      const trial = evaluate(next);
      if (trial.total < cur.total) {
        pixels = next;
        cur = trial;
        step *= 1.3;
        accepted = true;
        break;
      }
      step *= 0.4;
    }
    if (!accepted) break;
  }
  chi2 = cur.chi2;
  return { img: { n, fov: kernel.fov, pixels }, chi2, iterations: state.iterations + iterations, step };
}

/** Diameter where the azimuthally averaged radial profile about the image centre peaks. */
export function ringDiameter(img: SkyImage): number {
  const { n } = img;
  const bins = Math.floor(n / 2);
  const sum = new Float64Array(bins);
  const cnt = new Float64Array(bins);
  const d = img.fov / n;
  // About the image centre, where the hole is placed.
  const cx = (n - 1) / 2;
  const cy = (n - 1) / 2;
  let tot = 0;
  for (let q = 0; q < img.pixels.length; q++) tot += img.pixels[q];
  if (!(tot > 0)) return NaN;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const r = Math.hypot(i - cx, j - cy);
      const b = Math.round(r);
      if (b < bins) {
        sum[b] += img.pixels[j * n + i];
        cnt[b] += 1;
      }
    }
  }
  let best = 1;
  for (let b = 1; b < bins - 1; b++) if (cnt[b] && sum[b] / cnt[b] > sum[best] / Math.max(1, cnt[best])) best = b;
  const y = (b: number) => (cnt[b] ? sum[b] / cnt[b] : 0);
  const a0 = y(best - 1);
  const a1 = y(best);
  const a2 = y(best + 1);
  const denom = a0 - 2 * a1 + a2;
  const off = denom !== 0 ? (0.5 * (a0 - a2)) / denom : 0;
  return 2 * (best + Math.max(-0.5, Math.min(0.5, off))) * d;
}

/** Angular size GM/(c²D) of one mass unit, radians, for a mass in M☉ at distance D in parsecs. */
export function massAngle(massSolar: number, distancePc: number): number {
  return (massSolar * 1476.6250385) / (distancePc * 3.0856775814913673e16);
}

/**
 * A test image for reconstruction, made by the ray tracer: a thin sheet of glowing gas on circular
 * orbits reaching in to the photon orbit at 3M of a non-spinning hole (a simple model; real gas
 * inside 6M spirals in), seen at `inclinationDeg` from its axis, emitting as r⁻³ and observed with
 * brightness g⁴ times that. Like the gas round M87*, it is brightest near the shadow's edge. The image spans `widthM` mass units on n × n pixels; its field
 * of view in radians is widthM times the angle of one mass unit, `unitAngle`.
 */
export function raytracedTruth(n: number, widthM: number, unitAngle: number, inclinationDeg: number): SkyImage {
  const camR = 200;
  const cam = { r: camR, inclination: inclinationDeg * DEG, azimuth: 0, yaw: 0, pitch: 0, fov: 2 * Math.atan(widthM / (2 * camR)) };
  const { g, r } = redshiftMap(cam, { on: true, rIn: 3.02, rOut: 30 }, n, n);
  const img: SkyImage = { n, fov: widthM * unitAngle, pixels: new Float64Array(n * n) };
  for (let q = 0; q < n * n; q++) img.pixels[q] = Number.isFinite(g[q]) && Number.isFinite(r[q]) ? g[q] ** 4 / r[q] ** 3 : 0;
  return normalise(img);
}
