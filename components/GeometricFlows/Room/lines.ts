import * as THREE from 'three';
import { curvatures, type Flow } from '@/lib/geometric-flows/agate';
import { LIGHT_FRAGMENT, LIGHT_VERTEX } from './shaders';

/** The line of a flow at any moment, between the ones that were kept */
export function momentOf(flow: Flow, time: number) {
  const { times, count } = flow;
  let [a, b] = [0, times.length - 1];
  while (b - a > 1) { const m = (a + b) >> 1; if (times[m] <= time) a = m; else b = m; }
  const f = Math.min(1, Math.max(0, (time - times[a]) / (times[b] - times[a])));
  const mix = (v: ArrayLike<number>) => v[a] + (v[b] - v[a]) * f;
  return {
    line: Float32Array.from({ length: 2 * count }, (_, i) => flow.lines[a * 2 * count + i] * (1 - f) + flow.lines[b * 2 * count + i] * f),
    length: mix(flow.lengths), area: mix(flow.areas), bends: flow.bends[f < 0.5 ? a : b],
  };
}

const MOST_ARROWS = 130;

/** The living line and the arrows of its speed, as light on the face of the stone */
export function createLines(count: number, height: number) {
  const material = (needle: number, ink: THREE.Vector3) => new THREE.ShaderMaterial({
    vertexShader: LIGHT_VERTEX, fragmentShader: LIGHT_FRAGMENT, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uInk: { value: ink }, uShow: { value: 0 }, uDrawn: { value: 2 }, uNeedle: { value: needle } },
  });
  const ribbon = (many: number, index: number[], m: THREE.ShaderMaterial) => {
    const g = new THREE.BufferGeometry();
    for (const name of ['position', 'across']) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(many * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(index);
    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    return { mesh, place: g.attributes.position as THREE.BufferAttribute, across: g.attributes.across as THREE.BufferAttribute, uniforms: m.uniforms };
  };
  const line = ribbon(2 * (count + 1), Array.from({ length: count }, (_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2]).flat(), material(0, new THREE.Vector3(1.25, 1.0, 0.68)));
  const needles = ribbon(3 * MOST_ARROWS, Array.from({ length: 3 * MOST_ARROWS }, (_, i) => i), material(1, new THREE.Vector3(1.25, 0.66, 0.24)));
  const upload = (r: typeof line) => { r.place.needsUpdate = true; r.across.needsUpdate = true; };
  return {
    meshes: [line.mesh, needles.mesh],
    /** `wide`: half the width, in units of the line. `points` may be fewer than all, for a line being drawn. */
    lay(p: ArrayLike<number>, wide: number, closed = true) {
      const n = p.length / 2;
      for (let i = 0; i <= count; i++) {
        const k = closed ? i % n : Math.min(i, n - 1);
        const a = closed ? (k + n - 1) % n : Math.max(k - 1, 0);
        const b = closed ? (k + 1) % n : Math.min(k + 1, n - 1);
        const [dx, dy] = [p[2 * b] - p[2 * a], p[2 * b + 1] - p[2 * a + 1]];
        const long = Math.hypot(dx, dy) || 1;
        for (const s of [-1, 1]) {
          const v = 2 * i + (s + 1) / 2;
          line.place.setXYZ(v, p[2 * k] + (s * wide * dy) / long, p[2 * k + 1] - (s * wide * dx) / long, height);
          line.across.setXYZ(v, s, i / count, 1);
        }
      }
      upload(line);
    },
    /** One needle at every few points, pointing the way that the place moves. `grown`: how far they are out. */
    point(p: ArrayLike<number>, grown: number) {
      const n = p.length / 2;
      const k = curvatures(p);
      const step = Math.ceil(n / MOST_ARROWS);
      for (let m = 0; m < MOST_ARROWS; m++) {
        const i = m * step;
        const on = i < n;
        const j = on ? i : 0;
        const [a, b] = [(j + n - 1) % n, (j + 1) % n];
        const [dx, dy] = [p[2 * b] - p[2 * a], p[2 * b + 1] - p[2 * a + 1]];
        const long = Math.hypot(dx, dy) || 1;
        const [tx, ty] = [dx / long, dy / long];
        // Longer means faster, but the longest are held back to fit
        const far = on ? (0.36 * k[j] * grown) / (Math.abs(k[j]) + 4) : 0;
        const w = 0.013;
        const [x, y] = [p[2 * j], p[2 * j + 1]];
        needles.place.setXYZ(3 * m, x - w * tx, y - w * ty, height);
        needles.place.setXYZ(3 * m + 1, x + w * tx, y + w * ty, height);
        needles.place.setXYZ(3 * m + 2, x - far * ty, y + far * tx, height);
        for (let c = 0; c < 3; c++) needles.across.setXYZ(3 * m + c, c === 0 ? -1 : c === 1 ? 1 : 0, 0, c === 2 ? 1 : 0.35);
      }
      upload(needles);
    },
    show(seen: number, arrows: number, drawn: number) {
      line.uniforms.uShow.value = seen;
      line.uniforms.uDrawn.value = drawn;
      needles.uniforms.uShow.value = arrows;
      line.mesh.visible = seen > 0.003;
      needles.mesh.visible = arrows > 0.003;
    },
  };
}
