import * as THREE from 'three';
import { embed, loopFromPoints, shortenStep, type SurfaceLoop } from '@/lib/poincare/loops';
import { THREAD_FRAGMENT, THREAD_VERTEX } from './shaders';

const AROUND = 180;
const SIDES = 7;

/** A closed loop of thread, thin and round, laid along given points */
export function createThread(sun: THREE.Vector3) {
  const [place, out] = [0, 1].map(() => new THREE.BufferAttribute(new Float32Array(3 * AROUND * SIDES), 3).setUsage(THREE.DynamicDrawUsage));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', place);
  geometry.setAttribute('aOut', out);
  geometry.setAttribute('aAlong', new THREE.Float32BufferAttribute(Array.from({ length: AROUND * SIDES }, (_, i) => Math.floor(i / SIDES) / AROUND), 1));
  const index: number[] = [];
  for (let i = 0; i < AROUND; i++) for (let k = 0; k < SIDES; k++) {
    const [a, b] = [i * SIDES, ((i + 1) % AROUND) * SIDES];
    const j = (k + 1) % SIDES;
    index.push(a + k, a + j, b + k, b + k, a + j, b + j);
  }
  geometry.setIndex(index);
  const uSeen = { value: 0 };
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader: THREAD_VERTEX, fragmentShader: THREAD_FRAGMENT, uniforms: { uSeen, uSun: { value: sun } }, side: THREE.DoubleSide }));
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  const [p, before, after, along, up, side] = Array.from({ length: 6 }, () => new THREE.Vector3());
  return {
    mesh,
    /** `point(i / n, p, up)` gives a place on the surface and the way out of it */
    lay(seen: number, thick: number, point: (share: number, at: THREE.Vector3, up: THREE.Vector3) => void) {
      uSeen.value = seen;
      mesh.visible = seen > 0.01;
      if (!mesh.visible) return;
      for (let i = 0; i < AROUND; i++) {
        point(((i + AROUND - 1) % AROUND) / AROUND, before, up);
        point(((i + 1) % AROUND) / AROUND, after, up);
        point(i / AROUND, p, up);
        along.subVectors(after, before).normalize();
        side.crossVectors(along, up).normalize();
        p.addScaledVector(up, thick * 0.8);
        for (let k = 0; k < SIDES; k++) {
          const a = (2 * Math.PI * k) / SIDES;
          const [x, y, z] = [0, 1, 2].map((c) => Math.cos(a) * up.getComponent(c) + Math.sin(a) * side.getComponent(c));
          out.setXYZ(i * SIDES + k, x, y, z);
          place.setXYZ(i * SIDES + k, p.x + thick * x, p.y + thick * y, p.z + thick * z);
        }
      }
      place.needsUpdate = out.needsUpdate = true;
    },
  };
}

/** The ring, with a loop through its hole that is pulled as tight as it will go */
export const RING = { wide: 0.4, thick: 0.135 };
export function createCaught() {
  const surface = { kind: 'torus', R: RING.wide, r: RING.thick } as const;
  let loop: SurfaceLoop | null = null;
  let turn = 0;
  return {
    throwOn() {
      turn += 1.9;
      loop = loopFromPoints(surface, Array.from({ length: 72 }, (_, i) => {
        const v = (2 * Math.PI * i) / 72;
        return [-0.9 + turn + 0.62 * Math.sin(v + 0.6) + 0.2 * Math.sin(3 * v), v];
      }), 0.028);
    },
    pull() { if (loop) loop = shortenStep(loop, { spacing: 0.028, alpha: 0.5 }).loop; },
    get on() { return loop !== null; },
    point(share: number, at: THREE.Vector3, up: THREE.Vector3) {
      const { points, winding } = loop!;
      const u = share * points.length;
      const i = Math.floor(u);
      const a = points[i];
      const b = i + 1 < points.length ? points[i + 1] : [points[0][0] + 2 * Math.PI * winding[0], points[0][1] + 2 * Math.PI * winding[1]];
      const mix = [a[0] + (u - i) * (b[0] - a[0]), a[1] + (u - i) * (b[1] - a[1])];
      at.fromArray(embed(surface, mix));
      up.set(Math.cos(mix[1]) * Math.cos(mix[0]), Math.cos(mix[1]) * Math.sin(mix[0]), Math.sin(mix[1]));
    },
  };
}
