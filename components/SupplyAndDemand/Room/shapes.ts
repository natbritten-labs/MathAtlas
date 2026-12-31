import * as THREE from 'three';

/** What things are made of, as the shader knows them */
const STUFF = {
  hull: 0, floor: 1, rim: 2, deck: 3, bench: 4, mat: 5, straw: 6, cloth: 7, skin: 8, paddle: 9,
  wicker: 10, mango: 11, leaf: 12, blossom: 13, parasol: 14, petal: 15, flame: 16, pad: 17, lotus: 18, heart: 19, trousers: 20, fruit: 21, posy: 22, folded: 23,
} as const;
type Stuff = keyof typeof STUFF;

type P3 = [number, number, number];
const TAU = Math.PI * 2;

/** Collects surfaces, each given as a function of two numbers from 0 to 1, into one geometry */
class Mould {
  private at: number[] = [];
  private normal: number[] = [];
  private stuff: number[] = [];
  private own: number[] = [];
  private index: number[] = [];

  /** `own` is two numbers that the shader uses for the pattern, and how much of the sky the place sees */
  sheet(kind: Stuff, nu: number, nv: number, f: (u: number, v: number) => P3, own: (u: number, v: number) => P3) {
    const first = this.at.length / 3;
    const e = 1e-3;
    const across = (u: number, v: number): P3 => {
      const [a, b] = [f(Math.min(1, u + e), v), f(Math.max(0, u - e), v)];
      const [c, d] = [f(u, Math.min(1, v + e)), f(u, Math.max(0, v - e))];
      const [ux, uy, uz, vx, vy, vz] = [a[0] - b[0], a[1] - b[1], a[2] - b[2], c[0] - d[0], c[1] - d[1], c[2] - d[2]];
      return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    };
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const [u, v] = [i / nu, j / nv];
      const p = f(u, v);
      let n = across(u, v);
      // At a tip all the ways round meet in one point, so look at the surface just beside it
      if (Math.hypot(...n) < 1e-11) n = across(u, v + (v < 0.5 ? 0.02 : -0.02));
      const long = Math.hypot(...n) || 1;
      n = [n[0] / long, n[1] / long, n[2] / long];
      this.at.push(...p);
      this.normal.push(...n);
      this.stuff.push(STUFF[kind]);
      this.own.push(...own(u, v));
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = first + j * (nu + 1) + i;
      this.index.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1);
    }
  }

  /** A ball squashed to three half lengths, turned about the upright */
  ball(kind: Stuff, [x, y, z]: P3, [rx, ry, rz]: P3, turn: number, id: number, open: (y: number) => number, nu = 10, nv = 7) {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    this.sheet(kind, nu, nv, (u, v) => {
      const [a, b] = [u * TAU, Math.PI * v];
      const [px, pz] = [rx * Math.sin(b) * Math.cos(a), rz * Math.sin(b) * Math.sin(a)];
      return [x + c * px - s * pz, y - ry * Math.cos(b), z + s * px + c * pz];
    }, (_, v) => [v, id, open(-Math.cos(Math.PI * v))]);
  }

  rod(kind: Stuff, from: P3, to: P3, r0: number, r1: number, id = 0, open = 0.9, sides = 7) {
    const d = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const a = new THREE.Vector3(0, 1, 0).cross(d);
    if (a.lengthSq() < 1e-10) a.set(1, 0, 0);
    a.normalize();
    const b = d.clone().cross(a).normalize();
    this.sheet(kind, sides, 1, (u, v) => {
      const r = r0 + (r1 - r0) * v;
      const [ca, sa] = [r * Math.cos(u * TAU), r * Math.sin(u * TAU)];
      return [from[0] + d.x * v + a.x * ca + b.x * sa, from[1] + d.y * v + a.y * ca + b.y * sa, from[2] + d.z * v + a.z * ca + b.z * sa];
    }, (u, v) => [v, id, open]);
  }

  done(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.at, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.normal, 3));
    g.setAttribute('aStuff', new THREE.Float32BufferAttribute(this.stuff, 1));
    g.setAttribute('aOwn', new THREE.Float32BufferAttribute(this.own, 3));
    g.setIndex(this.index);
    return g;
  }
}

