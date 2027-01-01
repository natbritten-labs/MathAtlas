import * as THREE from 'three';
import { mulberry32 } from '@/lib/supply-and-demand/markets';

type V3 = [number, number, number];
/** A place on the way from tail to head: across, up, forward, and how thick it is sideways and the other way */
type Station = [number, number, number, number, number];

/** The numbers in \`aLook.z\`, which the shader reads */
const LOOK = { satin: 0, scale: 1, barred: 2, rust: 3, dark: 4, leg: 5, head: 6, crest: 7, beak: 8, eye: 9 };
/** Where the head turns, on the top of the neck */
export const NAPE: V3 = [0, 0.7, 0.2];

const TRUNK: Station[] = [
  [0, 0.422, -0.165, 0.008, 0.008], [0, 0.430, -0.135, 0.046, 0.036], [0, 0.432, -0.075, 0.092, 0.072], [0, 0.408, 0.005, 0.112, 0.092],
  [0, 0.404, 0.090, 0.114, 0.104], [0, 0.434, 0.158, 0.104, 0.098], [0, 0.486, 0.192, 0.078, 0.073], [0, 0.545, 0.203, 0.050, 0.049],
  [0, 0.605, 0.200, 0.0355, 0.037], [0, 0.660, 0.196, 0.0290, 0.031], [0, 0.712, 0.200, 0.0265, 0.029],
];
const SKULL: Station[] = [
  [0, -0.030, -0.004, 0.0270, 0.0290], [0, 0.004, -0.001, 0.0285, 0.0300], [0, 0.026, 0.008, 0.0290, 0.0300], [0, 0.036, 0.026, 0.0265, 0.0255],
  [0, 0.034, 0.044, 0.0200, 0.0185], [0, 0.030, 0.058, 0.0135, 0.0125], [0, 0.028, 0.066, 0.0090, 0.0090],
];
const BILL: Station[] = [
  [0, 0.028, 0.060, 0.0098, 0.0100], [0, 0.0275, 0.072, 0.0078, 0.0082], [0, 0.0245, 0.085, 0.0050, 0.0056], [0, 0.0185, 0.095, 0.0024, 0.0030], [0, 0.0135, 0.099, 0.0004, 0.0006],
];

const curve = (s: Station[], t: number): number[] => {
  const x = Math.min(0.99999, Math.max(0, t)) * (s.length - 1);
  const i = Math.floor(x);
  const u = x - i;
  const [a, b, c, d] = [s[Math.max(0, i - 1)], s[i], s[i + 1], s[Math.min(s.length - 1, i + 2)]];
  return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u ** 3));
};

/** Where the skin is, a part \`t\` of the way along and \`a\` round, from the back over his left side */
function skin(s: Station[], t: number, a: number) {
  const at = (u: number, b: number) => {
    const [x, y, z, across, deep] = curve(s, u);
    const [p, q] = [curve(s, u + 0.01), curve(s, u - 0.01)];
    const way = new THREE.Vector3(p[0] - q[0], p[1] - q[1], p[2] - q[2]).normalize();
    const side = new THREE.Vector3(1, 0, 0).addScaledVector(way, -way.x).normalize();
    const back = new THREE.Vector3().crossVectors(way, side);
    return { p: new THREE.Vector3(x, y, z).addScaledVector(side, Math.sin(b) * across).addScaledVector(back, Math.cos(b) * deep), way };
  };
  const { p, way } = at(t, a);
  const du = at(Math.min(0.995, t + 0.01), a).p.sub(at(Math.max(0.005, t - 0.01), a).p);
  const da = at(t, a + 0.05).p.sub(at(t, a - 0.05).p);
  const n = new THREE.Vector3().crossVectors(du, da).normalize();
  if (n.lengthSq() < 0.5) n.copy(way);
  return { p, n, way };
}

