import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32 } from '@/lib/logic/random';

/** How far the table lies below the faces of the plates. A plate is 1 wide. */
export const GROUND = -0.36;
const THICK = 0.013;

/** A square plate with its edges rounded off and its corners softened. Its face is at height 0. */
export function plateGeometry(): THREE.BufferGeometry {
  const corner = 0.020, bevel = 0.0050, turns = 6;
  const ring = (inset: number): [number, number][] => {
    const out: [number, number][] = [], r = corner - inset, m = 0.5 - corner;
    for (let q = 0; q < 4; q++) for (let i = 0; i <= turns; i++) {
      const a = ((q + i / turns) * Math.PI) / 2;
      out.push([(q === 0 || q === 3 ? m : -m) + r * Math.cos(a), (q < 2 ? m : -m) + r * Math.sin(a)]);
    }
    return out;
  };
  // From the face, round the edge, to the underside: inset, height, and how the normal leans out
  const profile: [number, number, number, number][] = [[bevel, 0, 0, 1], [bevel, 0, 0.1, 1]];
  for (let i = 1; i < 4; i++) { const a = (i / 4) * (Math.PI / 2); profile.push([bevel * (1 - Math.sin(a)), -bevel * (1 - Math.cos(a)), Math.sin(a), Math.cos(a)]); }
  profile.push([0, -bevel, 1, 0], [0, -THICK, 1, 0], [0, -THICK, 0, -1]);
  const position: number[] = [], normal: number[] = [], index: number[] = [];
  const m = 4 * (turns + 1);
  for (const [inset, y, out, up] of profile) ring(inset).forEach(([x, z], i) => {
    const a = ((Math.floor(i / (turns + 1)) + (i % (turns + 1)) / turns) * Math.PI) / 2;
    position.push(x, y, z);
    normal.push(out * Math.cos(a), up, out * Math.sin(a));
  });
  for (let k = 1; k + 1 < profile.length; k++) for (let i = 0; i < m; i++) {
    const [a, b, c, d] = [k * m + i, k * m + ((i + 1) % m), (k + 1) * m + i, (k + 1) * m + ((i + 1) % m)];
    index.push(a, b, c, b, d, c);
  }
  const face = (row: number, y: number, up: number) => {
    const mid = position.length / 3;
    position.push(0, y, 0);
    normal.push(0, up, 0);
    for (let i = 0; i < m; i++) { const [a, b] = [row * m + i, row * m + ((i + 1) % m)]; index.push(...(up > 0 ? [mid, b, a] : [mid, a, b])); }
  };
  face(0, 0, 1);
  face(profile.length - 1, -THICK, -1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setIndex(index);
  return g;
}

/** Paint a shape in one colour. A first number below 0 means that it is not metal. */
function tinted(g: THREE.BufferGeometry, [r, green, b]: [number, number, number]): THREE.BufferGeometry {
  const n = g.getAttribute('position').count;
  g.deleteAttribute('uv');
  g.setAttribute('tint', new THREE.Float32BufferAttribute(Float32Array.from({ length: 3 * n }, (_, i) => [r, green, b][i % 3]), 3));
  return g.index ? g.toNonIndexed() : g;
}
const BRASS: [number, number, number] = [0.80, 0.52, 0.20];
const STEEL: [number, number, number] = [0.62, 0.62, 0.62];

/** What holds a plate: a turned stem on a round foot, and a screw through the middle */
export function stemGeometry(): THREE.BufferGeometry {
  const at = (rows: [number, number][]) => rows.map(([r, y]) => new THREE.Vector2(r, y));
  const g = GROUND;
  const stem = at([
    [0, -THICK], [0.050, -THICK], [0.052, -THICK - 0.008], [0.040, -THICK - 0.014], [0.018, -THICK - 0.020], [0.015, -THICK - 0.040], [0.024, -THICK - 0.048], [0.024, -THICK - 0.056], [0.0145, -THICK - 0.064],
    [0.0135, g + 0.150], [0.026, g + 0.140], [0.033, g + 0.122], [0.033, g + 0.112], [0.022, g + 0.094], [0.017, g + 0.082], [0.030, g + 0.072], [0.030, g + 0.064], [0.034, g + 0.056], [0.085, g + 0.040], [0.135, g + 0.030], [0.146, g + 0.022], [0.150, g + 0.012], [0.150, g],
  ]);
  const screw = at([[0.0155, 0], [0.0155, 0.0035], [0.0140, 0.0052], [0.0105, 0.0066], [0.006, 0.0074], [0, 0.0076]]);
  const round = (p: THREE.Vector2[], n: number) => new THREE.LatheGeometry([...p].reverse(), n);
  return mergeGeometries([tinted(round(stem, 40), BRASS), tinted(round([...screw], 28), STEEL)].map(outward))!;
}
/** Lathes may come out with their normals pointing in */
function outward(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const p = g.getAttribute('position'), n = g.getAttribute('normal');
  let sum = 0;
  for (let i = 0; i < p.count; i++) sum += p.getX(i) * n.getX(i) + p.getZ(i) * n.getZ(i);
  if (sum < 0) for (let i = 0; i < p.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return g;
}

/** The bow that makes a plate sing, lying on the leather. It is 2.3 long, from its tip at x = 0. */
export function bowGeometry(): THREE.BufferGeometry {
  const wood: [number, number, number] = [-0.20, 0.062, 0.022], ebony: [number, number, number] = [-0.018, 0.015, 0.014], hair: [number, number, number] = [-0.66, 0.60, 0.48];
  const long = 2.3;
  const stick = new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => { const t = i / 11; return new THREE.Vector3(t * long, 0.030, -0.075 + 0.052 * Math.sin(Math.PI * t) ** 1.0 * (t < 0.95 ? 1 : 0.9)); }));
  const tube = new THREE.TubeGeometry(stick, 120, 0.0125, 10);
  const p = tube.getAttribute('position');
  const middle = new THREE.Vector3();
  // The stick is thinner towards the tip
  for (let i = 0; i < p.count; i++) {
    const t = Math.floor(i / 11) / 120, thin = 0.62 + 0.38 * t;
    stick.getPointAt(Math.min(1, t), middle);
    p.setXYZ(i, middle.x + (p.getX(i) - middle.x) * thin, middle.y + (p.getY(i) - middle.y) * thin, middle.z + (p.getZ(i) - middle.z) * thin);
  }
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const head = new THREE.Shape([new THREE.Vector2(-0.030, -0.085), new THREE.Vector2(0.055, -0.060), new THREE.Vector2(0.040, -0.030), new THREE.Vector2(0.018, 0.012), new THREE.Vector2(-0.012, 0.014)]);
  const tip = new THREE.ExtrudeGeometry(head, { depth: 0.022, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2 }).rotateX(-Math.PI / 2).scale(1, 1, -1).translate(0, 0.018, 0);
  return mergeGeometries([
    tinted(tube, wood), tinted(tip, wood),
    tinted(box(long - 0.27, 0.003, 0.030, 0.02 + (long - 0.27) / 2, 0.030, 0.012), hair),
    tinted(box(0.17, 0.036, 0.075, long - 0.20, 0.030, -0.025), ebony),
    tinted(box(0.022, 0.039, 0.045, long - 0.296, 0.030, -0.005), STEEL),
    tinted(new THREE.CylinderGeometry(0.0155, 0.0155, 0.055, 20).rotateZ(Math.PI / 2).translate(long + 0.022, 0.030, -0.075), STEEL),
    tinted(new THREE.SphereGeometry(0.011, 16, 10).translate(long - 0.20, 0.049, -0.025), STEEL),
  ])!;
}