// ---- the boat: one unit is the width of a step on the chart, and a boat is a little shorter

const HALF = 0.475;
/** Half the width at u, −1 at the stern to 1 at the bow */
const beam = (u: number) => 0.185 * Math.max(0, 1 - Math.abs(u) ** (u > 0 ? 2.1 : 2.7)) ** 0.82;
/** The height of the side, which sweeps up to both ends */
const sheer = (u: number) => 0.078 + 0.088 * Math.abs(u) ** (u > 0 ? 3.2 : 4);
const keel = (u: number) => -0.03 + 0.12 * Math.abs(u) ** 5;
const FLOOR = 0.018;
/** Where the basket stands, and where the person sits, along the boat */
const PERSON = -0.300;
export const BASKET_AT = -0.008;
/** Where the rest of the load lies, forward of the basket */
export const LOAD_AT = 0.232;
/** Half the distance between two boats that lie side by side, for a boat of size 1 */
export const ABREAST = 0.200;

export function boatShape(small: boolean): THREE.BufferGeometry {
  const m = new Mould();
  const long = small ? 26 : 40;
  const wall = 0.011;
  for (const side of [-1, 1]) {
    m.sheet('hull', long, 7, (a, v) => {
      const u = a * 2 - 1;
      return [u * HALF, keel(u) + (sheer(u) - keel(u)) * v, side * beam(u) * v ** 0.42];
    }, (a, v) => [a * 2 - 1, v, 0.55 + 0.35 * v]);
    // Inside, from the top edge down to the boards
    m.sheet('floor', long, 6, (a, v) => {
      const u = (a * 2 - 1) * 0.965;
      const low = Math.max(FLOOR, keel(u) + 0.02);
      const inner = Math.max(0, beam(u) - wall);
      return [u * HALF, low + (sheer(u) - 0.004 - low) * v, side * inner * (0.70 + 0.30 * v ** 0.6)];
    }, (a, v) => [a * 2 - 1, 1 + v, 0.34 + 0.6 * v * v]);
    m.sheet('floor', long, 2, (a, v) => {
      const u = (a * 2 - 1) * 0.965;
      return [u * HALF, Math.max(FLOOR, keel(u) + 0.02), side * Math.max(0, beam(u) - wall) * 0.70 * v];
    }, (a, v) => [a * 2 - 1, v * side, 0.60 - 0.26 * v]);
    // The rail along the top edge, rounded
    m.sheet('rim', long, 6, (a, v) => {
      const u = a * 2 - 1;
      const w = v * Math.PI;
      const thick = 0.0125 * (1 - 0.35 * Math.abs(u) ** 6);
      return [u * HALF * (1 + 0.012 * Math.sin(w)), sheer(u) - 0.003 + thick * Math.sin(w), side * Math.max(0, beam(u) - 0.004 - thick * Math.cos(w))];
    }, (a) => [a * 2 - 1, side, 1]);
  }
  // Decks at both ends, slightly rounded
  for (const [from, to] of [[0.69, 0.985], [-0.985, -0.80]]) {
    m.sheet('deck', 10, 8, (a, v) => {
      const u = from + (to - from) * a;
      const z = v * 2 - 1;
      return [u * HALF, sheer(u) - 0.006 + 0.012 * (1 - z * z), z * Math.max(0, beam(u) - 0.006)];
    }, (a, v) => [from + (to - from) * a, v * 2 - 1, 0.95]);
  }
  // Benches from side to side, with their front edges
  for (const u of [-0.50]) {
    const [w, y, half] = [beam(u) - 0.026, sheer(u) - 0.020, 0.028];
    m.sheet('bench', 1, 6, (a, v) => [u * HALF + (a * 2 - 1) * half, y, (v * 2 - 1) * w], (a, v) => [v, u, 0.86]);
    for (const s of [-1, 1]) m.sheet('bench', 1, 1, (a, v) => [u * HALF + s * half, y - 0.012 * a, (v * 2 - 1) * w], (_, v) => [v, u, 0.45]);
  }
  // Ribs that show along the floor
  for (let k = -2; k <= 4; k++) {
    const u = k * 0.145 - 0.02;
    m.sheet('bench', 2, 8, (a, v) => {
      const z = v * 2 - 1;
      const w = beam(u) - wall - 0.002;
      return [u * HALF + (a * 2 - 1) * 0.0055, FLOOR + 0.004 + 0.003 * Math.sin(a * Math.PI) + 0.052 * Math.abs(z) ** 5, z * w * 0.95];
    }, (_, v) => [v, u, 0.5]);
  }
  // A woven mat where the basket goes
  m.sheet('mat', 1, 1, (a, v) => [BASKET_AT + (a * 2 - 1) * 0.135, FLOOR + 0.0085, (v * 2 - 1) * 0.095], (a, v) => [a, v, 0.62]);

  // The person, seated astern and facing the bow
  const [px, py] = [PERSON, 0.075];
  m.ball('trousers', [px + 0.030, py - 0.008, 0.024], [0.046, 0.019, 0.019], 0.18, 0, () => 0.55, 8, 6);
  m.ball('trousers', [px + 0.030, py - 0.008, -0.024], [0.046, 0.019, 0.019], -0.18, 0, () => 0.55, 8, 6);
  m.ball('cloth', [px - 0.004, py + 0.046, 0], [0.030, 0.058, 0.043], 0, 0, (y) => 0.55 + 0.25 * y, 14, 10);
  m.ball('cloth', [px, py + 0.080, 0], [0.027, 0.021, 0.056], 0, 1, () => 0.62, 14, 8);
  const hands: P3[] = [[px + 0.066, py + 0.052, 0.050], [px + 0.046, py + 0.078, 0.074]];
  for (const [side, hand] of [[-1, hands[0]], [1, hands[1]]] as [number, P3][]) {
    const shoulder: P3 = [px + 0.002, py + 0.080, side * 0.050];
    const elbow: P3 = [px + 0.040, py + 0.048, side * 0.058 + 0.008];
    m.rod('cloth', shoulder, elbow, 0.0155, 0.0135, 0, 0.75);
    m.ball('cloth', elbow, [0.0140, 0.0140, 0.0140], 0, 0, () => 0.75, 8, 6);
    m.rod('skin', elbow, hand, 0.0095, 0.0080, 0, 0.85);
    m.ball('skin', hand, [0.0125, 0.0095, 0.0105], 0, 0, () => 0.9, 8, 6);
  }
  // A wide straw hat: a low crown that runs out into the brim
  const brim = 0.074;
  m.sheet('straw', small ? 24 : 36, 12, (a, v) => {
    const r = v * brim;
    const y = 0.046 * (1 - v) ** 1.12 + 0.004 * Math.cos(v * 5.2) - 0.002 * v ** 6;
    return [px + 0.004 + r * Math.cos(a * TAU), py + 0.108 + y, r * Math.sin(a * TAU)];
  }, (a, v) => [a, v, 1]);
  m.sheet('straw', small ? 24 : 36, 2, (a, v) => {
    const r = brim * (1 - v * 0.7);
    return [px + 0.004 + r * Math.cos(a * TAU), py + 0.106 + 0.024 * v, r * Math.sin(a * TAU)];
  }, (a, v) => [a, 1 - v * 0.7, 0.35]);
  // The paddle, through both hands into the water
  const [low, high] = [[px + 0.120, -0.030, 0.235], [px + 0.034, py + 0.094, 0.068]] as P3[];
  const mid = (t: number): P3 => [high[0] + (low[0] - high[0]) * t, high[1] + (low[1] - high[1]) * t, high[2] + (low[2] - high[2]) * t];
  m.rod('paddle', mid(-0.12), mid(0.70), 0.0045, 0.0042, 0, 1);
  m.sheet('paddle', 8, 8, (a, v) => {
    const c = mid(0.62 + 0.48 * v);
    const w = 0.021 * Math.sin(Math.PI * Math.min(1, 0.10 + 0.86 * v)) ** 0.6 * (a * 2 - 1);
    return [c[0] + w * 0.94, c[1] + 0.0025 * Math.cos((a - 0.5) * Math.PI), c[2] - w * 0.35];
  }, (_, v) => [v, 1, 1]);
  // A small bunch of flowers on the bow, on some of the boats
  for (let k = 0; k < 9; k++) {
    const a = k * 2.399;
    const r = 0.0105 * Math.sqrt(k);
    const c: P3 = [0.352 + r * Math.cos(a) * 1.3, sheer(0.74) + 0.016 + 0.006 * Math.cos(k), r * Math.sin(a)];
    m.sheet('blossom', 10, 3, (u, v) => {
      const rr = 0.0135 * v * (0.72 + 0.28 * Math.abs(Math.cos(u * TAU * 2.5)));
      return [c[0] + rr * Math.cos(u * TAU), c[1] + 0.010 * v * v, c[2] + rr * Math.sin(u * TAU)];
    }, (_, v) => [v, k, 0.45 + 0.55 * v]);
  }
  return m.done();
}