class Clay {
  private at: number[] = [];
  private normal: number[] = [];
  private lie: number[] = [];
  private look: number[] = [];
  private shape: number[] = [];
  private index: number[] = [];
  private get count() { return this.at.length / 3; }
  point(p: THREE.Vector3, n: THREE.Vector3, lie: THREE.Vector3, look: number[], x = 9, y = 0) {
    this.at.push(p.x, p.y, p.z); this.normal.push(n.x, n.y, n.z); this.lie.push(lie.x, lie.y, lie.z); this.look.push(...look); this.shape.push(x, y);
  }
  loft(s: Station[], rings: number, round: number, look: (t: number, a: number) => number[]) {
    const from = this.count;
    for (let i = 0; i <= rings; i++) for (let j = 0; j <= round; j++) {
      const [t, a] = [i / rings, (j / round) * Math.PI * 2];
      const { p, n, way } = skin(s, t, a);
      this.point(p, n, way.negate(), look(t, a));
      if (i < rings && j < round) { const k = from + i * (round + 1) + j; this.index.push(k, k + 1, k + round + 1, k + 1, k + round + 2, k + round + 1); }
    }
  }
  /** A strip that starts at \`p\`, runs along \`lie\` and lifts off a little at its end */
  strip(p: THREE.Vector3, n: THREE.Vector3, lie: THREE.Vector3, long: number, wide: number, look: number[], lift = 0.12, parts = 3) {
    const from = this.count;
    const side = new THREE.Vector3().crossVectors(lie, n).normalize();
    for (let i = 0; i <= parts; i++) for (const x of [-1, 1]) {
      const y = i / parts;
      this.point(p.clone().addScaledVector(lie, long * y).addScaledVector(n, long * lift * y * y).addScaledVector(side, x * wide), n, lie, look, x, y);
      if (i < parts && x < 0) { const k = from + i * 2; this.index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
  }
  ball(c: THREE.Vector3, r: number, look: number[]) {
    const from = this.count;
    for (let i = 0; i <= 10; i++) for (let j = 0; j <= 16; j++) {
      const [a, b] = [(i / 10) * Math.PI, (j / 16) * Math.PI * 2];
      const n = new THREE.Vector3(Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b));
      this.point(c.clone().addScaledVector(n, r), n, new THREE.Vector3(0, 1, 0), look);
      if (i < 10 && j < 16) { const k = from + i * 17 + j; this.index.push(k, k + 1, k + 17, k + 1, k + 18, k + 17); }
    }
  }
  done() {
    const g = new THREE.BufferGeometry();
    const put = (name: string, a: number[], n: number) => g.setAttribute(name, new THREE.Float32BufferAttribute(a, n));
    put('position', this.at, 3); put('normal', this.normal, 3); put('aLie', this.lie, 3); put('aLook', this.look, 4); put('aShape', this.shape, 2);
    g.setIndex(this.index);
    return g;
  }
}

const mix = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));

/** What grows where on the trunk */
function coat(t: number, a: number, seed: number): number[] {
  const back = Math.cos(a);                 // 1 along the spine, −1 underneath
  if (t > 0.50 || (t > 0.42 && back < 0.5)) {
    // The neck and the breast, cobalt, greener where the breast meets the belly
    const low = 1 - (t - 0.42) / 0.16;
    return [mix(141, 148, low), mix(0.95, 0.62, low), LOOK.satin, seed];
  }
  // Behind the wings the golden scales run on into those of the train
  if (back > mix(-0.35, 0.40, (t - 0.12) / 0.22)) return [mix(176, 168, t * 2), 1, LOOK.scale, seed];
  return [0, 1, LOOK.dark, seed];
}

/**
 * A folded wing, lying along his side. Its places are measured from the shoulder (0) back to the
 * tip (1), and from the upper edge (0) to the lower (1). Every feather starts under the one before it.
 */
