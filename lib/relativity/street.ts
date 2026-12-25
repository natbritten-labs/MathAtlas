import type { Vec3 } from './seeing';

/**
 * A street to fly along, traced the same way here and in the fragment shader of FlyThroughDemo.
 * x across, y up, z ahead; the camera moves along +z at speed beta.
 */
export interface Effects {
  /** Lengths along the motion divided by γ. */
  contraction: boolean;
  /** Light takes time to arrive. */
  delay: boolean;
  /** Colours shifted by the Doppler factor. */
  colour: boolean;
  /** Brightness raised and lowered by it. */
  beaming: boolean;
}
const CELL = 4;
/** The street repeats after this distance, so the camera's z can be wrapped. */
export const STREET = 32 * CELL;

/**
 * The direction in the street's own coordinates in which the camera's ray `d` runs. In the camera's
 * world a point of the street at z(own) sits at z/γ − βt; light from distance r left at t = −r, so a point
 * seen along the unit vector d at distance r has z/γ = r(d_z − β). Each effect can be left out.
 */
export function streetRay(d: Vec3, beta: number, { contraction, delay }: Pick<Effects, 'contraction' | 'delay'>): Vec3 {
  const g = contraction ? 1 / Math.sqrt(1 - beta * beta) : 1;
  const z = g * (d[2] - (delay ? beta : 0));
  const n = Math.hypot(d[0], d[1], z) || 1;
  return [d[0] / n, d[1] / n, z / n];
}
/** Where a point of the street (x, z) from the camera is now, for the camera, and where it is seen. */
export function placeInView(x: number, z: number, beta: number, { contraction, delay }: Pick<Effects, 'contraction' | 'delay'>): { x: number; z: number } {
  const g = contraction ? 1 / Math.sqrt(1 - beta * beta) : 1;
  const Z = z / g;
  if (!delay) return { x, z: Z };
  // r² = x² + (Z + βr)²
  const r = (beta * Z + Math.sqrt(beta * beta * Z * Z + (1 - beta * beta) * (x * x + Z * Z))) / (1 - beta * beta);
  return { x, z: Z + beta * r };
}

const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
const PALETTE: Vec3[] = [
  [0.86, 0.42, 0.3],
  [0.93, 0.76, 0.42],
  [0.42, 0.62, 0.78],
  [0.55, 0.72, 0.5],
  [0.8, 0.8, 0.76],
];
const slab = (o: Vec3, d: Vec3, lo: Vec3, hi: Vec3): [number, number] | null => {
  let near = 1e-3;
  let far = Infinity;
  let axis = 0;
  for (let i = 0; i < 3; i++) {
    const inv = 1 / (Math.abs(d[i]) < 1e-9 ? 1e-9 : d[i]);
    let a = (lo[i] - o[i]) * inv;
    let b = (hi[i] - o[i]) * inv;
    if (a > b) [a, b] = [b, a];
    if (a > near) {
      near = a;
      axis = i;
    }
    if (b < far) far = b;
  }
  return near < far && near > 1.01e-3 ? [near, axis] : null;
};

/** Striped balls hang at eye height, one in every stretch, opposite the box. */
export const BALL = { radius: 0.5, across: 1.5, up: 1.35, along: 2 };
const ball = (o: Vec3, d: Vec3, c: Vec3): { t: number; n: Vec3 } | null => {
  const q: Vec3 = [o[0] - c[0], o[1] - c[1], o[2] - c[2]];
  const b = q[0] * d[0] + q[1] * d[1] + q[2] * d[2];
  const inside = b * b - (q[0] * q[0] + q[1] * q[1] + q[2] * q[2] - BALL.radius ** 2);
  const t = -b - Math.sqrt(Math.max(0, inside));
  return inside > 0 && t > 1e-3 ? { t, n: [0, 1, 2].map((i) => (q[i] + t * d[i]) / BALL.radius) as Vec3 } : null;
};

