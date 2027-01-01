import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { onLand, shoreline, type Shore } from './place';

/** A generator of numbers from 0 to 1 that gives the same coast every time */
function dice(seed: number) {
  let a = seed;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** A square of noise that repeats without a seam: height, its slopes both ways, and another height */
export function noiseSquare(): THREE.DataTexture {
  const n = 256;
  const roll = dice(11);
  const field = () => {
    const h = new Float32Array(n * n);
    for (let size = 4, strength = 1; size <= 64; size *= 2, strength *= 0.52) {
      const turn = Float32Array.from({ length: size * size }, () => roll() * Math.PI * 2);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const [u, v] = [(x / n) * size, (y / n) * size];
        const [i, j] = [Math.floor(u), Math.floor(v)];
        const [a, b] = [u - i, v - j];
        const corner = (p: number, q: number) => { const t = turn[((j + q) % size) * size + ((i + p) % size)]; return Math.cos(t) * (a - p) + Math.sin(t) * (b - q); };
        const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
        const [s, t] = [ease(a), ease(b)];
        const top = corner(0, 0) + s * (corner(1, 0) - corner(0, 0));
        h[y * n + x] += strength * (top + t * (corner(0, 1) + s * (corner(1, 1) - corner(0, 1)) - top));
      }
    }
    return h;
  };
  const [first, second] = [field(), field()];
  const even = (v: Float32Array, to: number) => { const size = Math.sqrt(v.reduce((s, x) => s + x * x, 0) / v.length); return v.map((x) => (x / size) * to); };
  const slope = (dx: number, dy: number) => Float32Array.from(first, (_, k) => { const [x, y] = [k % n, Math.floor(k / n)]; return first[((y + dy) % n) * n + ((x + dx) % n)] - first[((y - dy + n) % n) * n + ((x - dx + n) % n)]; });
  const parts = [even(first, 0.33), even(slope(1, 0), 1), even(slope(0, 1), 1), even(second, 0.33)];
  const data = Uint16Array.from({ length: n * n * 4 }, (_, k) => THREE.DataUtils.toHalfFloat(parts[k % 4][k >> 2]));
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat, THREE.HalfFloatType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

/** A net over the ground, across x and along y, through the given values */
export function net(xs: number[], ys: number[]): THREE.BufferGeometry {
  const place = new Float32Array(xs.length * ys.length * 3);
  const index = new Uint32Array((xs.length - 1) * (ys.length - 1) * 6);
  ys.forEach((y, j) => xs.forEach((x, i) => place.set([x, y, 0], 3 * (j * xs.length + i))));
  let k = 0;
  for (let j = 0; j + 1 < ys.length; j++) for (let i = 0; i + 1 < xs.length; i++) {
    const a = j * xs.length + i;
    index.set([a, a + 1, a + xs.length, a + 1, a + xs.length + 1, a + xs.length], k);
    k += 6;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(place, 3));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  return g;
}
export const evenly = (from: number, to: number, count: number) => Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count);

/** A lantern one unit tall, on a stone that goes down into the water. aPart says what it is made of. */
export function lantern(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, part: number, x = 0, y = 0, z = 0) => {
    const own = g.index ? g.toNonIndexed() : g;
    own.translate(x, y, z);
    own.deleteAttribute('uv');
    own.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(own.getAttribute('position').count).fill(part), 1));
    parts.push(own);
  };
  add(new THREE.CylinderGeometry(0.27, 0.31, 0.07, 12), 0, 0, 0.035, 0);
  add(new THREE.CylinderGeometry(0.22, 0.25, 0.07, 12), 0, 0, 0.105, 0);
  add(new THREE.CylinderGeometry(0.185, 0.205, 0.54, 14, 1, true), 1, 0, 0.42, 0);
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; add(new THREE.CylinderGeometry(0.014, 0.014, 0.58, 5), 0, 0.225 * Math.cos(a), 0.42, 0.225 * Math.sin(a)); }
  for (const y of [0.26, 0.58]) add(new THREE.TorusGeometry(0.222, 0.010, 4, 16).rotateX(Math.PI / 2), 0, 0, y, 0);
  add(new THREE.CylinderGeometry(0.255, 0.27, 0.035, 14), 0, 0, 0.705, 0);
  add(new THREE.ConeGeometry(0.25, 0.17, 14), 0, 0, 0.80, 0);
  add(new THREE.CylinderGeometry(0.075, 0.095, 0.07, 10), 0, 0, 0.885, 0);
  add(new THREE.TorusGeometry(0.12, 0.011, 5, 16), 0, 0, 0.99, 0);
  const stone = rock(5, 2);
  stone.scale(0.52, 0.6, 0.46);
  const p = stone.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setY(i, Math.min(p.getY(i), 0.30) * 1.1);
  stone.computeVertexNormals();
  add(stone, 2, 0, -0.325, 0);
  return mergeGeometries(parts);
}

/** A stone about one unit across, with flat sides and worn corners */
export function rock(seed: number, detail: number): THREE.BufferGeometry {
  const roll = dice(seed);
  const ball = new THREE.IcosahedronGeometry(1, detail);
  ball.deleteAttribute('uv');
  ball.deleteAttribute('normal');
  const g = mergeVertices(ball, 1e-3);
  const cuts = Array.from({ length: 11 }, () => { const v = new THREE.Vector3(roll() - 0.5, roll() - 0.5, roll() - 0.5).normalize(); return { v, far: 0.62 + 0.26 * roll() }; });
  const p = g.getAttribute('position');
  const q = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    q.fromBufferAttribute(p, i);
    for (const { v, far } of cuts) { const over = q.dot(v) - far; if (over > 0) q.addScaledVector(v, -over * 0.9); }
    p.setXYZ(i, q.x, q.y, q.z);
  }
  g.computeVertexNormals();
  return g;
}

/** Stones strewn along a shoreline, most of them close to the water: across, along, size and turn */
export function stonesAlong(s: Shore, many: number, seed: number): number[] {
  const roll = dice(seed);
  const line = shoreline(s);
  const ends = [0];
  for (let i = 0; i < line.length; i += 4) ends.push(ends[i / 4] + Math.hypot(line[i + 2] - line[i], line[i + 3] - line[i + 1]));
  const out: number[] = [];
  while (out.length < 4 * many) {
    const at = roll() * ends[ends.length - 1];
    const i = ends.findIndex((e) => e > at) - 1;
    if (i < 0) continue;
    const [ax, az, bx, bz] = line.subarray(4 * i, 4 * i + 4);
    const long = ends[i + 1] - ends[i];
    const [dx, dz] = [(bx - ax) / long, (bz - az) / long];
    const t = at - ends[i];
    // Inland is to one side of the line, and the curve's own equation says which
    const side = onLand(s, { x: ax + dx * t - dz * 0.01, z: az + dz * t + dx * 0.01 }) ? 1 : -1;
    // The big ones lie together
    const bunch = 0.5 + 0.5 * Math.sin(at * 2.1 + seed) * Math.sin(at * 0.83 + 2);
    const inland = side * (0.15 * roll() ** 2.2 - 0.004);
    out.push(ax + dx * t - dz * inland, az + dz * t + dx * inland, (0.006 + 0.028 * roll() ** 4) * (0.6 + 0.9 * bunch), roll() * 6.283);
  }
  return out;
}