function foldWing(clay: Clay, x: number, rand: () => number, small: boolean) {
  const at = (s: number, h: number) => {
    const z = 0.118 - 0.395 * s;
    const half = 0.064 * Math.sqrt(Math.max(0.02, 1 - (1 - Math.min(1, s / 0.22)) ** 2 * 0.75)) * (1 - 0.80 * Math.max(0, (s - 0.35) / 0.65) ** 1.5);
    const y = mix(0.424, 0.376, s) + half * (1 - 2 * h);
    // As far out as his side is there, and closing in behind him
    const out = z > -0.06 ? 0.105 - 0.016 * Math.max(0, 1 - s / 0.16) : mix(0.105, 0.020, (-0.06 - z) / 0.22);
    return new THREE.Vector3(x * (out * Math.sqrt(Math.max(0.15, 1 - ((y - 0.408) / 0.108) ** 2)) + 0.007), y, z);
  };
  const lay = (s: number, h: number, s2: number, h2: number, wide: number, look: number[], over: number) => {
    const from = at(s, h), to = at(s2, h2);
    const lie = to.clone().sub(from);
    const long = lie.length();
    lie.divideScalar(long);
    const n = new THREE.Vector3(x, 1.7 * (0.45 - h), 0.35 - 1.0 * s);
    n.addScaledVector(lie, -n.dot(lie)).normalize();
    clay.strip(from.addScaledVector(n, over), n, lie, long, wide, look, 0.05, small ? 3 : 5);
  };
  // From the lowest layer up: the rusty flight feathers, which close like a fan; the long barred ones; then rows of short ones
  for (let i = 0; i < 9; i++) { const h = 1 - i * 0.075; lay(0.40 + 0.012 * i, h, 1.0 - 0.030 * (8 - i) ** 0.9, 0.62 + 0.30 * (h - 0.4), 0.0125, [0, 1, LOOK.rust, rand()], 0.0008 * i); }
  for (let i = 0; i < 8; i++) { const h = 0.70 - i * 0.092; lay(0.36 + 0.01 * i, h, 0.86 - 0.030 * i, 0.55 - 0.055 * i, 0.0145, [15, 1, LOOK.barred, rand()], 0.007 + 0.0008 * i); }
  for (let row = 0; row < 7; row++) {
    const s = 0.40 - row * 0.062, count = 9 - (row > 4 ? row - 4 : 0);
    for (let i = 0; i < count; i++) {
      const h = (i + 0.35 + 0.3 * (row % 2)) / count;
      lay(s + 0.01 * rand(), h, s + 0.20 - 0.010 * row, h * 0.94 + 0.02 + 0.03 * (rand() - 0.5), 0.0125, [row > 5 ? 6 : 8, 1, LOOK.barred, rand()], 0.011 + 0.0007 * row);
    }
  }
}