const finished = (data: Uint8Array<ArrayBuffer>, w: number, h: number, sharp: number): THREE.DataTexture => {
  const t = new THREE.DataTexture(data, w, h);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = sharp;
  t.needsUpdate = true;
  return t;
};
/** Smooth noise that repeats after `n` cells */
function noise(n: number, random: () => number) {
  const dots = Float32Array.from({ length: n * n }, random);
  const ease = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const [i, j] = [Math.floor(x * n), Math.floor(y * n)], [u, v] = [ease(x * n - i), ease(y * n - j)];
    const at = (a: number, b: number) => dots[(((j + b) % n) * n) + ((i + a) % n)];
    return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v;
  };
}

/** Strokes of the brush along x: how bright, how they lean, and where the brass has darkened */
export function brushTexture(): THREE.DataTexture {
  const N = 512, random = mulberry32(41);
  const fine = new Float32Array(N * N);
  // Strokes of different lengths, laid over one another
  for (let s = 0; s < 9000; s++) {
    const y = Math.floor(random() * N), from = Math.floor(random() * N), long = 30 + Math.floor(random() ** 2 * 380), much = (random() - 0.5) * 1.1;
    for (let i = 0; i < long; i++) fine[y * N + ((from + i) % N)] += much * Math.sin((Math.PI * (i + 0.5)) / long);
  }
  const broad = [noise(3, random), noise(7, random), noise(19, random)];
  const data = new Uint8Array(4 * N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const here = fine[y * N + x], above = fine[((y + 1) % N) * N + x];
    const wear = 0.5 * broad[0](x / N, y / N) + 0.32 * broad[1](x / N, y / N) + 0.18 * broad[2](x / N, y / N);
    data.set([128 + 62 * here, 128 + 52 * (here - above), 255 * Math.min(1, Math.max(0, (wear - 0.34) * 2.6)), 255].map((c) => Math.min(255, Math.max(0, c))), 4 * (y * N + x));
  }
  return finished(data, N, N, 8);
}

