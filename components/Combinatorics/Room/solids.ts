import * as THREE from 'three';
import type { Room } from '@/lib/combinatorics/boxes';
import { makeRng } from '@/lib/combinatorics/random';

const SQUARE = [[0, 0], [1, 0], [1, 1], [0, 1]];
const squares = (count: number) => {
  const index = new Uint32Array(count * 6);
  for (let q = 0; q < count; q++) index.set([0, 1, 2, 0, 2, 3].map((v) => v + 4 * q), 6 * q);
  return new THREE.BufferAttribute(index, 1);
};

/** A top and two sides for each column of the stack and of the walls behind it, and a block on its way for each column. The heights come from a picture. */
export function stackShape({ a, b }: Room): THREE.BufferGeometry {
  const corner: number[] = [];
  const cell: number[] = [];
  const put = (i: number, j: number, kind: number, fly: number) => {
    for (const [s, t] of SQUARE) {
      corner.push(...(kind === 0 ? [s, t, 1] : kind === 1 ? [1, s, t] : [s, 1, t]));
      cell.push(i, j, kind, fly);
    }
  };
  for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) {
    for (let kind = 0; kind < 3; kind++) { put(i, j, kind, 0); put(i, j, kind, 1); }
  }
  for (let j = 0; j < b; j++) put(-1, j, 1, 0);
  for (let i = 0; i < a; i++) put(i, -1, 2, 0);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(corner, 3));
  g.setAttribute('aCell', new THREE.Float32BufferAttribute(cell, 4));
  g.setIndex(squares(corner.length / 12));
  return g;
}

/** How far the floor goes on in front of the box */
export const APRON = 3;
/** The water lies this much lower */
export const POOL = -1.7;
const LOW = -15;

/** The cut in the mountain round a box of 60 by 60 by 60, from left to right and back to front: where each terrace lies, and how high it is */
const TERRACES = [
  // A sheer mass on the left. Towards the sun nothing rises so high that it would put more of the box into the shade than the box’s own wall does.
  [-46, 42, -190, -72, 144], [42, 84, -130, -72, 54], [-26, 58, -72, -30, 93], [58, 76, -72, -30, 66], [-82, -46, -170, -72, 66], [-96, 60, -72, 0, 60],
  [60, 88, -30, -12, 45], [60, 74, -12, 0, 30], [88, 112, -44, -12, 18], [76, 124, -72, -44, 57], [84, 140, -120, -72, 33], [74, 92, -12, 0, 9], [112, 170, -72, -20, 6],
  // On the right the steps go down to the water, and the land is open behind them
  [-96, 0, 0, 60, 60], [-52, 0, 60, 74, 42], [-96, -52, 60, 92, 54], [-44, 0, 74, 104, 21], [-96, -44, 92, 128, 30], [-60, -14, 104, 150, 6], [-130, -96, -40, 84, 48], [-130, -60, 128, 190, 12], [-190, -96, 84, 128, 24],
  [0, 60 + APRON, 0, 60 + APRON, 0],
];
/** Dark ways into the mountain: on a side that looks along x, or on one that looks along y */
const CAVES: ['x' | 'y', number, number, number, number, number][] = [['y', -30, -20, -8, 60, 75], ['y', -72, 30, 52, 93, 116]];

/** Rock, iron, or the mouth of a cave */
const [ROCK, IRON, CAVE] = [0, 1, 2];