/** Colour of the street along a ray from `o`, before any change of colour or brightness. */
export function traceStreet(o: Vec3, d: Vec3, cells = 26): Vec3 {
  let best = 1e9;
  let colour: Vec3 = [0.05 + 0.1 * Math.max(0, d[1]), 0.07 + 0.13 * Math.max(0, d[1]), 0.16 + 0.24 * Math.max(0, 1 - Math.abs(d[1]))];
  const sky = colour;
  if (d[1] < -1e-6) {
    const t = -o[1] / d[1];
    const x = o[0] + t * d[0];
    const z = o[2] + t * d[2];
    if (Math.abs(x) < 3.2) {
      best = t;
      const stone = (Math.floor(x + 50) + Math.floor(z + 1e5)) % 2 === 0 ? 0.34 : 0.26;
      colour = Math.abs(x) < 0.06 && ((z % 2) + 2) % 2 < 1 ? [0.95, 0.9, 0.7] : [stone, stone, stone * 1.12];
    }
  }
  if (Math.abs(d[0]) > 1e-6) {
    const side = d[0] > 0 ? 1 : -1;
    const t = (3.2 * side - o[0]) / d[0];
    const y = o[1] + t * d[1];
    const z = o[2] + t * d[2];
    const cell = Math.floor(z / CELL);
    const id = (((cell % 32) + 32) % 32) * 2 + (side > 0 ? 1 : 0);
    const tall = 3 + 2.6 * hash(id);
    if (t < best && y > 0 && y < tall) {
      best = t;
      const base = PALETTE[Math.floor(hash(id + 0.37) * 5) % 5];
      const u = z - cell * CELL;
      const wx = ((u % 1) + 1) % 1;
      const wy = (((y - 0.35) % 1.15) + 1.15) % 1.15;
      const open = wx > 0.26 && wx < 0.74 && wy > 0.3 && wy < 0.95 && u > 0.05 && u < 3.95;
      const k = open ? 0 : u < 0.07 ? 0.45 : 0.85;
      colour = open ? (hash(id * 7 + Math.floor(u) + 13 * Math.floor((y - 0.35) / 1.15)) > 0.45 ? [1, 0.86, 0.5] : [0.13, 0.17, 0.24]) : [base[0] * k, base[1] * k, base[2] * k];
    }
  }
  const step = d[2] >= 0 ? 1 : -1;
  const start = Math.round(o[2] / CELL);
  for (let i = -1; i < cells; i++) {
    const c = start + i * step;
    const z = c * CELL;
    // Everything of this stretch lies between z − 0.2 and z + 2.6.
    const nearest = ((step > 0 ? z - 0.2 : z + 2.6) - o[2]) * step;
    if (nearest > 0 && nearest / Math.max(1e-6, Math.abs(d[2])) > best) break;
    // A gate across the street, a box on one side and a ball on the other.
    const parts: [Vec3, Vec3, Vec3][] = [
      [[-2.6, 0, z - 0.12], [-2.3, 3, z + 0.12], [0.92, 0.35, 0.3]],
      [[2.3, 0, z - 0.12], [2.6, 3, z + 0.12], [0.3, 0.62, 0.95]],
      [[-2.6, 3, z - 0.12], [2.6, 3.3, z + 0.12], [0.94, 0.94, 0.9]],
    ];
    const s = ((c % 2) + 2) % 2 ? 1 : -1;
    parts.push([[s * 1.45 - 0.4, 0, z + 1.6], [s * 1.45 + 0.4, 0.8, z + 2.4], [0.96, 0.72, 0.22]]);
    for (const [lo, hi, paint] of parts) {
      const hit = slab(o, d, lo, hi);
      if (!hit || hit[0] >= best) continue;
      best = hit[0];
      const shade = [0.72, 1, 0.9][hit[1]] - (hit[1] === 2 && d[2] < 0 ? 0.35 : 0);
      colour = [paint[0] * shade, paint[1] * shade, paint[2] * shade];
    }
    const hit = ball(o, d, [-s * BALL.across, BALL.up, z + BALL.along]);
    if (hit && hit.t < best) {
      best = hit.t;
      const paint: Vec3 = Math.floor((Math.atan2(hit.n[2], hit.n[0]) * 5) / Math.PI + 10) % 2 ? [0.95, 0.93, 0.88] : [0.9, 0.3, 0.34];
      const shade = 0.78 + 0.22 * hit.n[1];
      colour = [paint[0] * shade, paint[1] * shade, paint[2] * shade];
    }
  }
  const fog = best > 1e8 ? 1 : 1 - Math.exp(-best / 70);
  return [0, 1, 2].map((i) => colour[i] * (1 - fog) + sky[i] * fog) as Vec3;
}

/** hc/kT in nanometres for the Sun's 5,800 K. */
const SUN_K = 14387770 / 5800;
/** Sunlight at one wavelength over sunlight at another (black body at 5,800 K), kept within the screen's range. */
function sunlight(nm: number, over: number): number {
  const k = SUN_K;
  return Math.min(2.4, (over / nm) ** 5 * (Math.expm1(Math.min(80, k / over)) / Math.expm1(Math.min(80, k / nm))));
}
/** A smooth spectrum with the given screen colour, read at a wavelength in nm; outside the visible it is grey paint in sunlight. */
function spectrumAt([r, g, b]: Vec3, nm: number, tint = 1): number {
  const bump = (at: number, w: number) => Math.exp(-(((nm - at) / w) ** 2));
  const inside = r * bump(620, 48) + g * bump(540, 42) + b * bump(460, 42);
  const m = (r + g + b) / 3;
  return inside + 0.85 * m * tint * (1 / (1 + Math.exp((410 - nm) / -12)) + 1 / (1 + Math.exp((690 - nm) / 14)));
}
/** What the camera records of a surface of that colour when all its light is shifted by D. */
export function shifted(c: Vec3, D: number): Vec3 {
  return [620, 540, 460].map((nm) => spectrumAt(c, nm * D, sunlight(nm * D, 560 * D))) as Vec3;
}
/**
 * How much brighter sunlit grey paint gets in the middle of the visible range. All light together rises as D⁴,
 * and light per unit wavelength as D⁵ at the shifted wavelength; but sunlight is weaker there, on either side of
 * its peak. Black-body light arrives as black-body light at D times the temperature, so the two combine to this.
 */
export const brightening = (D: number) => Math.expm1(SUN_K / 560) / Math.expm1(Math.min(300, SUN_K / 560 / D));
/** The brightness squeezed by an exposure that keeps both ends on the screen. */
export const exposure = (v: number, D: number) => {
  const e = v * brightening(D);
  return (1.6 * e) / (0.6 + e);
};