const random = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/** An oval basket heaped with mangoes. It stands at the origin, on the boards of whichever boat has it. */
export function basketShape(small: boolean): THREE.BufferGeometry {
  const m = new Mould();
  const [rx, rz, high] = [0.146, 0.112, 0.062];
  const round = small ? 28 : 44;
  const wall = (grow: number, kind: Stuff, open: (v: number) => number) => m.sheet(kind, round, 5, (a, v) => {
    const g = (0.80 + 0.20 * v ** 0.7) * grow;
    return [rx * g * Math.cos(a * TAU), high * v, rz * g * Math.sin(a * TAU)];
  }, (a, v) => [a, v, open(v)]);
  wall(1, 'wicker', (v) => 0.45 + 0.5 * v);
  wall(0.93, 'wicker', (v) => 0.15 + 0.6 * v);
  m.sheet('wicker', round, 6, (a, v) => {
    const w = v * TAU;
    const g = 0.965 + 0.045 * Math.cos(w);
    return [rx * g * Math.cos(a * TAU), high + 0.0065 * Math.sin(w), rz * g * Math.sin(a * TAU)];
  }, (a, v) => [a * 3, 2 + v, 1]);
  // Fruit in layers, each resting in the hollows of the one below
  const next = random(11);
  let id = 0;
  const layers: [number, number, number][] = [[0.052, 0.76, 21], [0.076, 0.62, 12], [0.097, 0.34, 6], [0.114, 0.08, 1]];
  for (const [y, reach, count] of layers) {
    for (let k = 0; k < count; k++) {
      const ring = count > 15 && k >= 13 ? 0.52 : 1;
      const [n, i] = count > 15 ? (k >= 13 ? [8, k - 13] : [13, k]) : [count, k];
      const a = ((i + 0.35 * next()) / n) * TAU + y * 40;
      const g = reach * ring;
      const [x, z] = [rx * g * Math.cos(a) * 0.93, rz * g * Math.sin(a) * 0.90];
      const heap = y + 0.004 * next();
      const size = 0.92 + 0.18 * next();
      m.ball('mango', [x, heap, z], [0.0315 * size, 0.0205 * size, 0.0245 * size], a + 1.2 + next() * 1.4, id++, (up) => 0.42 + 0.50 * Math.max(0, up) + (y - 0.052) * 1.6, small ? 8 : 12, small ? 6 : 8);
    }
  }
  // A few leaves left on
  for (let k = 0; k < 7; k++) {
    const a = next() * TAU;
    const g = 0.35 + 0.6 * next();
    const [x, z, turn] = [rx * g * Math.cos(a) * 0.8, rz * g * Math.sin(a) * 0.8, next() * TAU];
    const y = 0.128 - 0.058 * g;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    m.sheet('leaf', 4, 8, (u, v) => {
      const l = 0.058 * v;
      const w = 0.0115 * Math.sin(Math.PI * v ** 0.8) * (u * 2 - 1);
      return [x + c * l - s * w, y + 0.012 * Math.sin(v * 2.6) + 0.3 * Math.abs(w), z + s * l + c * w];
    }, (u, v) => [u * 2 - 1, v, 0.95]);
  }
  return m.done();
}

