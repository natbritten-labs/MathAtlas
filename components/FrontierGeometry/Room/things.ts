import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Shared } from './building';
import { PLAN } from './plan';
import { LEAF_FRAGMENT, LEAF_VERTEX, THING_FRAGMENT, THING_VERTEX } from './shaders';

const BRASS = [0.62, 0.38, 0.13, 1];
const { alcove: ALCOVE } = PLAN;

/** Everything that is not wall, floor or sofa: brackets, a fern in a brass pot, luggage, a rolled rug */
export function createThings(scene: THREE.Scene, shared: Shared, lamps: THREE.Vector3[]) {
  const parts: THREE.BufferGeometry[] = [];
  const put = (g: THREE.BufferGeometry, colour: number[], place: THREE.Matrix4) => {
    const geometry = g.index ? g.toNonIndexed() : g;
    geometry.applyMatrix4(place);
    geometry.deleteAttribute('uv');
    const n = geometry.attributes.position.count;
    geometry.setAttribute('aColour', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => colour).flat(), 4));
    parts.push(geometry);
    if (geometry !== g) g.dispose();
  };
  const at = (x: number, y: number, z: number, turn = 0, tilt = 0) => new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationZ(turn)).multiply(new THREE.Matrix4().makeRotationX(tilt));
  const UP = Math.PI / 2; // three's cylinders stand along y

  for (const p of lamps) {
    const first = p.y > p.x; // which wall it hangs on
    const turn = first ? 0 : -UP;
    const wall = first ? [p.x, 1] : [1, p.y];
    const arm = PLAN.lampOut;
    const mid = (k: number) => [p.x + (wall[0] - p.x) * k, p.y + (wall[1] - p.y) * k];
    put(new THREE.CylinderGeometry(0.0085, 0.0085, arm, 10), BRASS, at(mid(0.5)[0], mid(0.5)[1], p.z - 0.062, turn));
    put(new THREE.CylinderGeometry(0.034, 0.040, 0.016, 20), BRASS, at(mid(0.94)[0], mid(0.94)[1], p.z - 0.062, turn));
    put(new THREE.CylinderGeometry(0.030, 0.014, 0.030, 20), BRASS, at(p.x, p.y, p.z - 0.056, 0, UP));
    put(new THREE.SphereGeometry(0.010, 12, 8), BRASS, at(p.x, p.y, p.z + 0.060));
    put(new THREE.CylinderGeometry(0.006, 0.020, 0.012, 16), BRASS, at(p.x, p.y, p.z + 0.053, 0, UP));
  }

  // The fern's pot, in the first alcove
  const fern = new THREE.Vector3(1 - (ALCOVE.from + ALCOVE.to) / 2, 1 + ALCOVE.deep * 0.54, 0);
  const pot = new THREE.LatheGeometry([[0.0, 0], [0.085, 0], [0.095, 0.02], [0.118, 0.10], [0.122, 0.16], [0.108, 0.20], [0.126, 0.215], [0.120, 0.225], [0.100, 0.205], [0, 0.20]].map(([r, z]) => new THREE.Vector2(r, z)), 40);
  put(pot, BRASS, at(fern.x, fern.y, 0, 0, UP));

  // Luggage in the second, and a rug that is still rolled up
  const spot = { x: 1 + ALCOVE.deep * 0.5, y: 1 - ALCOVE.to };
  const trunk = (x: number, y: number, z: number, w: number, d: number, h: number, turn: number, hide: number[], strap: number[]) => {
    put(new THREE.BoxGeometry(w, d, h), [...hide, 0.12], at(x, y, z + h / 2, turn));
    for (const s of [-0.27, 0.27]) put(new THREE.BoxGeometry(0.022, d + 0.008, h + 0.008), [...strap, 0.1], at(x, y, z + h / 2, turn).multiply(new THREE.Matrix4().makeTranslation(s * w, 0, 0)));
    for (const s of [-1, 1]) for (const t of [-1, 1]) put(new THREE.SphereGeometry(0.014, 10, 8), BRASS, at(x, y, z + h, turn).multiply(new THREE.Matrix4().makeTranslation((s * w) / 2, (t * d) / 2, 0)));
    put(new THREE.TorusGeometry(0.030, 0.006, 8, 16, Math.PI), [...strap, 0.2], at(x, y, z + h, turn, UP));
  };
  trunk(spot.x + 0.02, spot.y + 0.40, 0, 0.27, 0.40, 0.17, 0.03, [0.20, 0.075, 0.025], [0.06, 0.018, 0.008]);
  trunk(spot.x + 0.0, spot.y + 0.41, 0.17, 0.25, 0.32, 0.13, -0.10, [0.030, 0.085, 0.080], [0.25, 0.10, 0.03]);
  trunk(spot.x + 0.02, spot.y + 0.43, 0.30, 0.20, 0.24, 0.09, 0.22, [0.42, 0.30, 0.15], [0.10, 0.03, 0.01]);
  put(new THREE.CylinderGeometry(0.055, 0.055, 0.66, 28), [0.26, 0.035, 0.030, 0], at(spot.x + 0.02, spot.y + 0.10, 0.34, 0, 1.25));
  put(new THREE.CylinderGeometry(0.0565, 0.0565, 0.03, 28), [0.55, 0.38, 0.16, 0], at(spot.x + 0.02, spot.y + 0.10, 0.34, 0, 1.25).multiply(new THREE.Matrix4().makeTranslation(0, 0.27, 0)));

  const uniforms = { ...shared };
  const material = new THREE.ShaderMaterial({ vertexShader: THING_VERTEX, fragmentShader: THING_FRAGMENT, uniforms, side: THREE.DoubleSide });
  const all = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  const mesh = new THREE.Mesh(all, material);
  mesh.frustumCulled = false;
  scene.add(mesh);

  // Fronds: long arching strips, which the shader cuts into leaflets
  const [position, leaf, index]: number[][] = [[], [], []];
  const STEPS = 16;
  for (let k = 0; k < 23; k++) {
    // Long ones low down all round, and short ones that stand up in the middle
    const inner = k >= 15, turn = k * 2.39996 + 0.4, size = inner ? 0.20 + 0.012 * (k % 4) : 0.33 + 0.10 * ((k * 0.618) % 1);
    const [cx, cy] = [Math.cos(turn), Math.sin(turn)], lift = inner ? 1.25 : 0.72 + 0.3 * ((k * 0.381) % 1);
    const first = position.length / 3;
    for (let i = 0; i <= STEPS; i++) {
      const l = i / STEPS;
      const out = 0.015 + size * (0.45 * l + 0.45 * l * l), up = 0.20 + size * lift * (2.1 * l - 1.9 * l * l);
      const wide = 0.056 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.10 + l * 0.9)), 0.8) * (1 - 0.45 * l);
      for (const a of [-1, 1]) {
        // The alcove is narrower than the fern would like
        const x = fern.x + cx * out - cy * wide * a, y = fern.y + cy * out * 0.8 + cx * wide * a;
        position.push(Math.min(1 - ALCOVE.from - 0.01, Math.max(1 - ALCOVE.to + 0.01, x)), Math.min(1 + ALCOVE.deep - 0.01, y), up - 0.35 * wide * Math.abs(a));
        leaf.push(l, a);
      }
      if (i) { const n = first + 2 * i; index.push(n - 2, n - 1, n, n - 1, n + 1, n); }
    }
  }
  const fronds = new THREE.BufferGeometry();
  fronds.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  fronds.setAttribute('aLeaf', new THREE.Float32BufferAttribute(leaf, 2));
  fronds.setIndex(index);
  fronds.computeVertexNormals();
  const plant = new THREE.Mesh(fronds, new THREE.ShaderMaterial({ vertexShader: LEAF_VERTEX, fragmentShader: LEAF_FRAGMENT, uniforms, side: THREE.DoubleSide }));
  plant.frustumCulled = false;
  scene.add(plant);
  return { dispose() { for (const m of [mesh, plant]) m.geometry.dispose(); } };
}