/** The quarry. Its edges are broken and its faces a little uneven, but not where the box stands. */
export function quarryShape(C: number): THREE.BufferGeometry {
  const rng = makeRng(23);
  const [from, wide] = [-240, 440];
  const tops = new Int16Array(wide * wide).fill(LOW);
  const level = (z: number) => 3 * Math.round((z * C) / 180);
  for (const [x0, x1, y0, y1, z] of TERRACES) {
    for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) tops[(x - from) * wide + y - from] = level(z);
  }
  const height = (x: number, y: number) => {
    const [i, j] = [Math.floor(x) - from, Math.floor(y) - from];
    return i < 0 || j < 0 || i >= wide || j >= wide ? LOW : tops[i * wide + j];
  };
  const lines = (n: number) => {
    const ends = [...new Set(TERRACES.flatMap((t) => [t[n], t[n + 1]]))].sort((p, q) => p - q);
    return ends.flatMap((v, k) => {
      if (!k) return [v];
      const gap = v - ends[k - 1];
      const parts = Math.ceil(gap / (v < -100 || v > 130 ? 9 : 3.6));
      return Array.from({ length: parts }, (_, m) => ends[k - 1] + (gap * (m + 1)) / parts);
    });
  };
  const [xs, ys] = [lines(0), lines(2)];

  const position: number[] = [];
  const way: number[] = [];
  const spot: number[] = [];
  const rect: number[] = [];
  const near = (x: number, y: number) => x > -1 && y > -1 && x < 64 && y < 64;
  const moved = new Map<string, number[]>();
  /** Where a corner of the net really lies: knocked off where it sticks out, and a little out of true everywhere */
  const shift = (x: number, y: number, z: number) => {
    const key = `${x.toFixed(2)},${y.toFixed(2)},${z}`;
    const old = moved.get(key);
    if (old) return old;
    const out = [x, y, z];
    if (!near(x, y)) {
      const towards = [0, 0, 0];
      let solid = 0;
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
        if (height(x + 0.3 * sx, y + 0.3 * sy) > z + 0.3 * sz) { solid++; towards[0] += sx; towards[1] += sy; towards[2] += sz; }
      }
      const loss = solid > 0 && solid < 4 ? 0.12 * rng() + 1.2 * rng() ** 8 : 0;
      for (let n = 0; n < 3; n++) out[n] += (towards[n] / Math.max(1, solid)) * loss + 0.09 * (rng() - 0.5);
    }
    moved.set(key, out);
    return out;
  };
  const rays = Array.from({ length: 26 }, (_, n) => {
    const z = 1 - (2 * n + 1) / 26;
    const r = Math.sqrt(1 - z * z);
    return [r * Math.cos(2.39996 * n), r * Math.sin(2.39996 * n), z];
  });
  const openings = new Map<string, number>();
  /** How much of the sky and of the lit surroundings a place can see */
  const open = (p: number[], n: number[]) => {
    const key = `${p.map((v) => v.toFixed(1))}|${n}`;
    if (!openings.has(key)) {
      let all = 0;
      let seen = 0;
      for (const r of rays) {
        const c = r[0] * n[0] + r[1] * n[1] + r[2] * n[2];
        if (c <= 0) continue;
        all += c;
        if (![1.5, 4, 8, 14, 24, 40, 64].some((d) => height(p[0] + n[0] + r[0] * d, p[1] + n[1] + r[1] * d) > p[2] + n[2] + r[2] * d)) seen += c;
      }
      openings.set(key, seen / all);
    }
    return openings.get(key)!;
  };
  const face = (corners: number[][], n: number[], foot: number, top: number) => {
    const at = corners.map(([x, y, z]) => shift(x, y, z));
    const light = corners.map((p) => open(p, n));
    for (const k of [0, 1, 2, 0, 2, 3]) { position.push(...at[k]); way.push(...n); spot.push(light[k], foot, top, ROCK); rect.push(0, 0, 0, 0); }
  };
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < ys.length; j++) {
    const [x0, x1, y0, y1] = [xs[i], xs[i + 1], ys[j], ys[j + 1]];
    const [x, y] = [(x0 + x1) / 2, (y0 + y1) / 2];
    const z = height(x, y);
    if (z === LOW) continue;
    // The floor of the box and its two walls belong to the stack
    if (!(x > 0 && y > 0 && x < 60 && y < 60)) face([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, 1], z, z);
    for (const along of [0, 1]) {
      const next = along ? height(x, y1 + 0.5) : height(x1 + 0.5, y);
      if ((along ? y1 === 0 && x > 0 && x < 60 : x1 === 0 && y > 0 && y < 60)) continue;
      for (let low = next; low < z; low += 3) {
        const high = Math.min(z, low + 3);
        face(along ? [[x0, y1, low], [x1, y1, low], [x1, y1, high], [x0, y1, high]] : [[x1, y0, low], [x1, y1, low], [x1, y1, high], [x1, y0, high]], along ? [0, 1, 0] : [1, 0, 0], next, z);
      }
    }
  }

  /** A box anywhere, given by its middle and three half edges */
  const lump = (middle: number[], edges: number[][], kind: number, light: number) => {
    for (let n = 0; n < 3; n++) for (const s of [-1, 1]) {
      const [e, f] = [edges[(n + 1) % 3], edges[(n + 2) % 3]];
      const normal = edges[n].map((v) => s * v);
      const size = Math.hypot(...normal);
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
        position.push(...middle.map((m, d) => m + normal[d] + a * e[d] + b * f[d]));
        way.push(...normal.map((v) => v / size));
        spot.push(light, middle[2], middle[2], kind);
        rect.push(0, 0, 0, 0);
      }
    }
  };
  const stone = (x: number, y: number, size: number, turn: number, tilt: number, sink: number) => {
    const [a, b, c] = [size * (0.7 + 0.6 * rng()), size * (0.5 + 0.5 * rng()), size * (0.35 + 0.5 * rng())];
    const [s, t] = [Math.sin(turn), Math.cos(turn)];
    const [u, v] = [Math.sin(tilt), Math.cos(tilt)];
    lump([x, y, height(x, y) + c * sink], [[a * t * v, a * s * v, a * u], [-b * s, b * t, 0], [-c * t * u, -c * s * u, c * v]], ROCK, 0.7);
  };
  // Rubble lies where a wall comes down to a ledge
  for (let n = 0, tries = 0; n < 900 && tries < 60000; tries++) {
    const [x, y] = [-100 + 240 * rng(), -75 + 220 * rng()];
    const z = height(x, y);
    if (near(x, y) || z === LOW) continue;
    const off = 9 * rng() ** 2;
    if (height(x - off, y) <= z + 2 && height(x, y - off) <= z + 2) continue;
    stone(x, y, 0.25 + 1.9 * rng() ** 5 + 0.5 * rng(), 6.3 * rng(), 0.9 * (rng() - 0.5), 0.3 + 0.5 * rng());
    n++;
  }
  // Cut blocks that wait to be taken away
  for (const [x, y, turn] of [[-20, 96, 0.1], [-12, 90, 0.2], [-14, 97, -0.1], [-30, 118, 0.3], [-24, 124, 0.1], [-40, 112, 1.2], [80, -6, 0.1], [100, -20, 0.3], [95, -26, 0.1]]) stone(x, y, 3.2, turn, 0, 1);

  const rod = (p: number[], q: number[], thick: number) => {
    const d = q.map((v, n) => (v - p[n]) / 2);
    const size = Math.hypot(...d);
    const u = Math.hypot(d[0], d[1]) < 1e-6 ? [1, 0, 0] : [-d[1], d[0], 0].map((v) => v / Math.hypot(d[0], d[1]));
    const w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]].map((v) => v / size);
    lump(p.map((v, n) => v + d[n]), [d, u.map((v) => v * thick), w.map((v) => v * thick)], IRON, 0.8);
  };
  // A derrick, and ladders from ledge to ledge: that is how large all this is
  const [dx, dy] = [-12, 68];
  const dz = height(dx, dy);
  const head = [dx, dy, dz + 27];
  rod([dx, dy, dz], head, 0.28);
  const tip = [dx + 7, dy + 17, dz + 22];
  rod([dx, dy, dz + 2], tip, 0.20);
  rod(head, tip, 0.06);
  rod(tip, [tip[0], tip[1], dz + 6], 0.05);
  for (const [x, y] of [[-34, 62], [-4, 61.5], [-38, 73]]) rod(head, [x, y, dz], 0.05);
  for (const [x, y, lean] of [[-30, 74, 3.5], [66, -12, 3]]) {
    const [low, high] = [Math.max(height(x, y + 0.5), POOL), height(x, y - 0.5) + 1.4];
    for (const s of [-0.5, 0.5]) rod([x + s, y + lean, low], [x + s, y + 0.2, high], 0.08);
    for (let z = low + 0.7; z < high; z += 0.8) { const out = y + lean + ((0.2 - lean) * (z - low)) / (high - low); rod([x - 0.5, out, z], [x + 0.5, out, z], 0.05); }
  }
  for (const [axis, at, s0, s1, z0, z1] of CAVES) {
    const probe = axis === 'x' ? height(at + 0.5, (s0 + s1) / 2) : height((s0 + s1) / 2, at + 0.5);
    const [low, high] = [probe, probe + level(z1 - z0)];
    for (const k of [0, 1, 2, 0, 2, 3]) {
      const s = k === 0 || k === 3 ? s0 : s1;
      position.push(...(axis === 'x' ? [at + 0.16, s] : [s, at + 0.16]), k < 2 ? low : high);
      way.push(...(axis === 'x' ? [1, 0, 0] : [0, 1, 0]));
      spot.push(0.6, low, high, CAVE);
      rect.push(s0, s1, low, high);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('aWay', new THREE.Float32BufferAttribute(way, 3));
  g.setAttribute('aSpot', new THREE.Float32BufferAttribute(spot, 4));
  g.setAttribute('aRect', new THREE.Float32BufferAttribute(rect, 4));
  return g;
}

/** Soft noise that repeats, in three colours that have nothing to do with each other */
export function noiseTexture(): THREE.Data3DTexture {
  const [N, L] = [64, 16];
  const rng = makeRng(5);
  const data = new Uint8Array(N * N * N * 4).fill(255);
  for (let colour = 0; colour < 3; colour++) {
    let grid = Float32Array.from({ length: L ** 3 }, rng);
    let dims = [L, L, L];
    // Smooth curves through the random numbers, one direction at a time
    for (let axis = 0; axis < 3; axis++) {
      const next = [...dims];
      next[axis] = N;
      const out = new Float32Array(next[0] * next[1] * next[2]);
      const step = [1, dims[0], dims[0] * dims[1]][axis];
      let n = 0;
      for (let z = 0; z < next[2]; z++) for (let y = 0; y < next[1]; y++) for (let x = 0; x < next[0]; x++) {
        const at = [x, y, z];
        const s = (at[axis] * L) / N;
        const f = s - Math.floor(s);
        at[axis] = 0;
        const base = at[0] + dims[0] * (at[1] + dims[1] * at[2]);
        const weights = [(1 - f) ** 3, 3 * f ** 3 - 6 * f * f + 4, -3 * f ** 3 + 3 * f * f + 3 * f + 1, f ** 3];
        let sum = 0;
        for (let k = 0; k < 4; k++) sum += weights[k] * grid[base + step * ((Math.floor(s) + k) % L)];
        out[n++] = sum / 6;
      }
      grid = out;
      dims = next;
    }
    for (let k = 0; k < grid.length; k++) data[4 * k + colour] = 255 * Math.min(1, Math.max(0, 0.5 + (grid[k] - 0.5) * 2.1));
  }
  const t = new THREE.Data3DTexture(data, N, N, N);
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

/** The net from which the mountains are made, pulled into shape by the picture of their heights */
export function landShape(across: number, out: number): THREE.BufferGeometry {
  const position: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= out; j++) for (let i = 0; i <= across; i++) {
    position.push(i / across, j / out, 0);
    const k = j * (across + 1) + i;
    if (i < across && j < out) index.push(k, k + 1, k + across + 2, k, k + across + 2, k + across + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setIndex(index);
  return g;
}