/** A heap of round fruit, loose on the boards */
export function heapShape(small: boolean): THREE.BufferGeometry {
  const m = new Mould();
  const next = random(29);
  let id = 0;
  for (const [y, reach, count] of [[0.022, 1, 11], [0.024, 0.52, 6], [0.054, 0.70, 8], [0.058, 0.2, 2], [0.084, 0.34, 4]]) for (let k = 0; k < count; k++) {
    const a = ((k + 0.3 * next()) / count) * TAU + y * 60;
    const size = 0.0225 + 0.004 * next();
    m.ball('fruit', [0.062 * reach * Math.cos(a), y + 0.004 * next(), 0.088 * reach * Math.sin(a)], [size, size * 0.93, size], a, id++, (up) => 0.45 + 0.35 * Math.max(0, up) + y * 2, small ? 8 : 11, small ? 5 : 7);
  }
  return m.done();
}

/** Cut flowers, heaped with a few of their leaves */
export function posyShape(small: boolean): THREE.BufferGeometry {
  const m = new Mould();
  const next = random(41);
  const count = 26;
  for (let k = 0; k < count; k++) {
    const g = Math.sqrt((k + 0.5) / count);
    const a = k * 2.399;
    const size = 0.0215 + 0.006 * next();
    const y = 0.040 + 0.062 * (1 - g * g);
    m.sheet('posy', small ? 10 : 15, 5, (u, v) => {
      const w = u * TAU;
      const r = size * Math.sin(Math.PI * 0.62 * v) * (1 + 0.13 * Math.cos(w * 5 + k) * v);
      return [0.068 * g * Math.cos(a) + r * Math.cos(w), y + size * 0.75 * Math.cos(Math.PI * 0.62 * v), 0.094 * g * Math.sin(a) + r * Math.sin(w)];
    }, (_, v) => [v, k, 0.95 - 0.45 * v]);
  }
  for (let k = 0; k < 11; k++) {
    const a = (k / 11) * TAU + 0.3 * next();
    const [c, s] = [Math.cos(a), Math.sin(a)];
    m.sheet('leaf', 4, 6, (u, v) => {
      const l = 0.045 + 0.058 * v;
      const w = 0.019 * Math.sin(Math.PI * v ** 0.8) * (u * 2 - 1);
      return [0.85 * (c * l - s * w), 0.042 + 0.012 * Math.sin(v * 2.4) + 0.3 * Math.abs(w), s * l * 1.18 + c * w];
    }, (u, v) => [u * 2 - 1, v, 0.9]);
  }
  return m.done();
}

