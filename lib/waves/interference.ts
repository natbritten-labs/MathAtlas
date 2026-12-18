/**
 * Interference and diffraction: waves from two sources, from N slits, and from apertures of any
 * shape, added as phasors; the closed forms they reduce to (cos², sinc², the grating formula and
 * the Airy pattern 2J₁(x)/x); the Rayleigh criterion; and the reflectance of a thin film.
 */

/** Intensity at (x, y) from two coherent point sources at (±d/2, 0), with 1/√r amplitude (circular waves). */
export function twoSourceIntensity(x: number, y: number, d: number, wavelength: number, phase = 0): number {
  const k = (2 * Math.PI) / wavelength;
  const r1 = Math.hypot(x + d / 2, y);
  const r2 = Math.hypot(x - d / 2, y);
  const a1 = 1 / Math.sqrt(Math.max(r1, 1e-6));
  const a2 = 1 / Math.sqrt(Math.max(r2, 1e-6));
  const re = a1 * Math.cos(k * r1) + a2 * Math.cos(k * r2 + phase);
  const im = a1 * Math.sin(k * r1) + a2 * Math.sin(k * r2 + phase);
  return re * re + im * im;
}

/** Instantaneous height at (x, y) and time t of the same two circular waves (angular frequency 2π). */
export function twoSourceField(x: number, y: number, d: number, wavelength: number, t: number, phase = 0): number {
  const k = (2 * Math.PI) / wavelength;
  const r1 = Math.hypot(x + d / 2, y);
  const r2 = Math.hypot(x - d / 2, y);
  return (
    Math.cos(k * r1 - 2 * Math.PI * t) / Math.sqrt(Math.max(r1, 0.3)) + Math.cos(k * r2 - 2 * Math.PI * t + phase) / Math.sqrt(Math.max(r2, 0.3))
  );
}

/** Far-field fringe spacing on a screen at distance L: λL/d (small angles). */
export function fringeSpacing(wavelength: number, L: number, d: number): number {
  return (wavelength * L) / d;
}

/** sin(x)/x with its limit 1 at 0. */
export function sinc(x: number): number {
  return Math.abs(x) < 1e-8 ? 1 : Math.sin(x) / x;
}

/**
 * Fraunhofer intensity of N slits of width a and spacing d at angle θ, normalised to 1 at θ = 0:
 * sinc²(πa sinθ/λ) · (sin(Nπd sinθ/λ) / (N sin(πd sinθ/λ)))².
 */
export function slitsIntensity(theta: number, wavelength: number, a: number, d: number, N: number): number {
  const s = Math.sin(theta);
  const beta = (Math.PI * a * s) / wavelength;
  const single = sinc(beta) ** 2;
  if (N <= 1) return single;
  const g = (Math.PI * d * s) / wavelength;
  const den = N * Math.sin(g);
  // At a principal maximum sin(Nγ)/(N sin γ) → ±1.
  const array = Math.abs(den) < 1e-9 ? 1 : (Math.sin(N * g) / den) ** 2;
  return single * array;
}

/** Angles of the bright orders of a grating of spacing d: sin θₘ = mλ/d, for every m that exists. */
export function gratingOrders(wavelength: number, d: number): { m: number; theta: number }[] {
  const out: { m: number; theta: number }[] = [];
  const max = Math.floor(d / wavelength);
  for (let m = -max; m <= max; m++) {
    const s = (m * wavelength) / d;
    if (Math.abs(s) <= 1) out.push({ m, theta: Math.asin(s) });
  }
  return out;
}

/**
 * Huygens' principle done numerically: the aperture (a set of open intervals along a line) is
 * replaced by many point sources, and their wavelets are added as phasors at angle θ in the far
 * field. Normalised so a fully open aperture of total width W gives W² · (points per unit)².
 */
export function apertureIntensity(theta: number, wavelength: number, openings: readonly [number, number][], pointsPerWavelength = 16): number {
  const k = (2 * Math.PI) / wavelength;
  const s = Math.sin(theta);
  let re = 0;
  let im = 0;
  let count = 0;
  for (const [a, b] of openings) {
    const n = Math.max(1, Math.ceil(((b - a) / wavelength) * pointsPerWavelength));
    const step = (b - a) / n;
    for (let j = 0; j < n; j++) {
      const x = a + (j + 0.5) * step;
      re += Math.cos(k * x * s) * step;
      im += Math.sin(k * x * s) * step;
      count++;
    }
  }
  return count ? re * re + im * im : 0;
}

/**
 * Near-field (Fresnel) version: the intensity at height y on a screen at distance L, adding
 * wavelets with their exact path lengths. Used to show the far-field pattern emerging.
 */
