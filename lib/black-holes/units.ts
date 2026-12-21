/**
 * Physical constants and unit conversions for the Black Holes module.
 *
 * SI values are the CODATA 2018 recommended values (NIST, https://physics.nist.gov/cuu/Constants/):
 * c, h and k_B are exact by definition since the 2019 SI redefinition; G carries a relative
 * uncertainty of 2.2 × 10⁻⁵. The solar mass parameter GM☉ is the IAU 2015 nominal value
 * (Resolution B3), which is known far more precisely than G or M☉ separately.
 *
 * The rest of the library works in geometric units, G = c = 1, with lengths and times measured
 * in units of the black hole's mass M. Convert with the helpers below: for a black hole of mass
 * M, one unit of length is GM/c² (1.48 km for the Sun) and one unit of time is GM/c³ (4.93 µs).
 */

/** Speed of light, m/s (exact). */
export const C = 299_792_458;
/** Newton's constant, m³ kg⁻¹ s⁻² (CODATA 2018). */
export const G = 6.6743e-11;
/** Reduced Planck constant, J s (exact). */
export const HBAR = 1.054571817e-34;
/** Boltzmann constant, J/K (exact). */
export const K_B = 1.380649e-23;
/** Stefan–Boltzmann constant, W m⁻² K⁻⁴ (exact, derived). */
export const SIGMA_SB = 5.670374419e-8;
/** Nominal solar mass parameter GM☉, m³/s² (IAU 2015 Resolution B3). */
export const GM_SUN = 1.3271244e20;
/** Solar mass, kg, as GM☉ / G. */
export const M_SUN = GM_SUN / G;
/** Earth's mass, kg (from GM⊕ = 3.986004 × 10¹⁴ m³/s², IAU 2015 nominal). */
export const M_EARTH = 3.986004e14 / G;
/** Astronomical unit, m (exact, IAU 2012). */
export const AU = 149_597_870_700;
/** Parsec, m (exact in terms of the au). */
export const PARSEC = (648_000 / Math.PI) * AU;
/** Julian year, s. */
export const YEAR = 365.25 * 86_400;
/** Age of the universe, years (Planck 2018, 13.787 ± 0.020 Gyr). */
export const AGE_OF_UNIVERSE_YEARS = 13.787e9;

/** Schwarzschild radius 2GM/c² in metres, for a mass in kilograms. */
export function schwarzschildRadius(massKg: number): number {
  return (2 * G * massKg) / (C * C);
}

/** GM/c² in metres: the length unit of geometric units for this mass. */
export function lengthUnit(massKg: number): number {
  return (G * massKg) / (C * C);
}

/** GM/c³ in seconds: the time unit of geometric units for this mass. */
export function timeUnit(massKg: number): number {
  return (G * massKg) / (C * C * C);
}

/**
 * Mean density inside the horizon, mass / ((4/3)π r_s³), in kg/m³. It falls as 1/M²: a big enough
 * black hole is less dense than water.
 */
export function horizonDensity(massKg: number): number {
  const r = schwarzschildRadius(massKg);
  return massKg / ((4 / 3) * Math.PI * r ** 3);
}

/** The mass whose mean horizon density equals `density` (kg/m³), inverting horizonDensity. */
export function massForHorizonDensity(density: number): number {
  // ρ = 3 c⁶ / (32 π G³ M²)
  return Math.sqrt((3 * C ** 6) / (32 * Math.PI * G ** 3 * density));
}

/** Newtonian escape velocity √(2GM/r), m/s. */
export function escapeVelocity(massKg: number, radiusM: number): number {
  return Math.sqrt((2 * G * massKg) / radiusM);
}

/** A length in metres, in words-friendly units. */
export function formatLength(m: number): string {
  if (!Number.isFinite(m) || m < 0) return '—';
  if (m === 0) return '0 m';
  if (m < 1e-12) return `${sci(m)} m`;
  if (m < 1e-6) return `${trim(m * 1e9)} nm`;
  if (m < 1e-3) return `${trim(m * 1e6)} µm`;
  if (m < 1) return `${trim(m * 1e3)} mm`;
  if (m < 1e3) return `${trim(m)} m`;
  if (m < 1e9) return `${trim(m / 1e3)} km`;
  if (m < 0.1 * PARSEC) return `${trim(m / AU)} au`;
  return `${trim(m / PARSEC)} pc`;
}

/** A duration in seconds, in the largest sensible unit. */
export function formatDuration(s: number): string {
  if (!Number.isFinite(s) || s < 0) return '—';
  if (s < 1e-6) return `${trim(s * 1e9)} ns`;
  if (s < 1e-3) return `${trim(s * 1e6)} µs`;
  if (s < 1) return `${trim(s * 1e3)} ms`;
  if (s < 120) return `${trim(s)} s`;
  if (s < 7200) return `${trim(s / 60)} min`;
  if (s < 2 * 86_400) return `${trim(s / 3600)} h`;
  if (s < YEAR) return `${trim(s / 86_400)} days`;
  return `${years(s / YEAR)}`;
}

function years(y: number): string {
  if (y < 1e6) return `${trim(y)} years`;
  if (y < 1e9) return `${trim(y / 1e6)} million years`;
  if (y < 1e12) return `${trim(y / 1e9)} billion years`;
  return `${sci(y)} years`;
}

/** Three significant figures, with thousands separators for big plain numbers. */
export function trim(v: number): string {
  if (!Number.isFinite(v)) return '—';
  const a = Math.abs(v);
  if (a !== 0 && (a < 1e-3 || a >= 1e7)) return sci(v);
  const digits = a >= 100 ? 0 : a >= 10 ? 1 : 2;
  const fixed = v.toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: 0 });
  return fixed.replace('-', '−');
}

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** v as "1.23 × 10⁴⁵". */
export function sci(v: number, digits = 3): string {
  if (!Number.isFinite(v)) return '—';
  if (v === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(v)));
  let m = v / 10 ** e;
  let ee = e;
  if (Math.abs(Number(m.toPrecision(digits))) >= 10) {
    m /= 10;
    ee += 1;
  }
  const exp = `${ee < 0 ? '⁻' : ''}${String(Math.abs(ee))
    .split('')
    .map((d) => SUP[+d])
    .join('')}`;
  const mant = Number(m.toPrecision(digits)).toString().replace('-', '−');
  return ee === 0 ? mant : `${mant} × 10${exp}`;
}
