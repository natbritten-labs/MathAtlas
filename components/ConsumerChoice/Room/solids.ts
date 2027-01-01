import * as THREE from 'three';

type Colour = [number, number, number];
type Corner = [number, number, number];

/** Flat pieces gathered into one shape, each with its colour. The fourth number of a colour is how much light shines through or out of it. */
class Pieces {
  private at: number[] = [];
  private colour: number[] = [];

  face(corners: Corner[], colour: Colour, glow = 0) {
    for (let i = 2; i < corners.length; i++) for (const c of [corners[0], corners[i - 1], corners[i]]) {
      this.at.push(...c);
      this.colour.push(...colour, glow);
    }
  }

  /** A post or a body: rings of a given half width, one above the other */
  turned(x: number, z: number, rings: [number, number][], sides: number, colour: Colour, glow = 0) {
    for (let i = 1; i < rings.length; i++) for (let k = 0; k < sides; k++) {
      const [a, b] = [k, k + 1].map((n) => (n / sides) * Math.PI * 2);
      const on = ([r, y]: [number, number], t: number): Corner => [x + r * Math.cos(t), y, z + r * Math.sin(t)];
      this.face([on(rings[i - 1], a), on(rings[i - 1], b), on(rings[i], b), on(rings[i], a)], colour, glow);
    }
  }

  shape() {
    const shape = new THREE.BufferGeometry();
    shape.setAttribute('position', new THREE.Float32BufferAttribute(this.at, 3));
    shape.setAttribute('aColour', new THREE.Float32BufferAttribute(this.colour, 4));
    shape.computeVertexNormals();
    return shape;
  }
}

const TIMBER: Colour = [0.075, 0.044, 0.026];
const WALL: Colour = [0.16, 0.095, 0.05];

/** A field hut on posts, with a thatched roof, one unit wide */
export function hutShape() {
  const p = new Pieces();
  for (const x of [-0.42, 0, 0.42]) for (const z of [-0.3, 0.3]) p.turned(x, z, [[0.03, -0.25], [0.03, 0.72]], 5, TIMBER);
  const [w, d, lo, hi] = [0.40, 0.28, 0.2, 0.72];
  p.face([[-0.5, lo, -0.38], [0.5, lo, -0.38], [0.5, lo, 0.38], [-0.5, lo, 0.38]], TIMBER);
  p.face([[-0.5, lo, 0.38], [0.5, lo, 0.38], [0.5, lo - 0.05, 0.38], [-0.5, lo - 0.05, 0.38]], TIMBER);
  for (const s of [-1, 1]) {
    p.face([[-w, lo, s * d], [w, lo, s * d], [w, hi, s * d], [-w, hi, s * d]], WALL);
    p.face([[s * w, lo, -d], [s * w, lo, d], [s * w, hi, d], [s * w, hi, -d]], WALL);
  }
  // A door and a lit window
  p.face([[-0.26, lo, d + 0.01], [-0.08, lo, d + 0.01], [-0.08, 0.58, d + 0.01], [-0.26, 0.58, d + 0.01]], [0.02, 0.012, 0.008]);
  p.face([[0.08, 0.38, d + 0.01], [0.26, 0.38, d + 0.01], [0.26, 0.56, d + 0.01], [0.08, 0.56, d + 0.01]], [1, 0.52, 0.16], 1);
  // The thatch, in three courses
  const course: [number, number, number][] = [[0.66, 0.50, 0.60], [0.50, 0.33, 0.84], [0.34, 0.16, 1.05], [0.2, 0.012, 1.24]];
  course.forEach(([x, z, y], i) => {
    if (i === course.length - 1) return;
    const [X, Z, Y] = course[i + 1];
    const drop = i ? 0.05 : 0;
    const shade = 0.8 + 0.12 * i;
    const straw: Colour = [0.20 * shade, 0.145 * shade, 0.082 * shade];
    const ring = (a: number, b: number, h: number): Corner[] => [[-a, h, -b], [a, h, -b], [a, h, b], [-a, h, b]];
    const [low, top] = [ring(x + drop, z + drop, y - drop), ring(X, Z, Y)];
    for (let k = 0; k < 4; k++) p.face([low[k], low[(k + 1) % 4], top[(k + 1) % 4], top[k]], straw);
    if (!i) for (let k = 0; k < 4; k++) {
      const under = ring(x - 0.02, z - 0.02, y - 0.07);
      p.face([under[k], under[(k + 1) % 4], low[(k + 1) % 4], low[k]], [0.11, 0.075, 0.04]);
    }
  });
  return p.shape();
}