/** Leather: small pebbles with creases between them. Slopes, and how far down. */
export function hideTexture(): THREE.DataTexture {
  const N = 512, M = 46, random = mulberry32(77);
  const seeds = Float32Array.from({ length: 2 * M * M }, () => 0.1 + 0.8 * random());
  const high = new Float32Array(N * N);
  const slow = noise(6, random);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const [u, v] = [(x / N) * M, (y / N) * M], [i, j] = [Math.floor(u), Math.floor(v)];
    let best = 9, second = 9;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const k = 2 * (((j + b + M) % M) * M + ((i + a + M) % M));
      const d = Math.hypot(i + a + seeds[k] - u, j + b + seeds[k + 1] - v);
      if (d < best) { second = best; best = d; } else if (d < second) second = d;
    }
    const gap = Math.min(1, (second - best) / 0.42);
    high[y * N + x] = Math.sqrt(gap) * (0.75 + 0.5 * slow(x / N, y / N));
  }
  const at = (x: number, y: number) => high[((y + N) % N) * N + ((x + N) % N)];
  const data = new Uint8Array(4 * N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) data.set([
    128 + 130 * (at(x - 1, y) - at(x + 1, y)), 128 + 130 * (at(x, y - 1) - at(x, y + 1)), 40 + 190 * at(x, y), 255,
  ].map((c) => Math.min(255, Math.max(0, c))), 4 * (y * N + x));
  return finished(data, N, N, 8);
}

export interface Seat { x: number; z: number; yaw: number; kind: number; rank: number }
export interface Group { x: number; z: number; yaw: number; halfWide: number; halfDeep: number }

/**
 * Where the other plates stand: one group for each kind. On a wide screen three groups stand behind the front plate and one on
 * each side of it, and on a narrow one they stand in three rows. In the double kind the two plates of a pair stand side by side.
 */
export function seating(small: boolean): { seats: Seat[]; groups: Group[]; tiles: [number, number] } {
  const gap = small ? 1.2 : 1.14;
  const seats: Seat[] = [], groups: Group[] = [];
  for (let kind = 0; kind < 5; kind++) {
    const cols = small && kind === 4 ? 4 : 2, deep = small ? 2 : 3;
    // The first and the last kind stand beside the front plate
    const off = kind - 2, beside = Math.abs(off) === 2;
    const g: Group = small
      ? { x: kind === 4 ? 0 : (kind % 2 ? 1 : -1) * 1.44, z: -2.62 - (kind === 4 ? 0 : kind < 2 ? 2 : 1) * 3.34, yaw: 0, halfWide: (cols * gap) / 2 + 0.08, halfDeep: (deep * gap) / 2 + 0.08 }
      : { x: beside ? off * 1.24 : off * 2.84, z: beside ? -0.50 : -5.14 + 0.18 * Math.abs(off), yaw: beside ? 0 : -off * 0.10, halfWide: gap + 0.04, halfDeep: 1.5 * gap + 0.04 };
    groups.push(g);
    for (let r = 0; r < deep; r++) for (let c = 0; c < cols; c++) {
      const [x, z] = [(c - (cols - 1) / 2) * gap, (r - (deep - 1) / 2) * gap];
      const [co, si] = [Math.cos(g.yaw), Math.sin(g.yaw)];
      seats.push({ x: g.x + co * x + si * z, z: g.z - si * x + co * z, yaw: g.yaw, kind, rank: r * cols + c });
    }
  }
  return { seats, groups, tiles: small ? [6, 4] : [6, 5] };
}
