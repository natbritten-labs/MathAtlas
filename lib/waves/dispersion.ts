/**
 * Dispersion and colour in nature: the refractive index of water and of a common glass as a
 * function of wavelength, the deviation of light through a prism and through a raindrop (and from
 * it the rainbow's angles), and Rayleigh scattering by air, with a single-scattering model of the
 * sky's colour and the Sun's at sunset.
 */
import { WATER_DAIMON_20C, BK7_SCHOTT, type Sellmeier } from './data/refractive-index';

/** Refractive index from Sellmeier coefficients: n² − 1 = Σ Bᵢλ²/(λ² − Cᵢ), λ in micrometres. */
export function sellmeier(coefficients: Sellmeier, nm: number): number {
  const l2 = (nm / 1000) ** 2;
  let s = 1;
  for (let i = 0; i < coefficients.B.length; i++) s += (coefficients.B[i] * l2) / (l2 - coefficients.C[i]);
  return Math.sqrt(s);
}

/** Refractive index of pure water at 20 °C (Daimon and Masumura 2007), λ in nm. */
export function waterIndex(nm: number): number {
  return sellmeier(WATER_DAIMON_20C, nm);
}

/** Refractive index of N-BK7 optical glass (Schott), λ in nm. */
export function glassIndex(nm: number): number {
  return sellmeier(BK7_SCHOTT, nm);
}

// ---------------------------------------------------------------------------
// Prisms
// ---------------------------------------------------------------------------

/**
 * Total deviation of a ray through a prism of apex angle A and index n, entering at angle i from
 * the normal. NaN when the ray is totally internally reflected at the second face.
 */
export function prismDeviation(i: number, A: number, n: number): number {
  const r1 = Math.asin(Math.sin(i) / n);
  const r2 = A - r1;
  const s = n * Math.sin(r2);
  if (Math.abs(s) > 1) return NaN;
  return i + Math.asin(s) - A;
}

/** Minimum deviation of a prism, 2 asin(n sin(A/2)) − A, reached when the ray passes symmetrically. */
export function prismMinimumDeviation(A: number, n: number): number {
  return 2 * Math.asin(Math.min(1, n * Math.sin(A / 2))) - A;
}

// ---------------------------------------------------------------------------
// Raindrops and rainbows
// ---------------------------------------------------------------------------

/**
 * Deviation of a ray that enters a spherical drop at impact parameter b (0 to 1, as a fraction of
 * the radius), reflects k times inside and leaves: D = 2(i − r) + k(π − 2r).
 */
export function dropDeviation(b: number, n: number, k: number): number {
  const i = Math.asin(Math.min(1, Math.max(0, b)));
  const r = Math.asin(Math.sin(i) / n);
  return 2 * (i - r) + k * (Math.PI - 2 * r);
}

/**
 * Descartes' rays: the impact parameter at which the deviation is stationary, cos²i = (n² − 1)/(k(k + 2)),
 * where rays bunch up and the bow is bright.
 */
export function descartesImpact(n: number, k: number): number {
  const c2 = (n * n - 1) / (k * (k + 2));
  return Math.sqrt(Math.max(0, 1 - c2));
}

/**
 * Angle of the bow from the antisolar point (the shadow of your head): 180° minus the minimum
 * deviation for the primary (k = 1), the minimum deviation minus 180° for the secondary (k = 2),
 * whose rays turn by more than half a circle.
 */
export function rainbowAngle(n: number, k: 1 | 2): number {
  const D = dropDeviation(descartesImpact(n, k), n, k);
  return k === 1 ? Math.PI - D : D - Math.PI;
}

/** Same angle found numerically: the least deviation over a fine scan of impact parameters. */
export function rainbowAngleByScan(n: number, k: 1 | 2, samples = 20000): number {
  // Both bows sit at a minimum of the deviation: for the secondary it is above 180°.
  let least = Infinity;
  for (let j = 0; j <= samples; j++) least = Math.min(least, dropDeviation(j / samples, n, k));
  return k === 1 ? Math.PI - least : least - Math.PI;
}

