import * as THREE from 'three';
import type { IntPoly } from '@/lib/schemes/int-poly';
import { drawStrands, LONG, routeOf, turned, TURNING, type Route } from './course';
import { createIsles, largeTexels } from './isles';
import { COLUMN } from './layout';
import { CURRENT } from './shaders';

type Uniforms = Record<string, THREE.IUniform>;
const METALS = [[1.0, 0.655, 0.17], [0.66, 0.78, 0.94], [0.95, 0.36, 0.19]];

/** Gold, silver and copper: an equation each, with the islands that it gilds */
export function createCurrents(scene: THREE.Scene, shared: Uniforms, isles: ReturnType<typeof createIsles>, large: THREE.DataTexture) {
  // A strip, two points wide, for each of three strands
  const at: number[] = [], faces: number[] = [];
  for (let s = 0; s < 3; s++) for (let i = 0; i < LONG; i++) {
    const o = at.length / 3;
    at.push(i, -1, s, i, 1, s);
    if (i < LONG - 1) faces.push(o, o + 1, o + 3, o, o + 3, o + 2);
  }
  const strip = new THREE.BufferGeometry();
  strip.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  strip.setIndex(faces);

  const all = METALS.map((metal, m) => {
    const data = new Float32Array(LONG * 3 * 4), strands = new THREE.DataTexture(data, LONG, 3, THREE.RGBAFormat, THREE.FloatType);
    const uniforms: Uniforms = { ...shared, uStrands: { value: strands }, uMetal: { value: new THREE.Vector3(...metal) }, uShow: { value: m === 0 ? 1 : 0 }, uReach: { value: 1e3 }, uTurn: { value: 1e3 } };
    const mesh = new THREE.Mesh(strip, new THREE.ShaderMaterial({ ...CURRENT, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    mesh.frustumCulled = false;
    mesh.renderOrder = 6 - m;
    scene.add(mesh);
    const gilt = isles.gilt(m + 1, uniforms);
    let from: Route | null = null, to: Route | null = null, since = 1e3, wish = m === 0 ? 1 : 0;
    const paint = () => { drawStrands(data, from!, to!, since); strands.needsUpdate = true; };
    const shores = () => {
      const texels = large.image.data as Float32Array;
      COLUMN.forEach((_, i) => {
        const w = turned(since, i) * uniforms.uShow.value, a = largeTexels(from!, i), b = largeTexels(to!, i);
        const best = a[0] === b[0] && a[1] === b[1] ? b : w > 0.5 ? [b[0], b[1], b[2] * (2 * w - 1), b[3]] : [a[0], a[1], a[2] * (1 - 2 * w), a[3]];
        if (m > 0) best[2] = b[2] * uniforms.uShow.value;
        texels.set(best, (m * COLUMN.length + i) * 4);
      });
      large.needsUpdate = true;
    };
    return {
      get route() { return to!; },
      get shown() { return wish > 0.5; },
      reach(u: number) { uniforms.uReach.value = u; },
      set(f: IntPoly, still: boolean) {
        const next = routeOf(f);
        from = still || !to ? next : to;
        to = next;
        since = from === to ? 1e3 : 0;
        gilt.show(from, to);
        uniforms.uTurn.value = since;
        paint();
        shores();
      },
      dispose() { strands.dispose(); },
      show(on: boolean) { wish = on ? 1 : 0; },
      step(dt: number, calm: boolean) {
        const u = uniforms.uShow, before = u.value as number;
        u.value = calm ? wish : before + Math.sign(wish - before) * Math.min(Math.abs(wish - before), dt / 1.2);
        mesh.visible = u.value > 0.01;
        gilt.visible(mesh.visible);
        if (since < TURNING) { since += dt; if (since >= TURNING) { since = 1e3; from = to; gilt.show(to!, to!); } uniforms.uTurn.value = since; paint(); shores(); } else if (before !== u.value) shores();
      },
    };
  });
  return all;
}
