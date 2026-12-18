/**
 * From spectra to colours on screen. The CIE 1931 colour-matching functions are approximated by
 * the multi-lobe Gaussian fit of C. Wyman, P.-P. Sloan and P. Shirley, "Simple Analytic
 * Approximations to the CIE XYZ Color Matching Functions", Journal of Computer Graphics
 * Techniques 2(2), 2013, which matches the tabulated functions to within the accuracy that
 * matters on a screen. XYZ goes to sRGB with the standard matrix and transfer curve (IEC 61966-2-1).
 */

function lobe(x: number, mu: number, s1: number, s2: number): number {
  const s = x < mu ? s1 : s2;
  const t = (x - mu) / s;
  return Math.exp(-0.5 * t * t);
}

/** CIE 1931 2° colour-matching functions at wavelength λ in nanometres. */
export function cie(nm: number): [number, number, number] {
  const x = 1.056 * lobe(nm, 599.8, 37.9, 31.0) + 0.362 * lobe(nm, 442.0, 16.0, 26.7) - 0.065 * lobe(nm, 501.1, 20.4, 26.2);
  const y = 0.821 * lobe(nm, 568.8, 46.9, 40.5) + 0.286 * lobe(nm, 530.9, 16.3, 31.1);
  const z = 1.217 * lobe(nm, 437.0, 11.8, 36.0) + 0.681 * lobe(nm, 459.0, 26.0, 13.8);
  return [x, y, z];
}

/** Linear sRGB from XYZ (D65 white). Components may be negative or above 1 (out of gamut). */
export function xyzToLinearRgb([X, Y, Z]: readonly number[]): [number, number, number] {
  return [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z];
}

/** The sRGB transfer curve, for a linear value in [0, 1]. */
export function gammaEncode(v: number): number {
  const c = Math.min(1, Math.max(0, v));
  return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
}

/**
 * Bring an out-of-gamut colour inside by mixing in grey of the same luminance until no channel is
 * negative, then scaling so the largest channel is at most 1 (or `limit`).
 */
export function fitGamut([r, g, b]: readonly number[], limit = 1): [number, number, number] {
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const min = Math.min(r, g, b);
  let out: [number, number, number] = [r, g, b];
  if (min < 0 && lum > 0) {
    const t = lum / (lum - min);
    out = [lum + t * (r - lum), lum + t * (g - lum), lum + t * (b - lum)];
  } else if (min < 0) out = [Math.max(0, r), Math.max(0, g), Math.max(0, b)];
  const max = Math.max(...out);
  return max > limit ? [(out[0] * limit) / max, (out[1] * limit) / max, (out[2] * limit) / max] : out;
}

export function rgbString([r, g, b]: readonly number[], alpha = 1): string {
  const to = (v: number) => Math.round(255 * gammaEncode(v));
  return alpha < 1 ? `rgba(${to(r)}, ${to(g)}, ${to(b)}, ${alpha})` : `rgb(${to(r)}, ${to(g)}, ${to(b)})`;
}

/** A bright, display-ready colour for light of one wavelength (for drawing rays and spectra). */
export function wavelengthColour(nm: number, alpha = 1): string {
  const rgb = fitGamut(xyzToLinearRgb(cie(nm)));
  const max = Math.max(...rgb, 1e-6);
  // Fade towards the ends of the visible range, where the eye's response falls away.
  const fade = Math.min(1, Math.max(0.25, (nm - 380) / 40), Math.max(0.25, (720 - nm) / 60));
  return rgbString([(rgb[0] / max) * fade, (rgb[1] / max) * fade, (rgb[2] / max) * fade], alpha);
}

/** Planck's law: spectral radiance at λ (nm) and temperature T (K), in arbitrary consistent units. */
export function planck(nm: number, kelvin: number): number {
  const lambda = nm * 1e-9;
  const h = 6.62607015e-34;
  const c = 299792458;
  const k = 1.380649e-23;
  return (2 * h * c * c) / lambda ** 5 / Math.expm1((h * c) / (lambda * k * kelvin));
}

/** Visible wavelengths in nanometres used for integrating spectra: 380 to 780 nm in 5 nm steps. */
export const VISIBLE_NM: readonly number[] = Array.from({ length: 81 }, (_, i) => 380 + 5 * i);

/** XYZ of a spectrum given as a function of wavelength (nm), by summing over VISIBLE_NM. */
export function spectrumToXyz(spectrum: (nm: number) => number): [number, number, number] {
  let X = 0;
  let Y = 0;
  let Z = 0;
  for (const nm of VISIBLE_NM) {
    const p = spectrum(nm);
    const [x, y, z] = cie(nm);
    X += p * x;
    Y += p * y;
    Z += p * z;
  }
  return [X, Y, Z];
}

/** The colour of sunlight modelled as a 5772 K black body, the Sun's effective temperature (IAU 2015). */
export const SUN_KELVIN = 5772;

/**
 * Colour of a reflectance (or transmittance) spectrum lit by sunlight, relative to the colour of
 * the sunlight itself: 1 everywhere gives white.
 */
export function reflectedColour(reflectance: (nm: number) => number, kelvin = SUN_KELVIN): [number, number, number] {
  const white = spectrumToXyz((nm) => planck(nm, kelvin));
  const xyz = spectrumToXyz((nm) => planck(nm, kelvin) * reflectance(nm));
  // Normalise so the sunlight itself has Y = 1, then adapt its white point to D65 by von Kries
  // scaling in XYZ (a simple adaptation: the eye adjusts to the light it is lit by).
  const d65 = [0.95047, 1, 1.08883];
  return xyzToLinearRgb([(xyz[0] / white[0]) * d65[0], (xyz[1] / white[1]) * d65[1], (xyz[2] / white[2]) * d65[2]]);
}
