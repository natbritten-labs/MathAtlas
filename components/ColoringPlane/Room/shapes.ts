import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BED, POPLARS } from './shaders';

/** Rows and columns of each part of a plant. A cup stands for all six petals when the plant is far off. */
interface Detail { petal?: [number, number]; cup?: [number, number]; stem?: [number, number]; leaf?: [number, number]; leaves: number }
export const DETAILS: readonly Detail[] = [
  { petal: [10, 14], stem: [6, 5], leaf: [4, 9], leaves: 3 },
  { petal: [6, 6], stem: [3, 2], leaf: [2, 4], leaves: 2 },
  { cup: [6, 4], leaf: [1, 2], leaves: 2 },
  { cup: [4, 2], leaves: 0 },
];

/** A whole bed of plants as one shape, drawn once for every bed in sight */
export function bedShape({ petal, cup, stem, leaf, leaves }: Detail, beds: number): { shape: THREE.InstancedBufferGeometry; at: THREE.InstancedBufferAttribute } {
  const sheets: [number, [number, number]][] = [];
  if (petal) for (let i = 0; i < 6; i++) sheets.push([i, petal]);
  if (cup) sheets.push([20, cup]);
  if (stem) sheets.push([6, stem]);
  if (leaf) for (let i = 0; i < leaves; i++) sheets.push([7 + i, leaf]);
  const own: number[] = [];
  const faces: number[] = [];
  for (const [part, [across, along]] of sheets) {
    const first = own.length / 3;
    for (let j = 0; j <= along; j++) for (let i = 0; i <= across; i++) own.push((2 * i) / across - 1, j / along, part);
    for (let j = 0; j < along; j++) for (let i = 0; i < across; i++) {
      const p = first + j * (across + 1) + i;
      faces.push(p, p + 1, p + across + 1, p + 1, p + across + 2, p + across + 1);
    }
  }
  const points = own.length / 3;
  const plants = BED[0] * BED[1];
  const position = new Float32Array(own.length * plants);
  const spot = new Float32Array(points * 2 * plants);
  const index = new Uint32Array(faces.length * plants);
  for (let k = 0; k < plants; k++) {
    position.set(own, k * own.length);
    for (let i = 0; i < points; i++) {
      spot[(k * points + i) * 2] = k % BED[0];
      spot[(k * points + i) * 2 + 1] = Math.floor(k / BED[0]);
    }
    for (let i = 0; i < faces.length; i++) index[k * faces.length + i] = faces[i] + k * points;
  }
  const shape = new THREE.InstancedBufferGeometry();
  shape.setAttribute('position', new THREE.BufferAttribute(position, 3));
  shape.setAttribute('aSpot', new THREE.BufferAttribute(spot, 2));
  shape.setIndex(new THREE.BufferAttribute(index, 1));
  const at = new THREE.InstancedBufferAttribute(new Float32Array(beds * 2), 2).setUsage(THREE.DynamicDrawUsage);
  shape.setAttribute('aBed', at);
  shape.instanceCount = 0;
  return { shape, at };
}

/** Trees along the canals and in clumps towards the horizon */
export function treeShape(): THREE.InstancedBufferGeometry {
  const shape = new THREE.InstancedBufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  shape.setIndex([0, 1, 2, 0, 2, 3]);
  const trees: number[] = [];
  const kinds: number[] = [];
  const random = (k: number) => { const s = Math.sin(k * 127.1) * 43758.5453; return s - Math.floor(s); };
  const plant = (x: number, z: number, high: number, wide: number) => { trees.push(x, z, high, random(trees.length + 1)); kinds.push(wide); };
  // Tall poplars in rows. The ground works out their shadows from the same places.
  for (const { x, z, way, gap, count, high } of POPLARS) {
    for (let i = 0; i < count; i++) plant(x + (i + 0.5) * gap * Math.cos(way), z + (i + 0.5) * gap * Math.sin(way), high * (0.90 + 0.16 * random(i * 3 + x)), 0.13);
  }
  // Far rows, each one fainter in the haze
  for (const [x, z, count, way] of [[-330, -470, 26, 0.10], [-40, -560, 30, -0.05], [250, -500, 24, 0.14], [-620, -380, 30, 0.3], [480, -330, 26, -0.25]]) {
    for (let i = 0; i < count; i++) if (random(i * 7 + x) > 0.12) plant(x + i * 10 * Math.cos(way), z + i * 10 * Math.sin(way), 15 + 5 * random(i + x), 0.15);
  }
  // Woods along the horizon
  for (let i = 0; i < 1100; i++) {
    const [a, d] = [random(i + 2000) * 6.283, 760 + 420 * random(i + 3000)];
    plant(Math.sin(a) * d, -Math.cos(a) * d, 11 + 11 * random(i + 4000), 0.9);
  }
  shape.setAttribute('aTree', new THREE.InstancedBufferAttribute(new Float32Array(trees), 4));
  shape.setAttribute('aKind', new THREE.InstancedBufferAttribute(new Float32Array(kinds), 1));
  shape.instanceCount = kinds.length;
  return shape;
}

function painted(shape: THREE.BufferGeometry, tint: readonly number[]): THREE.BufferGeometry {
  const n = shape.getAttribute('position').count;
  shape.setAttribute('aTint', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => tint[i % 3]), 3));
  shape.setAttribute('aHeat', new THREE.Float32BufferAttribute(new Float32Array(n), 1));
  shape.deleteAttribute('uv');
  return shape;
}
const join = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => {
  const whole = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)))!;
  for (const p of parts) p.dispose();
  return whole;
};

const BRICK = [0.20, 0.085, 0.05];
const THATCH = [0.075, 0.060, 0.042];
const WHITE = [0.80, 0.76, 0.66];
/** A mill and the house beside it, without the sails */
export const millShape = (): THREE.BufferGeometry => join([
  painted(new THREE.CylinderGeometry(3.0, 3.6, 4, 8).translate(0, 2, 0), BRICK),
  painted(new THREE.CylinderGeometry(4.5, 4.5, 0.25, 16).translate(0, 4.1, 0), WHITE),
  painted(new THREE.CylinderGeometry(1.7, 2.9, 9, 8).translate(0, 8.5, 0), THATCH),
  painted(new THREE.SphereGeometry(1.95, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.1, 1.25).translate(0, 13, 0), THATCH),
  painted(new THREE.BoxGeometry(11, 3, 6).translate(13, 1.5, 1), WHITE),
  painted(new THREE.CylinderGeometry(3.7, 3.7, 11.6, 3).scale(1, 1, 1).rotateX(Math.PI / 2).rotateY(Math.PI / 2).translate(13, 4.6, 1), BRICK),
]);
/** Its four sails, about their axle */
export const sailShape = (): THREE.BufferGeometry => join([0, 1, 2, 3].flatMap((i) => [
  painted(new THREE.BoxGeometry(0.22, 9.4, 0.22).translate(0, 4.7, 0).rotateZ((i * Math.PI) / 2), THATCH),
  painted(new THREE.BoxGeometry(1.5, 7.4, 0.08).translate(0.8, 5.5, 0).rotateZ((i * Math.PI) / 2), WHITE),
]));
