import * as THREE from 'three';

type Three = [number, number, number];

/** A tube for the shader to bend: x is how far along, y the way round, and z closes the end */
export function tubeShape(rings: number, sides: number): THREE.InstancedBufferGeometry {
  const at: number[] = [];
  const index: number[] = [];
  const stops = [...Array.from({ length: rings + 1 }, (_, i) => [i / rings, 0]), [1, 0.6], [1, 1]];
  for (const [s, cap] of stops) for (let j = 0; j <= sides; j++) at.push(s, (2 * Math.PI * j) / sides, cap);
  for (let i = 0; i < stops.length - 1; i++) for (let j = 0; j < sides; j++) {
    const a = i * (sides + 1) + j;
    const b = a + sides + 1;
    index.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  return g;
}

/** A coral animal: eight arms round a mouth. x and y are its plan, z how far out an arm the point is, and `aEdge` how far across the arm. */
export function polypShape(): THREE.InstancedBufferGeometry {
  const at: number[] = [];
  const edge: number[] = [];
  const index: number[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const first = at.length / 3;
    for (const [r, w] of [[0.05, 0.1], [0.45, 0.19], [0.8, 0.17], [1, 0.05]]) for (const side of [-1, 1]) { at.push(c * r - s * w * side, s * r + c * w * side, r); edge.push(side); }
    for (let k = 0; k < 6; k += 2) index.push(first + k, first + k + 1, first + k + 2, first + k + 2, first + k + 1, first + k + 3);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('aEdge', new THREE.Float32BufferAttribute(edge, 1));
  g.setIndex(index);
  return g;
}

/** Height of a small reef fish by how far it is from the nose, as [share of the length, half height] */
const BACK: [number, number][] = [[0, 0.01], [0.05, 0.055], [0.14, 0.105], [0.28, 0.145], [0.42, 0.15], [0.58, 0.122], [0.72, 0.078], [0.83, 0.036], [0.9, 0.024]];

/** A fish pointing along −x. `aPart` is how far from the nose, how high on the body, and 1 for a fin. */
export function fishShape(): THREE.InstancedBufferGeometry {
  const at: number[] = [];
  const part: number[] = [];
  const index: number[] = [];
  const round = 10;
  BACK.forEach(([u, h], i) => {
    for (let j = 0; j <= round; j++) {
      const a = (2 * Math.PI * j) / round;
      at.push(u - 0.5, Math.cos(a) * h - 0.012 * Math.sin(Math.PI * u), Math.sin(a) * h * 0.42);
      part.push(u, Math.cos(a), 0);
      if (i && j < round) {
        const b = i * (round + 1) + j;
        index.push(b, b + 1, b - round - 1, b - round - 1, b + 1, b - round);
      }
    }
  });
  const fin = (points: [number, number][]) => {
    const first = at.length / 3;
    for (const [u, y] of points) { at.push(u - 0.5, y, 0); part.push(u, y * 6, 1); }
    for (let k = 1; k < points.length - 1; k++) index.push(first, first + k, first + k + 1);
  };
  fin([[0.86, 0], [0.93, 0.045], [1.07, 0.15], [1.02, 0.06], [0.98, 0]]);
  fin([[0.86, 0], [0.98, 0], [1.02, -0.06], [1.07, -0.15], [0.93, -0.045]]);
  fin([[0.5, 0.1], [0.26, 0.13], [0.36, 0.2], [0.6, 0.175], [0.78, 0.09], [0.76, 0.05]]);
  fin([[0.6, -0.08], [0.58, -0.12], [0.66, -0.175], [0.79, -0.08], [0.78, -0.045]]);
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 3));
  g.setIndex(index);
  return g;
}

const chance = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x: number, z: number) {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const ease = (t: number) => t * t * (3 - 2 * t);
  const [u, v] = [ease(x - i), ease(z - j)];
  return (chance(i, j) * (1 - u) + chance(i + 1, j) * u) * (1 - v) + (chance(i, j + 1) * (1 - u) + chance(i + 1, j + 1) * u) * v;
}
const hill = (x: number, z: number, cx: number, cz: number, wx: number, wz: number) => Math.exp(-(((x - cx) / wx) ** 2) - ((z - cz) / wz) ** 2);

/** How high the sea floor is. The coral stands on a knoll at the middle, where it is about 0. */
export function ground(x: number, z: number): number {
  const d = Math.hypot(x / 4.6, z / 3.4) * (0.8 + 0.45 * noise(x * 0.55 + 7, z * 0.55 + 2));
  const knoll = 1 / (1 + d ** 5);
  const rough = ((noise(x * 0.9 + 3, z * 0.9) - 0.5) * 1.1 + (noise(x * 2.3, z * 2.3 + 9) - 0.5) * 0.5) * Math.exp(-Math.max(0, Math.hypot(x, z) - 14) * 0.09) + (noise(x * 0.33 + 20, z * 0.33) - 0.5) * 2.2;
  const rocks = 2.6 * hill(x, z, -13, 6, 4.6, 4) + 1.9 * hill(x, z, 14, 5, 4.4, 3.4) + 3.4 * hill(x, z, 21, -10, 9, 6) + 4.8 * hill(x, z, -25, -17, 10, 8) + 7 * hill(x, z, 34, -40, 20, 9) + 6 * hill(x, z, -8, -58, 26, 9);
  return -3.1 + 2.95 * knoll + rocks * (0.75 + 0.5 * noise(x * 0.5, z * 0.5 + 4)) + (noise(x * 3.7, z * 3.7 + 5) - 0.5) * 0.24 * knoll * (1 - hill(x, z, 0, 0, 0.5, 0.5)) + rough * (0.25 + Math.min(1, rocks * 0.5 + 0.55 * knoll + 0.7 * knoll * (1 - knoll) * 4)) * (1 - 0.9 * hill(x, z, 0, 0, 0.8, 0.8));
}

/** The sea floor, finer near the coral */
export function groundShape(small: boolean): THREE.BufferGeometry {
  const [nx, nz] = small ? [150, 130] : [260, 220];
  const at = new Float32Array(3 * (nx + 1) * (nz + 1));
  const normal = new Float32Array(at.length);
  const index: number[] = [];
  const spread = (t: number, far: number) => far * (0.28 * t + 0.72 * t * t * t);
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = spread((2 * i) / nx - 1, 75);
    const z = spread((1.55 * j) / nz - 1, 95);
    const k = 3 * (j * (nx + 1) + i);
    const e = 0.06;
    at.set([x, ground(x, z), z], k);
    const n = new THREE.Vector3(ground(x - e, z) - ground(x + e, z), 2 * e, ground(x, z - e) - ground(x, z + e)).normalize();
    normal.set([n.x, n.y, n.z], k);
    if (i < nx && j < nz) {
      const a = k / 3;
      index.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(at, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  g.setIndex(index);
  return g;
}

/** Rounded corals on the floor: where, how wide, which kind. Placed by eye, and away from the words. */
export const DOMES: { at: Three; wide: number; kind: number }[] = ([
  [3.5, 0.9, 0.62, 0], [-4.4, 0.2, 0.7, 2], [12.0, 4.6, 0.9, 2], [9.0, 0.0, 0.85, 0], [-9.6, -2.6, 1.1, 1], [20, -8, 1.6, 0], [-21, -11, 1.8, 2],
] as [number, number, number, number][]).map(([x, z, wide, kind]) => {
  // Seated on the lowest ground under it, so that no side hangs in the water
  const low = Math.min(...[[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, j]) => ground(x + i * wide * 0.7, z + j * wide * 0.7)));
  return { at: [x, low + wide * 0.12, z], wide, kind };
});