/** The bird without his train: the body with its legs, and the head, which turns by itself */
export function shapeBird(small: boolean) {
  const rand = mulberry32(5);
  const body = new Clay();
  body.loft(TRUNK, small ? 36 : 56, small ? 22 : 34, (t, a) => { const [spacing, light, look] = coat(t, a, 0.5); return look === LOOK.satin ? [spacing, light * 0.35, look, 0.5] : [0, 0.3, LOOK.dark, 0.5]; });
  // Small feathers over all of it, in rows from the tail to the head, like tiles on a roof
  for (let t = 0.10; t < 0.985;) {
    const thick = curve(TRUNK, t);
    const neck = Math.min(1, Math.max(0, (t - 0.46) / 0.22));
    const long = mix(0.052, 0.024, neck), wide = mix(0.0165, 0.0058, neck) * (small ? 1.25 : 1);
    const round = Math.max(8, Math.round((Math.PI * (thick[3] + thick[4])) / (wide * 1.25)));
    const shift = rand();
    for (let j = 0; j < round; j++) {
      const a = ((j + shift + 0.5 * (rand() - 0.5)) / round) * Math.PI * 2;
      const { p, n, way } = skin(TRUNK, Math.min(0.985, t + 0.012 * (rand() - 0.5)), a);
      const look = coat(t, a, rand());
      // In the bend between neck and back the rings cross, so there the feathers are told which way to lie
      const bend = t > 0.38 && t < 0.68 && Math.cos(a) > 0.2;
      const lie = (bend ? new THREE.Vector3(0, -1.1, -1).normalize() : way.negate()).addScaledVector(new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5), bend ? 0.1 : 0.22);
      if (bend) n.set(Math.sin(a), 0.9 * Math.cos(a), 0.4 * Math.cos(a)).normalize();
      lie.addScaledVector(n, -lie.dot(n)).normalize();
      body.strip(p.addScaledVector(n, 0.0012), n, lie, long * (0.85 + 0.3 * rand()), wide, look, look[2] === LOOK.dark ? 0.3 : bend ? 0 : 0.13, small ? 2 : 3);
    }
    t += (long * 0.30) / 0.62 * (small ? 1.25 : 1);
  }
  for (const x of [-1, 1]) foldWing(body, x, rand, small);
  // Longer golden scales from the rump, over the tips of the wings and on to the train
  for (let row = 0; row < 5; row++) for (let i = 0; i < 9; i++) {
    const a = ((i + 0.5 * (row % 2)) / 8 - 0.5) * 2.3, z = -0.215 + 0.030 * row;
    const n = new THREE.Vector3(Math.sin(a), Math.cos(a), -0.25).normalize();
    const lie = new THREE.Vector3(0.10 * Math.sin(a), -0.50, -1);
    lie.addScaledVector(n, -lie.dot(n)).normalize();
    const r = 0.036 + 0.010 * row;
    body.strip(new THREE.Vector3(Math.sin(a) * (r + 0.012), 0.397 + 0.0078 * row + Math.cos(a) * r, z), n, lie, 0.066 - 0.004 * row, 0.0165, [172, 1, LOOK.scale, rand()], 0.02, small ? 2 : 4);
  }
  for (const x of [-1, 1]) {
    const leg = (s: Station[], look = [0, 1, LOOK.leg, 0]) => body.loft(s, 10, 9, () => look);
    leg([[x * 0.052, 0.35, 0.035, 0.040, 0.046], [x * 0.053, 0.29, 0.020, 0.030, 0.036], [x * 0.054, 0.235, 0.000, 0.012, 0.015], [x * 0.054, 0.21, -0.008, 0.008, 0.010]], [0, 0.3, LOOK.dark, 0.5]);
    leg([[x * 0.054, 0.23, -0.004, 0.0085, 0.0095], [x * 0.055, 0.195, -0.012, 0.0080, 0.0090], [x * 0.056, 0.10, 0.006, 0.0065, 0.0070], [x * 0.057, 0.016, 0.022, 0.0085, 0.0085]]);
    for (const [turn, long] of [[-0.55, 0.070], [0, 0.085], [0.55, 0.070], [Math.PI, 0.034]]) {
      const [sx, sz] = [Math.sin(turn) * long, Math.cos(turn) * long];
      leg([[x * 0.057, 0.014, 0.022, 0.0070, 0.0070], [x * 0.057 + sx * 0.5, 0.012, 0.022 + sz * 0.5, 0.0058, 0.0055], [x * 0.057 + sx, 0.004, 0.022 + sz, 0.0018, 0.0020]]);
    }
    for (let i = 0; i < 46; i++) {
      const a = rand() * 6.283, y = 0.36 - 0.13 * rand();
      const r = 0.040 * (0.45 + 0.55 * ((y - 0.22) / 0.13));
      const n = new THREE.Vector3(Math.sin(a), 0.1, Math.cos(a)).normalize();
      body.strip(new THREE.Vector3(x * 0.053 + Math.sin(a) * r, y, 0.018 + Math.cos(a) * r), n, new THREE.Vector3(0, -1, -0.2).normalize(), 0.040, 0.009, [0, 1, LOOK.dark, rand()], 0.1, 2);
    }
  }

  const head = new Clay();
  head.loft(SKULL, small ? 22 : 34, small ? 18 : 28, () => [134, 1, LOOK.head, 0.5]);
  head.loft(BILL, 14, 14, () => [0, 1, LOOK.beak, 0]);
  for (const x of [-1, 1]) head.ball(new THREE.Vector3(x * 0.0222, 0.0385, 0.030), 0.0062, [0, 1, LOOK.eye, 0]);
  // The crest, spread from front to back
  const shafts = 24;
  for (let i = 0; i < shafts; i++) {
    const lean = mix(-1.02, 0.42, i / (shafts - 1)) + 0.05 * (rand() - 0.5), out = 0.34 * (rand() - 0.5);
    const lie = new THREE.Vector3(out, Math.cos(lean), Math.sin(lean)).normalize();
    const p = new THREE.Vector3(0.004 * (rand() - 0.5), 0.050, 0.004 + 0.012 * (i / shafts));
    const across = new THREE.Vector3(1, 0, 0).addScaledVector(lie, -lie.x).normalize();
    const flat = new THREE.Vector3().crossVectors(lie, across).normalize();
    const look = [142, 1, LOOK.crest, rand()];
    const long = 0.066 + 0.010 * rand();
    head.strip(p, across, lie, long, 0.0068, look, 0, 1);
    head.strip(p, flat, lie, long, 0.0062, look, 0, 1);
  }
  return { body: body.done(), head: head.done() };
}
