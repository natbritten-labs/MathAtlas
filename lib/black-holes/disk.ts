import { ISCO, circularOrbit, f } from './schwarzschild';

/**
 * A thin accretion disk around a Schwarzschild black hole (G = c = M = 1).
 *
 * Gas orbits on circular geodesics down to the innermost stable circular orbit (r = 6) and then
 * falls in. The flux it radiates from each face, per unit proper area and time, is the
 * Novikov–Thorne / Page–Thorne result (D. N. Page and K. S. Thorne, ApJ 191, 499, 1974), which
 * follows from conservation of energy and angular momentum alone:
 *
 *   F(r) = (Ṁ / 4π√(−g)) · (−Ω′ / (E − ΩL)²) · ∫ from r_in to r of (E − ΩL) L′ dr.
 *
 * For a non-spinning hole the integral has the closed form in `fluxExact`; `fluxNumeric`
 * evaluates the general formula directly, and the tests check that the two agree.
 */

/** Page–Thorne flux for a = 0, in units of Ṁ/M², with x = √r and inner edge x₀ = √6. */
export function fluxExact(r: number): number {
  if (!(r > ISCO)) return 0;
  const x = Math.sqrt(r);
  const x0 = Math.sqrt(ISCO);
  const s3 = Math.sqrt(3);
  const bracket =
    x - x0 - (s3 / 2) * Math.log((x - s3) / (x0 - s3)) + (s3 / 2) * Math.log((x + s3) / (x0 + s3));
  return (3 / (8 * Math.PI)) * bracket / (x ** 4 * (x ** 3 - 3 * x));
}

/** The same flux from the general Page–Thorne integral, evaluated numerically (Simpson's rule). */
export function fluxNumeric(r: number, steps = 2000): number {
  if (!(r > ISCO)) return 0;
  const Lp = (q: number) => {
    const h = 1e-5 * q;
    return (circularOrbit(q + h).L - circularOrbit(q - h).L) / (2 * h);
  };
  const integrand = (q: number) => {
    const c = circularOrbit(q);
    return (c.E - c.omega * c.L) * Lp(q);
  };
  const n = steps % 2 === 0 ? steps : steps + 1;
  const h = (r - ISCO) / n;
  let sum = integrand(ISCO + 1e-9) + integrand(r);
  for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * integrand(ISCO + i * h);
  const integral = (sum * h) / 3;
  const c = circularOrbit(r);
  const omegaPrime = -1.5 * r ** -2.5;
  return (1 / (4 * Math.PI * r)) * (-omegaPrime / (c.E - c.omega * c.L) ** 2) * integral;
}

/** Newtonian thin-disk flux 3Ṁ/(8πr³) (1 − √(r_in/r)), the large-r limit. */
export function fluxNewtonian(r: number, rIn = ISCO): number {
  if (!(r > rIn)) return 0;
  return (3 / (8 * Math.PI * r ** 3)) * (1 - Math.sqrt(rIn / r));
}

/** The radius of peak flux, found by golden-section search. */
export function peakFluxRadius(): number {
  let a = ISCO + 0.01;
  let b = 40;
  const g = (Math.sqrt(5) - 1) / 2;
  for (let i = 0; i < 100; i++) {
    const c = b - g * (b - a);
    const d = a + g * (b - a);
    if (fluxExact(c) > fluxExact(d)) b = d;
    else a = c;
  }
  return (a + b) / 2;
}

const PEAK_FLUX = fluxExact(peakFluxRadius());

/** Local emitted temperature relative to the disk's hottest ring: (F/F_max)^(1/4). */
export function relativeTemperature(r: number): number {
  return Math.pow(Math.max(0, fluxExact(r) / PEAK_FLUX), 0.25);
}

/**
 * Frequency ratio g = ν_received / ν_emitted for light from disk gas orbiting at radius r, received
 * by a static observer at radius rObs, for a photon with λ = L_z/E (its angular momentum about the
 * disk's axis per unit energy). Gas orbits with dφ/dt = Ω = r^(−3/2), so
 *   g = 1 / (√f(rObs) · uᵗ · (1 − Ωλ)),  uᵗ = 1/√(1 − 3/r).
 * The first factor is the observer's own clock rate; uᵗ is the emitter's time dilation
 * (gravitational and transverse Doppler together); (1 − Ωλ) is the ordinary Doppler shift.
 */
export function diskRedshift(r: number, lambda: number, rObs = Infinity): number {
  const ut = 1 / Math.sqrt(1 - 3 / r);
  const omega = r ** -1.5;
  const obs = Number.isFinite(rObs) ? Math.sqrt(f(rObs)) : 1;
  return 1 / (obs * ut * (1 - omega * lambda));
}