/**
 * The path of a ray through a drop of radius 1 centred at the origin, coming in from the left at
 * height b and reflecting k times: the points where it meets the surface, then a point 2 units
 * out along its exit direction.
 */
export function dropPath(b: number, n: number, k: number): [number, number][] {
  const i = Math.asin(Math.min(0.999999, Math.max(-0.999999, b)));
  const r = Math.asin(Math.sin(i) / n);
  // Entry point: on the left of the circle at height b.
  let ang = Math.PI - i;
  const pts: [number, number][] = [[-3, b]];
  pts.push([Math.cos(ang), Math.sin(ang)]);
  // Each chord inside turns the position angle by π − 2r (going clockwise for b > 0).
  for (let j = 0; j <= k; j++) {
    ang -= Math.PI - 2 * r;
    pts.push([Math.cos(ang), Math.sin(ang)]);
  }
  // Exit direction: the incoming direction (1, 0) turned clockwise by the deviation.
  const D = 2 * (i - r) + k * (Math.PI - 2 * r);
  const last = pts[pts.length - 1];
  pts.push([last[0] + 2 * Math.cos(-D), last[1] + 2 * Math.sin(-D)]);
  return pts;
}

// ---------------------------------------------------------------------------
// Rayleigh scattering and the colour of the sky
// ---------------------------------------------------------------------------

/**
 * Rayleigh optical depth of the whole atmosphere straight up from sea level, λ in nm: the fit
 * τ = 0.008569 λ⁻⁴ (1 + 0.0113 λ⁻² + 0.00013 λ⁻⁴) with λ in micrometres (Hansen and Travis 1974,
 * as given by Teillet 1990). Air alone: no dust, haze or ozone.
 */
export function rayleighDepth(nm: number): number {
  const l = nm / 1000;
  return 0.008569 * l ** -4 * (1 + 0.0113 * l ** -2 + 0.00013 * l ** -4);
}

/**
 * Relative airmass at zenith angle z (radians), the Kasten–Young (1989) formula, which stays finite
 * at the horizon: 1 / (cos z + 0.50572 (96.07995° − z)^−1.6364).
 */
export function airmass(z: number): number {
  const deg = (z * 180) / Math.PI;
  if (deg >= 96) return 40;
  return 1 / (Math.cos(z) + 0.50572 * (96.07995 - deg) ** -1.6364);
}

/** Rayleigh phase function, normalised to average 1 over the sphere: ¾(1 + cos²θ). */
export function rayleighPhase(cosTheta: number): number {
  return 0.75 * (1 + cosTheta * cosTheta);
}

/** Fraction of sunlight at wavelength λ that reaches the ground with the Sun at zenith angle z. */
export function sunTransmission(nm: number, z: number): number {
  return Math.exp(-rayleighDepth(nm) * airmass(z));
}

/**
 * Brightness of the sky at wavelength λ seen at zenith angle zv, with the Sun at zenith angle zs and
 * angle θ between the view direction and the Sun, relative to the sunlight outside the atmosphere.
 * Single scattering in a flat, uniformly mixed atmosphere:
 * L = P(θ)/(4π) · m_v e^{−τm_v} (1 − e^{−τ(m_s − m_v)}) / (m_s − m_v).
 */
export function skyRadiance(nm: number, zs: number, zv: number, cosTheta: number): number {
  const tau = rayleighDepth(nm);
  const ms = airmass(zs);
  const mv = airmass(zv);
  const P = rayleighPhase(cosTheta) / (4 * Math.PI);
  const diff = ms - mv;
  const path = Math.abs(diff) < 1e-6 ? tau * Math.exp(-tau * mv) : (Math.exp(-tau * mv) * (1 - Math.exp(-tau * diff))) / diff;
  return P * mv * path;
}
