/**
 * The brightness and colour of a rainbow, for drops of any size. Geometry alone (Descartes) gives the
 * bow's place but makes it infinitely bright there. Airy's wave theory puts that right: two rays leave
 * the drop at each angle inside the bow, and their waves interfere, which gives the bow its width and,
 * for small drops, the extra arcs inside it.
 *
 * The form used here is the uniform Airy approximation (Berry 1966): the strengths of the two rays and
 * the difference between their paths are worked out exactly, from Snell's and Fresnel's laws, and the
 * Airy function joins them smoothly through the bow into the dark beyond.
 */
import { cie, planck, SUN_KELVIN, spectrumToXyz, xyzToLinearRgb } from './colour';
import { descartesImpact, rainbowAngle, sunTransmission, waterIndex } from './dispersion';
import { brewsterAngle, fresnel } from './rays';

/** Angles from the point opposite the Sun, at which the light is worked out: 0 to 90 degrees */
export const BOW_ANGLES = 1536;
const STEP = Math.PI / 2 / BOW_ANGLES;
/** Wavelengths in nanometres that stand for the visible spectrum */
export const BOW_NM: readonly number[] = Array.from({ length: 31 }, (_, i) => 395 + 10 * i);
/** The Sun's radius as seen from Earth */
const SUN_RADIUS = (0.2665 * Math.PI) / 180;
/** Real drops are never all the same size. These differ by about this share, which blurs the finest fringes. */
const SPREAD = 0.1;

/** The Airy function and its slope: power series near 0, asymptotic series far away */
export function airyAi(x: number): [number, number] {
  if (Math.abs(x) < 5) {
    // Ai = a f − b g, with f and g the two solutions of y″ = xy that start as 1 and as x
    let [f, g, df, dg] = [1, x, 0, 1];
    let [tf, tg] = [1, x];
    for (let k = 1; k < 40; k++) {
      tf *= (x * x) / ((3 * k - 1) * (3 * k));
      df += tf * 3 * k;
      tf *= x;
      f += tf;
      tg *= (x * x) / ((3 * k) * (3 * k + 1));
      dg += tg * (3 * k + 1);
      tg *= x;
      g += tg;
    }
    const [a, b] = [0.3550280538878172, 0.2588194037928068];
    return [a * f - b * g, a * df - b * dg];
  }
  const m = Math.abs(x);
  const s = (2 / 3) * m ** 1.5;
  const [u1, u2, v1, v2] = [5 / 72 / s, 385 / 10368 / (s * s), -7 / 72 / s, -455 / 10368 / (s * s)];
  if (x > 0) {
    const e = Math.exp(-s) / (2 * Math.sqrt(Math.PI));
    return [(e / m ** 0.25) * (1 - u1 + u2), -e * m ** 0.25 * (1 - v1 + v2)];
  }
  const [c, d] = [Math.cos(s - Math.PI / 4), Math.sin(s - Math.PI / 4)];
  const q = 1 / Math.sqrt(Math.PI);
  return [(q / m ** 0.25) * (c * (1 - u2) + d * u1), q * m ** 0.25 * (d * (1 - v2) - c * v1)];
}

/** What a bow is like at one angle and wavelength, whatever the size of the drop */
interface Ray { zeta: number; sum: number; difference: number; mean: number }

/** How strongly light is sent out by a drop at incidence i after k reflections, as a wave with a sign, for each polarisation */
function amplitudes(i: number, n: number, k: number, theta: number): [number, number] {
  const r = Math.asin(Math.sin(i) / n);
  const inside = fresnel(r, n, 1);
  // The slope of the angle of exit, which says how thinly the light is spread
  const slope = 2 - (2 * (k + 1) * Math.cos(i)) / (n * Math.cos(r));
  const spread = Math.sqrt((Math.sin(i) * Math.cos(i)) / (Math.max(Math.sin(theta), 1e-9) * Math.max(Math.abs(slope), 1e-9)));
  const sign = r < brewsterAngle(n, 1) ? 1 : -1;
  return [spread * (1 - inside.s) * Math.sqrt(inside.s) ** k, spread * (1 - inside.p) * (sign * Math.sqrt(inside.p)) ** k];
}

function phase(i: number, n: number, k: number) {
  return 2 * Math.cos(i) - 2 * (k + 1) * n * Math.cos(Math.asin(Math.sin(i) / n));
}

/** Both rays at every angle, for light of index n reflected k times */
function bowRays(n: number, k: 1 | 2): Ray[] {
  const bow = rainbowAngle(n, k);
  const iBow = Math.asin(descartesImpact(n, k));
  const rBow = Math.asin(Math.sin(iBow) / n);
  const turn = (i: number) => 2 * i - 2 * (k + 1) * Math.asin(Math.sin(i) / n) + k * Math.PI;
  const least = turn(iBow);
  // How sharply the deviation curves at its minimum, against the place where the ray enters
  const dr = Math.cos(iBow) / (n * Math.cos(rBow));
  const curve = (2 * (k + 1) * dr * (Math.tan(iBow) - Math.tan(rBow) * dr)) / Math.cos(iBow) ** 2;
  const at = (excess: number, theta: number): Ray => {
    // One ray on each side of the bow's own, found by halving. The outer one runs out at the drop's edge.
    const solve = (from: number, to: number) => {
      if (turn(to) - least < excess) return null;
      for (let j = 0; j < 26; j++) {
        const mid = (from + to) / 2;
        if (turn(mid) - least < excess) from = mid; else to = mid;
      }
      return (from + to) / 2;
    };
    const [inner, outer] = [solve(iBow, 0), solve(iBow, Math.PI / 2)];
    const a = inner === null ? [0, 0] : amplitudes(inner, n, k, theta);
    const b = outer === null ? [0, 0] : amplitudes(outer, n, k, theta);
    const mean = (a[0] ** 2 + b[0] ** 2 + a[1] ** 2 + b[1] ** 2) / 2;
    if (inner === null || outer === null) return { zeta: Infinity, sum: 0, difference: 0, mean };
    const zeta = (0.75 * Math.abs(phase(inner, n, k) - phase(outer, n, k))) ** (2 / 3);
    return {
      zeta, mean,
      sum: (((a[0] + b[0]) ** 2 + (a[1] + b[1]) ** 2) / 2) * Math.sqrt(zeta),
      difference: ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) / 2 / Math.sqrt(zeta),
    };
  };
  const edge = at(2e-4, bow);
  return Array.from({ length: BOW_ANGLES }, (_, j) => {
    const theta = (j + 0.5) * STEP;
    const excess = k === 1 ? bow - theta : theta - bow;
    if (excess > 2e-4) return at(excess, theta);
    return { ...edge, mean: 0, zeta: excess * (2 / curve) ** (1 / 3) };
  });
}