/** A palm: a leaning trunk and a crown of drooping leaves, one unit tall */
export function palmShape(seed: number) {
  const p = new Pieces();
  const lean = 0.10 + 0.05 * Math.sin(seed * 5);
  const way = seed * 2.1;
  const stem = (t: number): Corner => [lean * t * t * Math.cos(way), t, lean * t * t * Math.sin(way)];
  for (let i = 0; i < 6; i++) {
    const [a, b] = [stem(i / 6), stem((i + 1) / 6)];
    const r = (n: number) => 0.024 - 0.011 * (n / 6);
    for (let k = 0; k < 5; k++) {
      const [s, t] = [k, k + 1].map((n) => (n / 5) * Math.PI * 2);
      p.face([[a[0] + r(i) * Math.cos(s), a[1], a[2] + r(i) * Math.sin(s)], [a[0] + r(i) * Math.cos(t), a[1], a[2] + r(i) * Math.sin(t)], [b[0] + r(i + 1) * Math.cos(t), b[1], b[2] + r(i + 1) * Math.sin(t)], [b[0] + r(i + 1) * Math.cos(s), b[1], b[2] + r(i + 1) * Math.sin(s)]], [0.07, 0.055, 0.045]);
    }
  }
  const head = stem(1);
  for (let n = 0; n < 15; n++) {
    const turn = (n / 15) * Math.PI * 2 + 0.3 * Math.sin(n * 7 + seed);
    const lift = 0.20 + 0.28 * ((n * 7) % 5) / 4;
    const long = 0.36 + 0.07 * Math.sin(n * 3.1 + seed);
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const on = (t: number, side: number): Corner => {
      const out = long * t * (1 - 0.14 * t);
      const up = lift * t - 0.62 * t * t;
      const wide = 0.085 * Math.sin(Math.PI * Math.min(1, t * 0.93 + 0.07)) * side;
      return [head[0] + c * out - s * wide, head[1] + up * long * 1.5 - Math.abs(side) * 0.035, head[2] + s * out + c * wide];
    };
    // Each leaf is a row of narrow leaflets on both sides of its rib
    for (let i = 0; i < 13; i++) for (const side of [-1, 1]) {
      const t = 0.08 + (i / 13) * 0.92;
      const green: Colour = [0.035 + 0.02 * (n % 3), 0.085 + 0.02 * (i % 2), 0.022];
      p.face([on(t, 0), on(Math.min(1, t + 0.045), 0), on(Math.min(1, t + 0.10), side)], green, 0.35);
    }
  }
  return p.shape();
}

/** Somebody walking with a lantern on a stick, one unit tall */
export function walkerShape() {
  const p = new Pieces();
  const cloth: Colour = [0.030, 0.045, 0.15];
  const skin: Colour = [0.15, 0.085, 0.055];
  const dark: Colour = [0.030, 0.030, 0.045];
  // Legs in mid step
  for (const s of [-1, 1]) {
    p.turned(s * 0.085, 0, [[0.042, 0.02], [0.046, 0.25], [0.060, 0.46]], 7, dark);
    p.turned(s * 0.085 + 0.02, 0, [[0.055, 0], [0.05, 0.035], [0, 0.04]], 6, skin);
  }
  p.turned(0, 0, [[0.13, 0.36], [0.115, 0.55], [0.135, 0.74], [0.10, 0.80], [0.035, 0.83]], 10, cloth);
  p.turned(0, 0, [[0.122, 0.545], [0.124, 0.585]], 10, [0.34, 0.10, 0.06]);
  p.turned(0.01, 0, [[0.030, 0.81], [0.060, 0.86], [0.066, 0.91], [0.050, 0.965], [0, 0.985]], 10, skin);
  p.turned(-0.008, 0, [[0.069, 0.90], [0.066, 0.95], [0.035, 0.99], [0, 1.0]], 10, dark);
  // An arm held out, and the lantern hanging from its stick
  p.face([[0.08, 0.76, 0.05], [0.08, 0.68, 0.05], [0.27, 0.63, 0.05], [0.27, 0.68, 0.05]], cloth);
  p.face([[0.24, 0.62, 0.05], [0.24, 0.645, 0.05], [0.47, 0.80, 0.05], [0.47, 0.785, 0.05]], TIMBER);
  p.face([[0.455, 0.80, 0.05], [0.465, 0.80, 0.05], [0.465, 0.62, 0.05], [0.455, 0.62, 0.05]], TIMBER);
  p.turned(0.46, 0.05, [[0.028, 0.44], [0.062, 0.48], [0.070, 0.54], [0.060, 0.60], [0.028, 0.635]], 9, [1.0, 0.62, 0.24], 1);
  return p.shape();
}

