import * as THREE from 'three';
import { screenFiller } from '@/components/shared/room/stage';
import { petalShape } from './shapes';
import type { Root } from './grove';
import * as glsl from './shaders';

const chance = () => Math.random();

/** Height of the little island over the water. The tree stands at its middle. */
export function ground(x: number, z: number, wide: number): number {
  const r = Math.hypot(x / (1.62 * wide), z / 1.25);
  const lumps = 0.045 * Math.sin(x * 2.3 + 1) * Math.cos(z * 2.9) + 0.022 * Math.sin(x * 6.1 + z * 4.3) + 0.012 * Math.sin(z * 11 - x * 7);
  return 0.46 - 0.5 * Math.pow(r, 2.1) + lumps * Math.min(1, r * 2.2);
}

/** Stones on the island and in the water beside it: where, how large, and how it is turned */
const STONES: [number, number, number, number][] = [
  [0.62, 0.62, 0.15, 1.4], [-0.62, 0.70, 0.13, 3.3], [-1.12, 0.34, 0.09, 0.6], [0.52, 0.94, 0.07, 2.7],
  [-1.62, 0.42, 0.2, 1], [-1.86, 0.62, 0.09, 2.2], [1.5, 0.68, 0.17, 4], [1.28, 0.98, 0.07, 5.1], [-0.72, 1.3, 0.08, 3.1],
];
const lying = (x: number, z: number, size: number, wide: number) => Math.max(0, ground(x, z, wide)) + size * 0.02;

/** The roots of the old tree. Two of them hold on to stones. */
export function rootsOf(wide: number): Root[] {
  const over = ([x, z, size]: number[]): [number, number, number] => [x * wide, lying(x * wide, z, size, wide) + size * 0.70, z];
  return [
    { to: [1.62 * wide, 0.80], over: over(STONES[0]) }, { to: [-1.28 * wide, 1.02], over: over(STONES[1]) },
    { to: [0.30 * wide, 1.08] }, { to: [1.30 * wide, 0.12] }, { to: [-1.42 * wide, 0.16] }, { to: [-0.28 * wide, 0.98] },
    { to: [0.72 * wide, 0.84] }, { to: [0.8 * wide, -0.7] }, { to: [-0.9 * wide, -0.6] },
  ];
}

type Uniforms = Record<string, THREE.IUniform>;

