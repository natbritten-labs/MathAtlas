import * as THREE from 'three';
import { formatPoly } from '@/lib/schemes/poly-mod-p';
import { largerIslands, numberOf } from '@/lib/schemes/chart';
import type { Route } from './course';
import { COLUMN, CROWDED, RAISED, spotOf } from './layout';
import type { createAtlas } from './lettering';
import { ISLAND } from './shaders';

type Uniforms = Record<string, THREE.IUniform>;
const part = (x: number) => x - Math.floor(x);
/** The same number as in the shader, so that an island and its shore agree */
const seedOf = (p: number, k: number) => part(p * 0.3719 + k * 0.618 + 0.13);
const seedFor = (p: number, degree: number, place: number, height: number) => (degree > 1 && p <= CROWDED ? seedOf(p + 0.37 * (place + 1), height) : seedOf(p, height));

const CLOSE = [0.34, 0.52, 0.56, 0.62, 0.68, 0.72, 0.76, 0.81, 0.86, 0.89, 0.92, 0.95, 0.98, 1.0], PLAIN = [0.6, 0.84, 0.93, 1.0];
/** A round mesh, from the middle out */
function disc(rings: number[], around: number) {
  const at = [0, 0, 0], faces: number[] = [];
  rings.forEach((r, i) => {
    for (let j = 0; j < around; j++) {
      const a = (2 * Math.PI * j) / around, here = 1 + i * around + j, next = 1 + i * around + ((j + 1) % around);
      at.push(Math.cos(a) * r, Math.sin(a) * r, 0);
      if (i === 0) faces.push(0, here, next); else faces.push(here - around, here, next, here - around, next, next - around);
    }
  });
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(faces);
  return g;
}

interface Isle { place: number[]; kind: number[]; going: number }

export function createIsles(scene: THREE.Scene, shared: Uniforms, atlas: ReturnType<typeof createAtlas>) {
  const build = (all: Isle[], near: boolean, uniforms: Uniforms, room = all.length) => {
    const g = near ? disc(CLOSE, 64) : disc(PLAIN, 14);
    const place = new THREE.InstancedBufferAttribute(new Float32Array(room * 4), 4), kind = new THREE.InstancedBufferAttribute(new Float32Array(room * 4), 4), going = new THREE.InstancedBufferAttribute(new Float32Array(room), 1);
    g.setAttribute('aPlace', place).setAttribute('aKind', kind).setAttribute('aGoing', going);
    const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...ISLAND, uniforms }));
    mesh.frustumCulled = false;
    scene.add(mesh);
    const fill = (isles: Isle[]) => {
      isles.forEach((l, i) => { place.set(l.place, i * 4); kind.set(l.kind, i * 4); going.set([l.going], i); });
      place.needsUpdate = kind.needsUpdate = going.needsUpdate = true;
      g.instanceCount = isles.length;
    };
    fill(all);
    return { mesh, fill };
  };
  const plain: Uniforms = { ...shared, uTurn: { value: 0 }, uShow: { value: 1 }, uReach: { value: 1e3 } };
  const close: Isle[] = [], far: Isle[] = [];
  for (const c of COLUMN) {
    if (c.p > RAISED) break;
    const into = c.p <= 31 ? close : far;
    for (let k = -Math.floor((c.p - 1) / 2); k <= Math.floor(c.p / 2); k++) {
      into.push({ place: [c.u, k * c.step, c.small, seedOf(c.p, k)], kind: [1, c.p <= 31 ? atlas.cell(`n${(k + c.p) % c.p}`) : -1, 0, c.index], going: 0 });
    }
    if (c.p <= CROWDED) for (const l of largerIslands(c.p)) {
      const s = spotOf(c, l);
      close.push({ place: [s.u, s.v, s.r, seedFor(c.p, 2, l.place, l.height)], kind: [2, atlas.cell(formatPoly(l.g, { signed: true, p: c.p })), 0, c.index], going: 0 });
    }
  }
  build(close, true, plain);
  build(far, false, plain);

  /** Gilded islands for one equation, laid over the plain ones */
  const gilt = (metal: number, uniforms: Uniforms) => {
    const near = build([], true, uniforms, 160), rest = build([], false, uniforms, 2000);
    const gather = (r: Route, going: number, a: Isle[], b: Isle[]) => r.found.forEach((all, i) => all.forEach((l, j) => {
      const c = COLUMN[i], s = r.spots[i][j];
      const label = l.degree > 1 ? (c.p <= CROWDED ? atlas.cell(formatPoly(l.g, { signed: true, p: c.p })) : -1) : c.p <= 31 ? atlas.cell(`n${numberOf(l, c.p)}`) : -1;
      (i < 22 ? a : b).push({ place: [s.u, s.v, s.r, seedFor(c.p, l.degree, l.place, l.height)], kind: [l.degree, label, metal, i], going });
    }));
    return {
      show(from: Route, to: Route) {
        const a: Isle[] = [], b: Isle[] = [];
        if (from !== to) gather(from, 1, a, b);
        gather(to, 0, a, b);
        near.fill(a);
        rest.fill(b);
      },
      visible(on: boolean) { near.mesh.visible = rest.mesh.visible = on; },
    };
  };
  return { gilt };
}

/** One texel for each column, for the larger island that an equation touches there */
export function largeTexels(r: Route, i: number): [number, number, number, number] {
  const j = r.found[i].findIndex((l) => l.degree > 1);
  if (j < 0) return [0, 0, 0, 0];
  const l = r.found[i][j], s = r.spots[i][j];
  return [s.u, s.v, s.r, seedFor(COLUMN[i].p, l.degree, l.place, l.height)];
}