/** Light reflected from the outside of the drop, which makes the faint white sheen everywhere */
function sheen(n: number, theta: number) {
  const { s, p } = fresnel(theta / 2, 1, n);
  return (s + p) / 8;
}

/**
 * Light of one wavelength sent back by a drop, as a share of what falls on a square as wide as the drop's
 * radius, per steradian. `spread` is how much the drops differ in size.
 */
function strength({ zeta, sum, difference, mean }: Ray, x: number, spread: number) {
  if (zeta === Infinity) return mean;
  const z = zeta * x ** (2 / 3);
  if (z < -12) return 0;
  const [ai, slope] = airyAi(-z);
  const full = Math.PI * (sum * x ** (1 / 3) * ai * ai + difference * x ** (-1 / 3) * slope * slope);
  if (z <= 0) return full;
  const blur = Math.exp(-0.5 * ((4 / 3) * z ** 1.5 * spread) ** 2);
  return mean + (full - mean) * blur;
}

/** The bows of drops of one radius (in micrometres) in light of one wavelength, before the Sun's width blurs them */
export function bowProfile(nm: number, radius: number, spread = SPREAD): Float64Array {
  return profile(raysFor(nm), nm, radius, spread);
}
const raysFor = (nm: number) => { const n = waterIndex(nm); return { n, first: bowRays(n, 1), second: bowRays(n, 2) }; };
type Rays = ReturnType<typeof raysFor>;

function profile({ n, first, second }: Rays, nm: number, radius: number, spread: number) {
  const x = (2000 * Math.PI * radius) / nm;
  return Float64Array.from({ length: BOW_ANGLES }, (_, j) =>
    strength(first[j], x, spread) + strength(second[j], x, spread) + sheen(n, (j + 0.5) * STEP));
}

/** Spread light over the disc of the Sun */
function blurBySun(light: Float64Array) {
  const reach = Math.ceil(SUN_RADIUS / STEP);
  const weights = Array.from({ length: 2 * reach + 1 }, (_, j) => Math.sqrt(Math.max(0, 1 - (((j - reach) * STEP) / SUN_RADIUS) ** 2)));
  const total = weights.reduce((a, b) => a + b);
  return light.map((_, j) => weights.reduce((s, w, m) => s + w * light[Math.min(BOW_ANGLES - 1, Math.abs(j + m - reach))], 0) / total);
}

/** Works out bows a piece at a time, so that nothing waits for them */
export class Rainbow {
  private rays: Rays[] = [];
  private sizes = new Map<number, Float64Array[]>();

  /** Do one small piece of the work. False once there is nothing left to do. */
  prepare(radius: number): boolean {
    if (this.rays.length < BOW_NM.length) this.rays.push(raysFor(BOW_NM[this.rays.length]));
    else if (!this.sizes.has(radius)) this.sizes.set(radius, this.rays.map((r, i) => blurBySun(profile(r, BOW_NM[i], radius, SPREAD))));
    else return false;
    return true;
  }

  /** Linear red, green and blue at each angle, in light of the given colours, 4 numbers to an angle */
  paint(from: number, to: number, mix: number, light: readonly (readonly number[])[], out: Float32Array) {
    while (this.prepare(from) || this.prepare(to));
    const [a, b] = [this.sizes.get(from)!, this.sizes.get(to)!];
    for (let j = 0; j < BOW_ANGLES; j++) {
      let [r, g, bl] = [0, 0, 0];
      for (let i = 0; i < light.length; i++) {
        const s = a[i][j] * (1 - mix) + b[i][j] * mix;
        r += s * light[i][0]; g += s * light[i][1]; bl += s * light[i][2];
      }
      out[4 * j] = r; out[4 * j + 1] = g; out[4 * j + 2] = bl; out[4 * j + 3] = 1;
    }
  }
}

/**
 * Red, green and blue of each of these wavelengths in sunlight that has come through the air with the
 * Sun this high (radians). Together they make the colour of that sunlight; the Sun above the air is white.
 */
export function sunlight(height: number, nms: readonly number[] = BOW_NM): [number, number, number][] {
  const white = spectrumToXyz((nm) => planck(nm, SUN_KELVIN));
  // spectrumToXyz adds up steps of 5 nm
  const step = nms.length > 1 ? (nms[1] - nms[0]) / 5 : 1;
  const d65 = [0.95047, 1, 1.08883];
  return nms.map((nm) => {
    const p = planck(nm, SUN_KELVIN) * sunTransmission(nm, Math.PI / 2 - height) * step;
    return xyzToLinearRgb(cie(nm).map((c, i) => (c * p * d65[i]) / white[i]));
  });
}
