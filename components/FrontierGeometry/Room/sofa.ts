import * as THREE from 'three';
import type { Cut } from '@/lib/frontier-geometry/hallway';
import { COLUMNS } from '@/lib/frontier-geometry/hallway';
import type { Shared } from './building';
import { SOFA_FRAGMENT, SOFA_VERTEX } from './shaders';

/** Rows of the surface, from the front edge to the back */
const ROWS = 52;
/** The map of distances to the edges */
const [ACROSS, DEEP] = [176, 80];
const MARGIN = 0.06;

/**
 * The sofa itself. Seen from above its outline is exactly the shape that was carved; the upholstery is made up to fit.
 * Its back follows the outer edge, and its front the bite.
 */
export function createSofa(scene: THREE.Scene, shared: Shared) {
  const around = 2 * COLUMNS + 2 * 12; // once round the sides
  const top = COLUMNS * (ROWS + 1), count = top + 2 * around;
  const position = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const edge = new THREE.BufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const index: number[] = [];
  for (let i = 1; i < COLUMNS; i++) for (let j = 0; j < ROWS; j++) {
    const a = (i - 1) * (ROWS + 1) + j, b = a + ROWS + 1;
    index.push(a, b, b + 1, a, b + 1, a + 1);
  }
  for (let i = 0; i < around; i++) {
    const a = top + 2 * i, b = top + 2 * ((i + 1) % around);
    index.push(a, b, b + 1, a, b + 1, a + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', position);
  geometry.setAttribute('aEdge', edge);
  geometry.setIndex(index);

  const data = new Uint16Array(ACROSS * DEEP * 4);
  const map = new THREE.DataTexture(data, ACROSS, DEEP, THREE.RGBAFormat, THREE.HalfFloatType);
  map.minFilter = map.magFilter = THREE.LinearFilter;
  shared.uEdge.value = map;
  const uniforms = {
    ...shared, uBack: { value: 1 }, uCloth: { value: 0 }, uBase: { value: 0 }, uGlow: { value: 0 }, uTold: { value: 0 },
  };
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader: SOFA_VERTEX, fragmentShader: SOFA_FRAGMENT, uniforms, side: THREE.DoubleSide }));
  mesh.frustumCulled = false;
  scene.add(mesh);

  const castorShape = new THREE.SphereGeometry(0.034, 16, 12);
  const castors = new THREE.InstancedMesh(castorShape, new THREE.ShaderMaterial({
    vertexShader: 'varying vec3 vN; void main() { vN = mat3(instanceMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vN; void main() { vec3 n = normalize(vN); gl_FragColor = vec4(vec3(0.70, 0.42, 0.14) * (0.10 + 0.5 * max(0.0, n.z) + 1.6 * pow(max(0.0, dot(n, normalize(vec3(-0.4, -0.4, 0.8)))), 24.0)), 1.0); }',
  }), 6);
  castors.frustumCulled = false;
  scene.add(castors);
  let feet: [number, number][] = [];

  /** How far a place is from a chain of points, and where along it that is */
  const reach = (chain: Float64Array, n: number, x: number, y: number): [number, number] => {
    let best = Infinity, at = 0, run = 0;
    for (let i = 1; i < n; i++) {
      const ax = chain[2 * i - 2], ay = chain[2 * i - 1], dx = chain[2 * i] - ax, dy = chain[2 * i + 1] - ay;
      const l2 = dx * dx + dy * dy, l = Math.sqrt(l2);
      const f = l2 ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0;
      const ex = x - ax - f * dx, ey = y - ay - f * dy, d = ex * ex + ey * ey;
      if (d < best) { best = d; at = run + f * l; }
      run += l;
    }
    return [Math.sqrt(best), at];
  };
  const between = (x: Float64Array, y: Float64Array, v: number) => {
    let i = 1;
    while (i < COLUMNS - 1 && x[i] < v) i++;
    const w = x[i] - x[i - 1];
    return w > 1e-12 ? y[i - 1] + (Math.min(1, Math.max(0, (v - x[i - 1]) / w))) * (y[i] - y[i - 1]) : y[i];
  };

  return {
    uniforms,
    /** Cut the sofa to a shape. `quick` measures against every second point, for a shape that changes as we watch. */
    fit(cut: Cut, quick = false) {
      const { x, lo, hi, base } = cut;
      const p = position.array as Float32Array, e = edge.array as Float32Array;
      for (let i = 0; i < COLUMNS; i++) for (let j = 0; j <= ROWS; j++) {
        const k = (i * (ROWS + 1) + j) * 3, f = (1 - Math.cos((Math.PI * j) / ROWS)) / 2;
        p[k] = x[i];
        p[k + 1] = lo[i] + f * (hi[i] - lo[i]);
      }
      // Once round: along the front, up the right side, back along the back, and down the left side
      const ring: [number, number][] = [];
      for (let i = 0; i < COLUMNS; i++) ring.push([x[i], lo[i]]);
      const last = COLUMNS - 1;
      for (let k = 1; k <= 12; k++) ring.push([x[last], lo[last] + (k / 13) * (hi[last] - lo[last])]);
      for (let i = last; i >= 0; i--) ring.push([x[i], hi[i]]);
      for (let k = 12; k >= 1; k--) ring.push([x[0], lo[0] + (k / 13) * (hi[0] - lo[0])]);
      ring.forEach(([px, py], i) => {
        let [a, b] = [i, i];
        const off = (q: number) => Math.hypot(ring[q][0] - px, ring[q][1] - py);
        for (let k = 0; k < 20 && off(a) < 4e-3; k++) a = (a + around - 1) % around;
        for (let k = 0; k < 20 && off(b) < 4e-3; k++) b = (b + 1) % around;
        const [dx, dy] = [ring[b][0] - ring[a][0], ring[b][1] - ring[a][1]], l = Math.hypot(dx, dy) || 1;
        for (const up of [0, 1]) {
          const k = top + 2 * i + up;
          p[3 * k] = px;
          p[3 * k + 1] = py;
          e.set([dy / l, -dx / l, up, 1], 4 * k);
        }
      });
      position.needsUpdate = edge.needsUpdate = true;

      const stride = quick ? 2 : 1;
      const front = new Float64Array(2 * COLUMNS + 4), back = new Float64Array(2 * COLUMNS + 8);
      let [n, m] = [0, 0], middle = 0;
      for (let i = 0; i < COLUMNS; i = i < last && i + stride > last ? last : i + stride) { front[n++] = x[i]; front[n++] = lo[i]; }
      back[m++] = x[0]; back[m++] = lo[0];
      for (let i = 0; i < COLUMNS; i = i < last && i + stride > last ? last : i + stride) { back[m++] = x[i]; back[m++] = hi[i]; }
      back[m++] = x[last]; back[m++] = lo[last];
      for (let i = 2; i < m; i += 2) middle += Math.hypot(back[i] - back[i - 2], back[i + 1] - back[i - 1]) / 2;
      const low = Math.min(base, lo[0]), high = hi.reduce((a, b) => Math.max(a, b));
      const box = { x: x[0] - MARGIN, y: low - MARGIN, w: x[last] - x[0] + 2 * MARGIN, h: high - low + 2 * MARGIN };
      for (let i = 0; i < ACROSS; i++) {
        const px = box.x + (box.w * (i + 0.5)) / ACROSS;
        const inside = px > x[0] && px < x[last], l = between(x, lo, px), h = between(x, hi, px);
        for (let j = 0; j < DEEP; j++) {
          const py = box.y + (box.h * (j + 0.5)) / DEEP, k = 4 * (j * ACROSS + i);
          const [d, at] = reach(back, m / 2, px, py), [g] = reach(front, n / 2, px, py);
          data[k] = THREE.DataUtils.toHalfFloat(inside && py < h ? d : -d);
          data[k + 1] = THREE.DataUtils.toHalfFloat(py > l ? g : -g);
          // Counted from the middle of the back, so that the channels are even on both sides
          data[k + 2] = THREE.DataUtils.toHalfFloat(at - middle);
        }
      }
      map.needsUpdate = true;
      shared.uBox.value.set(box.x, box.y, 1 / box.w, 1 / box.h);
      uniforms.uBase.value = base;
      const [a, b] = [x[0], x[last]], [l, r] = cut.bite;
      const deepEnough = (v: number) => between(x, hi, v) - between(x, lo, v) > 0.14;
      feet = ([[a + 0.10, 0.032], [b - 0.10, 0.032], [l - 0.06, 0.032], [r + 0.06, 0.032], [(l + r) / 2 - 0.16, 0.032], [(l + r) / 2 + 0.16, 0.032]] as [number, number][])
        .filter(([v]) => deepEnough(v)).map(([v, d]): [number, number] => [v, between(x, lo, v) + d]);
    },
    /** Put the castors under it */
    roll(place: (x: number, y: number) => { x: number; y: number }, shown: boolean) {
      const m = new THREE.Matrix4();
      for (let i = 0; i < 6; i++) {
        const at = shown && feet[i] ? place(...feet[i]) : null;
        m.makeScale(at ? 1 : 0, at ? 1 : 0, at ? 1 : 0).setPosition(at?.x ?? 0, at?.y ?? 0, 0.034);
        castors.setMatrixAt(i, m);
      }
      castors.instanceMatrix.needsUpdate = true;
    },
    show(seen: boolean) { mesh.visible = castors.visible = seen; },
    dispose() { map.dispose(); },
  };
}
