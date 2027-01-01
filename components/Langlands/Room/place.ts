import { PRIMES } from '@/lib/langlands/reflection';

/** The top of the quay, above the water */
export const QUAY = 1.1;
/** A tower of middle height, and how much higher or lower the very highest and lowest could be */
const MIDDLE = 13;
const SWING = 8.4;
/** Height above the water, or depth below it, for a share between −1 and 1 */
export const tall = (share: number) => MIDDLE + SWING * share;

/** A number between 0 and 1 that is always the same for the same place */
export const lot = (i: number, salt: number) => {
  let x = (Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(salt + 7, 0x85ebca6b)) >>> 0;
  x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) >>> 0;
  x = Math.imul(x ^ (x >>> 12), 0x297a2d39) >>> 0;
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
};

export interface Spot { x: number; z: number; /** The way the shore runs, as an angle from x towards z. The water lies to its right. */ way: number }
const STEP = 0.5;
/** The quay begins this long before the first tower */
export const BEFORE = 140;
const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
/** How many towers' worth of shore there is, near enough: the headlands are laid out along it */
const ROUND = 771;
/** From one headland to the next, along the shore */
const WAVE = (ROUND - 122) / 7;
/** A straight quay, then round a bay with headlands and coves, back to the other side of its mouth, and out to sea */
const heading = (s: number) => {
  const coves = 1.4 * Math.sin(((s - 62) / WAVE) * 2 * Math.PI) * ease((s - 62) / 40) * ease((ROUND - 60 - s) / 60);
  return coves - 0.39 * ease((s - 36) / 50) + (Math.PI + 0.81) * ease((s - 108.4) / 556.7) - 0.42 * ease((s - ROUND + 90) / 70) - 1.5 * ease((s - ROUND - 2) / 30);
};
const LENGTH = 900;
const path = (() => {
  const points: Spot[] = [];
  let [x, z] = [-BEFORE, 0];
  for (let s = -BEFORE; s <= LENGTH; s += STEP) {
    const way = heading(Math.max(0, s));
    points.push({ x, z, way });
    x += Math.cos(way) * STEP;
    z += Math.sin(way) * STEP;
  }
  return points;
})();
/** A place on the waterline, `s` along it from the first tower */
export function shore(s: number): Spot {
  const at = Math.min(path.length - 1.001, Math.max(0, (s + BEFORE) / STEP));
  const [a, b, t] = [path[Math.floor(at)], path[Math.floor(at) + 1], at % 1];
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, way: a.way + (b.way - a.way) * t };
}

export interface Tower extends Spot {
  /** Along the shore */
  s: number;
  /** Half its width */
  half: number;
  style: number;
  /** Room along the quay */
  room: number;
}
const STYLES = 8;
/** Where the towers stand, and how wide and of what style, is drawn by lot. Only their heights mean something. */
export const TOWERS: readonly Tower[] = (() => {
  let s = 0;
  let last = -1;
  return PRIMES.map((_, i) => {
    const near = Math.exp(-i / 60);
    const half = (0.50 + 0.40 * near) * (0.82 + 0.40 * lot(i, 1));
    const room = half * (0.96 + 1.05 * near) + (0.05 + 0.7 * near) * (0.6 + 0.8 * lot(i, 2));
    s += i ? room / 2 : 0;
    const at = shore(s);
    const back = half * 1.35 + 0.5 + [0.1, 1.9, 1.0, 2.7][i % 4] * (0.8 + 0.5 * lot(i, 3)) * (1 - 0.75 * near);
    let style = Math.floor(lot(i, 4) * STYLES);
    if (style === last) style = (style + 1 + Math.floor(lot(i, 5) * (STYLES - 1))) % STYLES;
    last = style;
    const tower = { s, half, style, room, way: at.way, x: at.x + Math.sin(at.way) * back, z: at.z - Math.cos(at.way) * back };
    s += room / 2;
    return tower;
  });
})();
export const END = TOWERS[TOWERS.length - 1].s;

/** The shore with its headlands and coves smoothed away, for the eye to travel along */
export const course = (() => {
  const mean: [number, number][] = [];
  for (let s = 0; s <= END + 2; s += 2) {
    let [x, z] = [0, 0];
    for (let k = 0; k < 28; k++) { const p = shore(s + ((k + 0.5) / 28 - 0.5) * WAVE); x += p.x / 28; z += p.z / 28; }
    mean.push([x, z]);
  }
  return (s: number): Spot => {
    const at = Math.min(mean.length - 2.001, Math.max(0, s / 2));
    const k = Math.floor(at);
    const [a, b, c, d, t] = [mean[Math.max(0, k - 1)], mean[k], mean[k + 1], mean[Math.min(mean.length - 1, k + 2)], at - k];
    const [dx, dz] = [(c[0] - a[0]) * (1 - t) + (d[0] - b[0]) * t, (c[1] - a[1]) * (1 - t) + (d[1] - b[1]) * t];
    return { x: b[0] + (c[0] - b[0]) * t, z: b[1] + (c[1] - b[1]) * t, way: Math.atan2(dz, dx) };
  };
})();