/**
 * Radiative efficiency of accretion onto a non-spinning hole: the binding energy at the ISCO,
 * 1 − √(8/9) ≈ 5.72%. Hydrogen fusion releases 0.7%.
 */
export const SCHWARZSCHILD_EFFICIENCY = 1 - Math.sqrt(8 / 9);
export const FUSION_EFFICIENCY = 0.0071;

/* ---------------- Colour ---------------- */

const PLANCK_H = 6.62607015e-34;
const BOLTZMANN = 1.380649e-23;
const LIGHT = 299_792_458;

/** Planck spectral radiance B_λ(T) up to a constant, λ in nanometres. */
function planck(lambdaNm: number, T: number): number {
  const l = lambdaNm * 1e-9;
  return 1 / (l ** 5 * (Math.exp((PLANCK_H * LIGHT) / (l * BOLTZMANN * T)) - 1));
}

const lobe = (l: number, mu: number, s1: number, s2: number) => {
  const t = (l - mu) / (l < mu ? s1 : s2);
  return Math.exp(-0.5 * t * t);
};

/**
 * CIE 1931 colour-matching functions, from the multi-lobe Gaussian fit of C. Wyman, P.-P. Sloan
 * and P. Shirley, "Simple analytic approximations to the CIE XYZ color matching functions",
 * Journal of Computer Graphics Techniques 2(2), 2013.
 */
export function cie(l: number): [number, number, number] {
  return [
    1.056 * lobe(l, 599.8, 37.9, 31.0) + 0.362 * lobe(l, 442.0, 16.0, 26.7) - 0.065 * lobe(l, 501.1, 20.4, 26.2),
    0.821 * lobe(l, 568.8, 46.9, 40.5) + 0.286 * lobe(l, 530.9, 16.3, 31.1),
    1.217 * lobe(l, 437.0, 11.8, 36.0) + 0.681 * lobe(l, 459.0, 26.0, 13.8),
  ];
}

/**
 * The colour of a blackbody at temperature T as linear sRGB, scaled so its luminance Y is 1
 * (brightness is handled separately). Channels can exceed 1 or dip slightly below 0 for very
 * hot or cool bodies; callers clamp.
 */
export function blackbodyColour(T: number): [number, number, number] {
  let X = 0;
  let Y = 0;
  let Z = 0;
  for (let l = 380; l <= 780; l += 5) {
    const p = planck(l, T);
    const [x, y, z] = cie(l);
    X += p * x;
    Y += p * y;
    Z += p * z;
  }
  X /= Y;
  Z /= Y;
  Y = 1;
  // XYZ (D65) to linear sRGB.
  return [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z];
}

/** Temperatures covered by the colour table, in kelvin (log-spaced). */
export const COLOUR_TABLE_MIN_T = 1000;
export const COLOUR_TABLE_MAX_T = 40_000;
export const COLOUR_TABLE_SIZE = 48;

/** blackbodyColour sampled at COLOUR_TABLE_SIZE log-spaced temperatures, for the shader. */
export function colourTable(): Float32Array {
  const out = new Float32Array(COLOUR_TABLE_SIZE * 3);
  for (let i = 0; i < COLOUR_TABLE_SIZE; i++) {
    const T = COLOUR_TABLE_MIN_T * (COLOUR_TABLE_MAX_T / COLOUR_TABLE_MIN_T) ** (i / (COLOUR_TABLE_SIZE - 1));
    const c = blackbodyColour(T);
    out[3 * i] = c[0];
    out[3 * i + 1] = c[1];
    out[3 * i + 2] = c[2];
  }
  return out;
}

/** Look up a colour in the table with linear interpolation in log T, exactly as the shader does. */
export function tableColour(table: ArrayLike<number>, T: number): [number, number, number] {
  const x = Math.log(Math.max(COLOUR_TABLE_MIN_T, Math.min(COLOUR_TABLE_MAX_T, T)) / COLOUR_TABLE_MIN_T) / Math.log(COLOUR_TABLE_MAX_T / COLOUR_TABLE_MIN_T);
  const p = x * (COLOUR_TABLE_SIZE - 1);
  const i = Math.min(COLOUR_TABLE_SIZE - 2, Math.floor(p));
  const t = p - i;
  return [0, 1, 2].map((k) => table[3 * i + k] * (1 - t) + table[3 * (i + 1) + k] * t) as [number, number, number];
}
