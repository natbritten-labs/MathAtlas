import { STARS, STAR_COUNT } from './data/bright-stars';
import { decodeInt16 } from './decode';

/** What a camera records from things moving close to the speed of light (c = 1). */
export type Vec3 = [number, number, number];
export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const norm = (a: Vec3) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: Vec3): Vec3 => {
  const n = norm(a) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
};

/**
 * A point moves as p + v·t. When did the light leave it that reaches the origin at time `now`?
 * The earlier root of |p + v t| = now − t.
 */
export function emissionTime(p: Vec3, v: Vec3, now: number): number {
  const a = 1 - dot(v, v);
  const b = now + dot(p, v);
  const c = now * now - dot(p, p);
  return (b - Math.sqrt(Math.max(0, b * b - a * c))) / a;
}

/** Received over emitted frequency. n is the unit direction from the observer to the source; v the source's velocity. */
export const dopplerFactor = (n: Vec3, v: Vec3) => Math.sqrt(Math.max(0, 1 - dot(v, v))) / (1 + dot(n, v));

/** Angle from the direction of travel at which a traveller at β sees something that is at θ for people at rest. */
export function aberrate(theta: number, beta: number): number {
  return 2 * Math.atan(Math.sqrt((1 - beta) / (1 + beta)) * Math.tan(theta / 2));
}
/** The factor by which light from the direction the traveller sees at θ′ is raised in frequency. */
export const travellerDoppler = (thetaSeen: number, beta: number) => Math.sqrt(1 - beta * beta) / (1 - beta * Math.cos(thetaSeen));

/**
 * The view direction in the traveller's camera, turned back into the direction the light came from
 * for people at rest (motion along +z). Unit vector in, unit vector out. The shader does the same.
 */
export function restDirection(d: Vec3, beta: number): Vec3 {
  const g = 1 / Math.sqrt(1 - beta * beta);
  const k = 1 / (g * (1 - beta * d[2]));
  return [d[0] * k, d[1] * k, ((d[2] - beta) / (1 - beta * d[2]))];
}

/** A rotation angle that a small box moving across the line of sight appears to have: sin φ = β. */
export const terrellAngle = (beta: number) => Math.asin(beta);

export interface SkyStar {
  hr: number;
  dir: Vec3;
  mag: number;
  /** Temperature in kelvin from the B−V colour (Ballesteros 2012). */
  kelvin: number;
}
export const colourTemperature = (bv: number) => 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62));

export function brightStars(): SkyStar[] {
  const v = decodeInt16(STARS);
  const out: SkyStar[] = [];
  for (let i = 0; i < STAR_COUNT; i++) {
    const ra = ((v[5 * i + 1] / 100 + 180) * Math.PI) / 180;
    const de = ((v[5 * i + 2] / 100) * Math.PI) / 180;
    out.push({ hr: v[5 * i], dir: [Math.cos(de) * Math.cos(ra), Math.cos(de) * Math.sin(ra), Math.sin(de)], mag: v[5 * i + 3] / 100, kelvin: colourTemperature(v[5 * i + 4] / 100) });
  }
  return out;
}

/** Visible light (around 555 nm) from a black body at T, up to a constant: how bright it looks to the eye. */
export function visibleLight(kelvin: number): number {
  const x = 14387.77 / (0.555 * kelvin);
  return x > 700 ? 0 : 1 / Math.expm1(x);
}
/**
 * A star seen by the traveller: its black-body light arrives as black-body light at D times the
 * temperature, spread over a patch of sky D² times smaller. Returns the change in magnitude.
 */
export function magnitudeShift(kelvin: number, doppler: number): number {
  const before = visibleLight(kelvin);
  const after = visibleLight(kelvin * doppler);
  if (!(after > 0)) return Infinity;
  return -2.5 * Math.log10(after / before / (doppler * doppler));
}

/** Approximate screen colour of a black body, components 0 to 1 (fit by Tanner Helland's method of piecewise logs). */
export function blackBodyRgb(kelvin: number): Vec3 {
  const t = Math.max(1000, Math.min(40000, kelvin)) / 100;
  const c = (v: number) => Math.max(0, Math.min(255, v)) / 255;
  return [
    t <= 66 ? 1 : c(329.7 * (t - 60) ** -0.1332),
    t <= 66 ? c(99.47 * Math.log(t) - 161.12) : c(288.12 * (t - 60) ** -0.0755),
    t >= 66 ? 1 : t <= 19 ? 0 : c(138.52 * Math.log(t - 10) - 305.04),
  ];
}

/** A point fixed to a body flying along +x: where it is seen, when the body's centre is seen at (s, d). */
export function seenOnBody(offset: Vec3, beta: number, s: number, d: number): { seen: Vec3; measured: Vec3; left: number } {
  const p: Vec3 = [s + offset[0] * Math.sqrt(1 - beta * beta), d + offset[1], offset[2]];
  const t = emissionTime(p, [beta, 0, 0], Math.hypot(s, d));
  return { measured: p, seen: [p[0] + beta * t, p[1], p[2]], left: t };
}
/** The turn that makes a small resting body look like the moving one seen at (s, d); sin φ = β when s = 0. */
export function apparentTurn(beta: number, s: number, d: number): number {
  const r = Math.hypot(s, d);
  const [ux, uy] = [-s / r, -d / r];
  const k = 1 - beta * ux;
  return Math.atan2(ux, -uy) - Math.atan2((ux - beta) / k, -(uy * Math.sqrt(1 - beta * beta)) / k);
}
