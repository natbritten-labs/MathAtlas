import * as THREE from 'three';
import { DODECA_VERTICES, dodecaEdges } from '@/lib/simple-groups/icosahedral';
import { cubeAxes } from '@/lib/simple-groups/jewel';
import { CAGE_FRAGMENT, CAGE_VERTEX, STONE_FRAGMENT, STONE_VERTEX } from './shaders';

/** The cage stands a little outside the cubes, so that its knobs hold their corners */
const CAGE = 1.035;
/** From the middle of a jewel to the outside of a knob */
export const REACH = Math.sqrt(3) * CAGE + 0.085;
const AXES = [0, 1, 2, 3, 4].map(cubeAxes);
export const BOXES = AXES.map(([a, b, c]) => new THREE.Matrix3().set(a[0], b[0], c[0], a[1], b[1], c[1], a[2], b[2], c[2]));

/** A turned bar: a slender stem, with a collar at each end and a knot in the middle */
function bar(around: number, fine: boolean) {
  const half: [number, number][] = fine
    ? [[0, 0.050], [0.055, 0.050], [0.075, 0.046], [0.082, 0.030], [0.10, 0.025], [0.108, 0.041], [0.122, 0.045], [0.136, 0.041], [0.144, 0.024], [0.25, 0.0195], [0.40, 0.022], [0.435, 0.025], [0.443, 0.039], [0.458, 0.044], [0.466, 0.040], [0.474, 0.046], [0.487, 0.056], [0.5, 0.060]]
    : [[0, 0.052], [0.08, 0.040], [0.14, 0.028], [0.43, 0.028], [0.47, 0.046], [0.5, 0.056]];
  const all = [...half, ...half.slice(0, -1).reverse().map(([y, r]): [number, number] => [1 - y, r])];
  return new THREE.LatheGeometry(all.map(([y, r]) => new THREE.Vector2(r, y)), around);
}

interface Glow { uClick: { value: number }; uGlint: { value: THREE.Vector2 } }

/** Some jewels, each with its own place and turn. Near ones reflect themselves; distant ones are simpler. */
export function createJewels(count: number, distant: boolean, glow: Glow) {
  const turns = Array.from({ length: count }, () => new THREE.Vector4(0, 0, 0, 1));
  const spots = Array.from({ length: count }, () => new THREE.Vector4(0, 0, 0, 1));
  const grow = { value: [1, 1, 1, 1, 1] };
  const shared = { uTurn: { value: turns }, uSpot: { value: spots }, uBox: { value: BOXES }, uGrow: grow, uThick: { value: distant ? 1.25 : 1 }, uSeen: { value: 1 }, ...glow };
  const defines: Record<string, number> = { COPIES: count, ...(distant ? { DISTANT: 1 } : {}) };


  const box = new THREE.BoxGeometry(2, 2, 2);
  const stones = new THREE.InstancedBufferGeometry();
  stones.index = box.index;
  stones.setAttribute('position', box.getAttribute('position'));
  const numbers = Array.from({ length: count * 5 }, (_, i) => i);
  stones.setAttribute('aCube', new THREE.InstancedBufferAttribute(new Float32Array(numbers.map((i) => i % 5)), 1));
  stones.setAttribute('aJewel', new THREE.InstancedBufferAttribute(new Float32Array(numbers.map((i) => Math.floor(i / 5))), 1));
  stones.instanceCount = count * 5;

  const corners = DODECA_VERTICES.map((v) => v.map((x) => x * CAGE));
  const edges = dodecaEdges();
  const uBars = { value: edges.flat().map((i) => new THREE.Vector3(...corners[i])) };
  const stoneMaterial = new THREE.ShaderMaterial({ vertexShader: STONE_VERTEX, fragmentShader: STONE_FRAGMENT, uniforms: distant ? shared : { ...shared, uBars }, defines });
  const instanced = (shape: THREE.BufferGeometry, from: number[][], to: number[][]) => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = shape.index;
    g.setAttribute('position', shape.getAttribute('position'));
    g.setAttribute('normal', shape.getAttribute('normal'));
    const repeat = (all: number[][]) => new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: count }, () => all.flat()).flat()), 3);
    g.setAttribute('aFrom', repeat(from));
    g.setAttribute('aTo', repeat(to));
    g.setAttribute('aJewel', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: count * from.length }, (_, i) => Math.floor(i / from.length))), 1));
    g.instanceCount = count * from.length;
    return g;
  };
  const bars = instanced(bar(distant ? 6 : 20, !distant), edges.map(([a]) => corners[a]), edges.map(([, b]) => corners[b]));
  const knobs = instanced(new THREE.SphereGeometry(distant ? 0.085 : 0.092, distant ? 10 : 32, distant ? 7 : 20), corners, corners);
  const cageMaterial = new THREE.ShaderMaterial({ vertexShader: CAGE_VERTEX, fragmentShader: CAGE_FRAGMENT, uniforms: shared, defines });

  const group = new THREE.Group();
  const add = (g: THREE.BufferGeometry, m: THREE.Material) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  };
  add(stones, stoneMaterial);
  add(bars, cageMaterial);
  add(knobs, cageMaterial);

  // The place a jewel belongs in, as a fine dark wire that stays while it turns
  const place = { uTurn: { value: [new THREE.Vector4()] }, uSpot: { value: [new THREE.Vector4(0, 0, 0, 0.5)] }, uThick: { value: 0.42 }, uSeen: { value: 0 } };
  let outline: THREE.Mesh | null = null;
  if (!distant) {
    outline = add(bars, new THREE.ShaderMaterial({
      vertexShader: CAGE_VERTEX, fragmentShader: CAGE_FRAGMENT, uniforms: { ...shared, ...place }, defines: { ...defines, DISTANT: 1 }, transparent: true, depthWrite: false,
    }));
  }
  return { group, turns, spots, grow: grow.value, place, outline };
}
