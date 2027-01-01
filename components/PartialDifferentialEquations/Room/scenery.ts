import * as THREE from 'three';
import { branchAt, CLAWS } from '@/lib/pdes/chameleon';

/** A tube along a line of places, each with its radius */
function tube(line: [x: number, y: number, z: number, r: number][], round: number): THREE.BufferGeometry {
  const at: number[] = [];
  const way: number[] = [];
  const on: number[] = [];
  const index: number[] = [];
  line.forEach(([x, y, z, r], i) => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
    const along = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const side = new THREE.Vector3(0, 0, 1).addScaledVector(along, -along.z).normalize();
    const up = side.clone().cross(along);
    for (let k = 0; k <= round; k++) {
      const t = (k / round) * 2 * Math.PI;
      const n = up.clone().multiplyScalar(Math.cos(t)).addScaledVector(side, Math.sin(t));
      at.push(x + n.x * r, y + n.y * r, z + n.z * r);
      way.push(n.x, n.y, n.z);
      on.push(i / (line.length - 1), k / round);
      if (i && k) { const q = i * (round + 1) + k; index.push(q, q - 1, q - round - 2, q, q - round - 2, q - round - 1); }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(way, 3));
  g.setAttribute('aOn', new THREE.Float32BufferAttribute(on, 2));
  g.setIndex(index);
  return g;
}

export const branchShape = () => tube(Array.from({ length: 260 }, (_, i) => { const x = -6.2 + (i / 259) * 12.4; const [y, z, r] = branchAt(x); return [x, y, z, r]; }), 40);

/** Thin twigs off the branch: where each leaves it, the way it goes, and its length */
const TWIGS: [from: number, way: [number, number, number], long: number, bend: number][] = [
  [1.72, [0.66, 0.50, -0.42], 1.35, 0.30],
  [-1.72, [-0.62, 0.62, -0.50], 1.30, 0.35],
  [2.05, [0.75, -0.55, 0.15], 0.75, -0.2],
  [-2.25, [-0.60, -0.40, 0.30], 0.60, -0.2],
];
const twigAt = ([from, way, long, bend]: (typeof TWIGS)[number], t: number): THREE.Vector3 => {
  const [y, z] = branchAt(from);
  return new THREE.Vector3(from + way[0] * long * t, y + way[1] * long * t + bend * t * t * 0.5, z + way[2] * long * t);
};
export const twigShapes = () => TWIGS.map((t) => tube(Array.from({ length: 24 }, (_, i) => { const p = twigAt(t, i / 23); return [p.x, p.y, p.z, 0.030 - 0.018 * (i / 23)]; }), 10));

/** One blade, a unit long, pointed at both ends and broadest a little before the middle */
function blade(): THREE.BufferGeometry {
  const [n, m] = [28, 8];
  const at: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= n; i++) {
    const x = i / n;
    const wide = 0.235 * Math.sin(Math.PI * x ** 0.8) ** 0.85 * (1 - 0.25 * x) + 0.004;
    for (let k = 0; k <= m; k++) {
      at.push(x, 0, ((k / m) * 2 - 1) * wide);
      if (i && k) { const q = i * (m + 1) + k; index.push(q, q - 1, q - m - 2, q, q - m - 2, q - m - 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  return g;
}
const own = (k: number) => { const x = Math.sin(k * 127.1) * 43758.5453; return x - Math.floor(x); };

export function leafShapes(): THREE.InstancedBufferGeometry {
  const frames: number[] = [];
  const kinds: number[] = [];
  let k = 1;
  TWIGS.forEach((twig, t) => {
    const many = t < 2 ? 6 : 3;
    for (let i = 0; i < many; i++) {
      k++;
      const at = twigAt(twig, 0.28 + (0.72 * (i + 0.4)) / many);
      const out = new THREE.Vector3(...twig[1]).normalize();
      const turn = (i % 2 ? 1 : -1) * (0.55 + 0.5 * own(k)) * (i === many - 1 ? 0.2 : 1);
      // Blades turn their faces to the light, and so more or less to the visitor
      const way = out.clone().applyAxisAngle(new THREE.Vector3(0, 0, 1), turn).addScaledVector(new THREE.Vector3(0, -0.35, 0.25), 0.6 + 0.4 * own(k + 50)).normalize();
      const face = new THREE.Vector3(0.25 * (own(k + 9) - 0.5), 0.75, 0.55 + 0.4 * own(k + 21));
      face.addScaledVector(way, -face.dot(way)).normalize();
      const side = way.clone().cross(face);
      const size = (t < 2 ? 0.62 : 0.50) + 0.22 * own(k + 33);
      new THREE.Matrix4().makeBasis(way, face, side).scale(new THREE.Vector3(size, size, size)).setPosition(at).toArray(frames, frames.length);
      kinds.push(own(k + 70), 0.18 + 0.25 * own(k + 90));
    }
  });
  const g = copies(blade(), frames.length / 16);
  g.setAttribute('iFrame', new THREE.InstancedBufferAttribute(new Float32Array(frames), 16));
  g.setAttribute('iKind', new THREE.InstancedBufferAttribute(new Float32Array(kinds), 2));
  return g;
}

function copies(one: THREE.BufferGeometry, many: number): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry();
  g.index = one.index;
  g.setAttribute('position', one.getAttribute('position'));
  g.instanceCount = many;
  return g;
}

/** A disc of two rings that the shader lifts to a dome: x and y across, and how far out */
export function domes(spots: Float32Array, corners: Uint32Array, round: number): THREE.InstancedBufferGeometry {
  const at = [0, 0, 0];
  const index: number[] = [];
  for (const [ring, r] of [[0, 0.58], [1, 1]]) for (let k = 0; k < round; k++) { const t = ((k + ring * 0.5) / round) * 2 * Math.PI; at.push(r * Math.cos(t), r * Math.sin(t), r); }
  for (let k = 0; k < round; k++) {
    const [a, b, c, d] = [1 + k, 1 + ((k + 1) % round), 1 + round + k, 1 + round + ((k + 1) % round)];
    index.push(0, a, b, a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  return spread(g, spots, corners);
}
const spread = (one: THREE.BufferGeometry, spots: Float32Array, corners: ArrayLike<number>) => {
  const g = copies(one, spots.length / 8);
  const both = new THREE.InstancedInterleavedBuffer(spots, 8);
  g.setAttribute('iSpot', new THREE.InterleavedBufferAttribute(both, 4, 0));
  g.setAttribute('iWay', new THREE.InterleavedBufferAttribute(both, 4, 4));
  g.setAttribute('iCorners', new THREE.InstancedBufferAttribute(Float32Array.from(corners), 3));
  return g;
};
/** The crests, and the claws after them. A claw has no points of the equation. */
export function cones(spines: Float32Array, corners: Uint32Array): THREE.InstancedBufferGeometry {
  const round = 9;
  const at: number[] = [];
  const index: number[] = [];
  const rows = [[1, 0], [0.80, 0.35], [0.45, 0.72], [0.04, 1]];
  rows.forEach(([r, h], i) => {
    for (let k = 0; k <= round; k++) {
      const t = (k / round) * 2 * Math.PI;
      at.push(r * Math.cos(t), h, r * Math.sin(t));
      if (i && k) { const q = i * (round + 1) + k; index.push(q, q - round - 2, q - 1, q, q - round - 1, q - round - 2); }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  const claws = CLAWS.flatMap(({ at: p, way }, i) => [...p, 0.032, ...way, i / 20]);
  return spread(g, Float32Array.from([...spines, ...claws]), [...corners, ...CLAWS.flatMap(() => [-1, -1, -1])]);
}