export function apertureIntensityNear(y: number, L: number, wavelength: number, openings: readonly [number, number][], pointsPerWavelength = 12): number {
  const k = (2 * Math.PI) / wavelength;
  let re = 0;
  let im = 0;
  for (const [a, b] of openings) {
    const n = Math.max(1, Math.ceil(((b - a) / wavelength) * pointsPerWavelength));
    const step = (b - a) / n;
    for (let j = 0; j < n; j++) {
      const x = a + (j + 0.5) * step;
      const r = Math.hypot(L, y - x);
      const amp = step / Math.sqrt(r);
      re += amp * Math.cos(k * r);
      im += amp * Math.sin(k * r);
    }
  }
  return re * re + im * im;
}

/**
 * Bessel function J₁ from Bessel's integral J₁(x) = (1/π) ∫₀^π cos(τ − x sin τ) dτ. The
 * integrand is smooth and periodic, so the trapezoidal rule converges exponentially fast.
 */
export function besselJ1(x: number): number {
  const n = Math.max(64, Math.ceil(Math.abs(x) * 2 + 64));
  let s = 0;
  for (let j = 0; j < n; j++) {
    const tau = ((j + 0.5) * Math.PI) / n;
    s += Math.cos(tau - x * Math.sin(tau));
  }
  return s / n;
}

/** First zero of J₁, so the first dark ring of the Airy pattern is at sin θ = j₁₁ λ / (πD). */
export const J1_FIRST_ZERO = 3.831705970207512;

/** Airy pattern of a circular aperture: (2J₁(x)/x)², x = πD sin θ / λ, normalised to 1 at the centre. */
export function airy(x: number): number {
  if (Math.abs(x) < 1e-6) return 1;
  const v = (2 * besselJ1(x)) / x;
  return v * v;
}

/** Rayleigh's criterion: the smallest resolvable angle, θ = 1.22 λ/D (exactly j₁₁/π · λ/D). */
export function rayleighAngle(wavelength: number, aperture: number): number {
  return Math.asin(Math.min(1, ((J1_FIRST_ZERO / Math.PI) * wavelength) / aperture));
}

/**
 * Two equally bright point sources (stars) seen through a circular aperture, separated by angle
 * `separation`: the brightness along the line joining them, as a function of angle, and the
 * ratio of the dip between them to the peaks (1 when they have merged into one blob).
 */
export function twoStarProfile(angle: number, separation: number, wavelength: number, aperture: number): number {
  const k = (Math.PI * aperture) / wavelength;
  return airy(k * Math.sin(angle - separation / 2)) + airy(k * Math.sin(angle + separation / 2));
}

export function twoStarDip(separation: number, wavelength: number, aperture: number): number {
  const mid = twoStarProfile(0, separation, wavelength, aperture);
  let peak = mid;
  const range = Math.max(separation, (2 * wavelength) / aperture);
  for (let j = 0; j <= 400; j++) peak = Math.max(peak, twoStarProfile((range * j) / 400, separation, wavelength, aperture));
  return mid / peak;
}

/** Complex numbers as pairs, for the thin-film formula. */
type C = [number, number];
const cmul = (a: C, b: C): C => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const cadd = (a: C, b: C): C => [a[0] + b[0], a[1] + b[1]];
const cdiv = (a: C, b: C): C => {
  const d = b[0] * b[0] + b[1] * b[1];
  return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
};

/**
 * Reflectance of a film of index n₁ and thickness t (same units as λ) between media n₀ and n₂,
 * at normal incidence, counting every internal reflection (the exact Airy sum):
 * r = (r₀₁ + r₁₂e^{iδ}) / (1 + r₀₁r₁₂e^{iδ}), δ = 4πn₁t/λ.
 */
export function filmReflectance(thickness: number, wavelength: number, n0: number, n1: number, n2: number): number {
  const r01 = (n0 - n1) / (n0 + n1);
  const r12 = (n1 - n2) / (n1 + n2);
  const delta = (4 * Math.PI * n1 * thickness) / wavelength;
  const e: C = [Math.cos(delta), Math.sin(delta)];
  const num = cadd([r01, 0], cmul([r12, 0], e));
  const den = cadd([1, 0], cmul([r01 * r12, 0], e));
  const r = cdiv(num, den);
  return r[0] * r[0] + r[1] * r[1];
}

/** Two-beam approximation for a soap film in air: R ≈ 2R₀(1 − cos δ), R₀ the single-surface reflectance. */
export function filmReflectanceTwoBeam(thickness: number, wavelength: number, n: number): number {
  const r0 = ((n - 1) / (n + 1)) ** 2;
  const delta = (4 * Math.PI * n * thickness) / wavelength;
  return 2 * r0 * (1 - Math.cos(delta));
}

/** Adding two phasors of amplitudes a and b with phase difference φ: resultant amplitude. */
export function phasorSum(a: number, b: number, phi: number): number {
  return Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(phi));
}