/** Cloth folded and stacked, with two rolls on top */
export function clothShape(): THREE.BufferGeometry {
  const m = new Mould();
  const slab = (x: number, y: number, z: number, hx: number, high: number, hz: number, id: number) => m.sheet('folded', 28, 7, (a, v) => {
    const w = a * TAU;
    const [c, s] = [Math.cos(w), Math.sin(w)];
    const round = (t: number) => Math.sign(t) * Math.abs(t) ** 0.35;
    // Up the side, over the edge and in to the middle
    const [g, up] = v < 0.45 ? [1, (v / 0.45) * 0.7] : v < 0.7 ? [1 - 0.12 * ((v - 0.45) / 0.25) ** 2, 0.7 + 0.3 * Math.sin(((v - 0.45) / 0.25) * Math.PI / 2)] : [0.88 * (1 - (v - 0.7) / 0.3), 1];
    return [x + hx * g * round(c), y + high * up, z + hz * g * round(s)];
  }, (a, v) => { const g = v < 0.7 ? 1 : 1 - (v - 0.7) / 0.3; return [0.5 + 0.5 * g * Math.sign(Math.sin(a * TAU)) * Math.abs(Math.sin(a * TAU)) ** 0.35, id, 0.55 + 0.4 * v]; });
  slab(0, 0.004, 0.046, 0.066, 0.026, 0.040, 0);
  slab(0.003, 0.030, 0.045, 0.062, 0.022, 0.037, 1);
  slab(-0.002, 0.052, 0.047, 0.058, 0.020, 0.035, 2);
  slab(0, 0.004, -0.044, 0.064, 0.030, 0.041, 3);
  slab(0.002, 0.034, -0.045, 0.060, 0.024, 0.038, 4);
  for (const [z, y, id] of [[0.004, 0.066, 5]]) {
    m.rod('folded', [-0.074, y, z], [0.074, y, z], 0.021, 0.021, id, 0.9, 12);
    for (const x of [-0.074, 0.074]) m.ball('folded', [x, y, z], [0.004, 0.021, 0.021], 0, id + 3, () => 0.8, 12, 6);
  }
  return m.done();
}