/** The island, the water, the sky and the loose petals */
export function createLand(uniforms: Uniforms, small: boolean, wide: number) {
  const material = (vertexShader: string, fragmentShader: string, more: THREE.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, ...more });

  const hillShape = new THREE.PlaneGeometry(2, 2, 110, 80).rotateX(-Math.PI / 2);
  const p = hillShape.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i) * 2.2 * wide, p.getZ(i) * 1.7];
    p.setXYZ(i, x, Math.max(-0.4, ground(x, z, wide)), z);
  }
  hillShape.computeVertexNormals();
  const hill = new THREE.Mesh(hillShape, material(glsl.HILL_VERTEX, glsl.HILL_FRAGMENT));

  /** Places on the island above a height */
  const scatter = (count: number, above: number, put: (x: number, y: number, z: number) => void) => {
    for (let i = 0; i < count;) {
      const [x, z] = [(2 * chance() - 1) * 2 * wide, (2 * chance() - 1) * 1.6];
      const y = ground(x, z, wide);
      if (y < above) continue;
      put(x, y, z);
      i++;
    }
  };
  const blade = new THREE.InstancedBufferGeometry();
  blade.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 0.5, 0, 1, 0.5, 0, 0, 1, 0], 3));
  blade.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
  const [roots, leans]: number[][] = [[], []];
  // The nap of the moss, too short to be called grass
  scatter(small ? 220 : 480, 0.05, (x, y, z) => {
    const high = 0.014 + 0.022 * chance() ** 2;
    for (let i = 0; i < 22; i++) {
      const [dx, dz] = [(chance() - 0.5) * 0.3, (chance() - 0.5) * 0.22];
      roots.push(x + dx, ground(x + dx, z + dz, wide) - 0.01, z + dz, high * (0.5 + 0.7 * chance()));
      leans.push((chance() - 0.5) * 1.4, (chance() - 0.5) * 1.4);
    }
  });
  blade.setAttribute('aRoot', new THREE.InstancedBufferAttribute(new Float32Array(roots), 4));
  blade.setAttribute('aLean', new THREE.InstancedBufferAttribute(new Float32Array(leans), 2));
  const grass = new THREE.Mesh(blade, material(glsl.GRASS_VERTEX, glsl.GRASS_FRAGMENT, { side: THREE.DoubleSide }));

  const rock = (x: number, z: number, size: number, turn: number) => {
    const g = new THREE.IcosahedronGeometry(1, 12);
    const at = g.getAttribute('position');
    const v = new THREE.Vector3();
    for (let i = 0; i < at.count; i++) {
      v.fromBufferAttribute(at, i);
      const lump = 1 + 0.16 * Math.sin(v.x * 3 + turn * 5) * Math.cos(v.y * 3.4 + turn) + 0.09 * Math.sin(v.z * 7 + v.x * 5 + turn) + 0.03 * Math.sin(v.y * 17 + v.x * 13);
      v.multiplyScalar(lump * size).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn);
      at.setXYZ(i, v.x * 1.35 + x, v.y * 0.8 + lying(x, z, size, wide), v.z + z);
    }
    g.computeVertexNormals();
    return new THREE.Mesh(g, material(glsl.HILL_VERTEX, glsl.STONE_FRAGMENT));
  };
  const rocks = STONES.map(([x, z, stone, turn]) => rock(x * wide, z, stone, turn));

  const loose = petalShape();
  const [starts, kinds]: number[][] = [[], []];
  const [falling, floating, fallen] = small ? [70, 170, 340] : [150, 520, 820];
  for (let i = 0; i < falling; i++) {
    const a = chance() * 6.283;
    const r = Math.sqrt(chance());
    starts.push(Math.cos(a) * r, chance() * 0.8, Math.sin(a) * r, chance());
    kinds.push(0);
  }
  for (let i = 0; i < floating;) {
    // They gather in drifts
    const [x, z] = [(chance() - 0.5) * 17 * wide, 3.6 - 9 * chance() ** 1.4];
    if (ground(x, z, wide) > -0.03 || Math.sin(x * 1.1 + z * 2.3) + Math.sin(z * 1.7 - x * 0.6) + 1.6 * chance() < 0.9) continue;
    starts.push(x, 0, z, chance());
    kinds.push(1);
    i++;
  }
  // On the island they lie where the air left them, deep in some places and hardly any between
  for (let i = 0; i < fallen;) {
    const [x, z] = [(2 * chance() - 1) * 1.75 * wide, (2 * chance() - 1) * 1.35];
    const y = ground(x, z, wide);
    const drift = Math.sin(x * 3.1 + z * 4.4 + 0.6) + 0.8 * Math.sin(z * 6.3 - x * 2.2 + 1.9) + 0.4 * Math.sin(x * 9 + z * 5);
    if (y < 0.03 || drift + 0.8 * chance() < 1.05 - 0.16 * chance() ** 6 * 9) continue;
    starts.push(x, y + 0.010 + 0.02 * chance(), z, chance());
    kinds.push(2);
    i++;
  }
  loose.setAttribute('aStart', new THREE.InstancedBufferAttribute(new Float32Array(starts), 4));
  loose.setAttribute('aKind', new THREE.InstancedBufferAttribute(new Float32Array(kinds), 1));
  const petals = new THREE.Mesh(loose, material(glsl.PETAL_VERTEX, glsl.FLOWER_FRAGMENT, { side: THREE.DoubleSide }));

  const water = new THREE.Mesh(new THREE.CircleGeometry(170, 48).rotateX(-Math.PI / 2), material(glsl.WATER_VERTEX, glsl.WATER_FRAGMENT));
  const sky = screenFiller(material(glsl.SKY_VERTEX, glsl.SKY_FRAGMENT, { depthWrite: false, depthTest: false }));
  sky.renderOrder = -2;
  water.renderOrder = -1;
  const mirrored = new THREE.Group();
  mirrored.add(hill, grass, petals, ...rocks);
  for (const m of [hill, grass, petals, water, ...rocks]) m.frustumCulled = false;
  return { mirrored, water, sky };
}