/** One plank of the path, a unit long, and one of its posts, a unit tall */
export function plankShape() {
  const p = new Pieces();
  const [w, t] = [0.20, 0.06];
  const wood: Colour = [0.34, 0.215, 0.12];
  p.face([[-0.5, 0, -w], [0.5, 0, -w], [0.5, 0, w], [-0.5, 0, w]], wood);
  for (const s of [-1, 1]) p.face([[-0.5, 0, s * w], [0.5, 0, s * w], [0.5, -t, s * w], [-0.5, -t, s * w]], wood);
  for (const s of [-1, 1]) p.face([[s * 0.5, 0, -w], [s * 0.5, 0, w], [s * 0.5, -t, w], [s * 0.5, -t, -w]], wood);
  return p.shape();
}
export function postShape() {
  const p = new Pieces();
  p.turned(0, 0, [[0.040, 0], [0.034, 1]], 6, [0.10, 0.062, 0.035]);
  return p.shape();
}

/** A post with a small flag. The flag is found by the shader from its distance to the post. */
export function flagShape() {
  const p = new Pieces();
  p.turned(0, 0, [[0.018, -0.1], [0.014, 1]], 5, [0.20, 0.13, 0.08]);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const [a, b] = [i / n, (i + 1) / n];
    const half = (t: number) => 0.15 * (1 - t);
    p.face([[0.62 * a, 0.83 - half(a), 0], [0.62 * b, 0.83 - half(b), 0], [0.62 * b, 0.83 + half(b), 0], [0.62 * a, 0.83 + half(a), 0]], [0.92, 0.80, 0.60], 0.45);
  }
  return p.shape();
}

/** A white egret with its wings out, a unit across. The shader beats the wings. */
export function birdShape() {
  const p = new Pieces();
  const white: Colour = [0.78, 0.76, 0.74];
  p.turned(0, 0, [[0, -0.02], [0, 0]], 3, white);
  p.face([[0, 0, 0.30], [0.05, 0, 0.05], [0, 0.02, -0.28], [-0.05, 0, 0.05]], white, 0.3);
  p.face([[0.012, -0.01, -0.2], [0.012, -0.01, -0.5], [-0.012, -0.01, -0.5], [-0.012, -0.01, -0.2]], [0.05, 0.05, 0.06]);
  for (const s of [-1, 1]) {
    p.face([[s * 0.03, 0.01, 0.13], [s * 0.26, 0.01, 0.17], [s * 0.26, 0.01, -0.06], [s * 0.03, 0.01, -0.12]], white, 0.4);
    p.face([[s * 0.26, 0.01, 0.17], [s * 0.52, 0.01, 0.06], [s * 0.50, 0.01, -0.02], [s * 0.26, 0.01, -0.06]], white, 0.4);
  }
  return p.shape();
}

/** A short pale stone, for the marks along the two axes */
export function stoneShape() {
  const p = new Pieces();
  p.turned(0, 0, [[0.10, -0.1], [0.095, 0.22], [0.06, 0.28], [0, 0.29]], 7, [0.42, 0.40, 0.38]);
  return p.shape();
}