/** A paper sunshade on its pole, tilted a little. It stands at the origin. */
export function parasolShape(): THREE.BufferGeometry {
  const m = new Mould();
  const [ribs, r, top] = [12, 0.176, 0.330];
  const cover = (kind: Stuff, drop: number, open: number) => m.sheet(kind, ribs * 6, 10, (a, v) => {
    const between = Math.abs(((a * ribs) % 1) - 0.5) * 2;        // 1 on a rib, 0 half way to the next
    const reach = r * v * (1 - 0.030 * (1 - between * between) * v * v);
    return [reach * Math.cos(a * TAU), top - drop - 0.070 * v ** 1.35 + 0.006 * (between - 1) * v, reach * Math.sin(a * TAU)];
  }, (a, v) => [a * ribs, v, open]);
  cover('parasol', 0, 1);
  m.rod('paddle', [0, 0.02, 0], [0, top + 0.016, 0], 0.005, 0.004, 0, 0.8);
  m.ball('paddle', [0, top + 0.012, 0], [0.007, 0.009, 0.007], 0, 0, () => 1, 8, 6);
  return m.done();
}

function petals(m: Mould, kind: Stuff, count: number, r: number, wide: number, rise: number, lift: number, turn: number, id: number) {
  for (let k = 0; k < count; k++) {
    const a = ((k + turn) / count) * TAU;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    m.sheet(kind, 6, 9, (u, v) => {
      const across = (u * 2 - 1) * wide * Math.sin(Math.PI * (0.06 + 0.94 * v) ** 1.15 * 0.985 + 0.02);
      const out = r * (0.16 + 0.84 * v);
      const y = lift + rise * v ** 1.7 + 5.5 * across * across;
      return [c * out - s * across, y, s * out + c * across];
    }, (u, v) => [u * 2 - 1, v + id * 2, 0.45 + 0.55 * v]);
  }
}

/** A paper lantern folded like a lotus, with a flame in it */
export function lanternShape(): THREE.BufferGeometry {
  const m = new Mould();
  petals(m, 'petal', 8, 0.120, 0.034, 0.028, 0.004, 0, 0);
  petals(m, 'petal', 8, 0.088, 0.027, 0.052, 0.008, 0.5, 1);
  m.ball('flame', [0, 0.030, 0], [0.026, 0.022, 0.026], 0, 0, () => 1, 12, 8);
  return m.done();
}

/** A lotus flower */
export function lotusShape(): THREE.BufferGeometry {
  const m = new Mould();
  petals(m, 'lotus', 9, 0.170, 0.040, 0.040, 0.012, 0, 0);
  petals(m, 'lotus', 8, 0.128, 0.035, 0.080, 0.016, 0.5, 1);
  petals(m, 'lotus', 6, 0.082, 0.027, 0.095, 0.020, 0.2, 2);
  m.ball('heart', [0, 0.045, 0], [0.026, 0.020, 0.026], 0, 0, () => 0.9, 12, 8);
  return m.done();
}

/** A lily pad of radius 1, notched, its edge a little curled */
export function padShape(): THREE.BufferGeometry {
  const m = new Mould();
  m.sheet('pad', 44, 7, (a, v) => {
    const notch = 0.11 * (1 - 0.5 * v);
    const w = notch + a * (TAU - 2 * notch);
    const r = v * (1 + 0.025 * Math.sin(w * 5) + 0.018 * Math.sin(w * 3 + 1));
    return [r * Math.cos(w), 0.022 + 0.045 * v ** 9 * (0.6 + 0.4 * Math.sin(w * 4 + 2)) + 0.010 * v * Math.sin(w * 2), r * Math.sin(w)];
  }, (a, v) => [a, v, 1]);
  return m.done();
}
