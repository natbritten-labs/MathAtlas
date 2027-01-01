import * as THREE from 'three';
import { screenFiller } from '@/components/shared/room/stage';
import { across, type Ring, type Vec3 } from '@/lib/navier-stokes/rings';
import { AROUND, DRIFT_FRAGMENT, OUT, PUFF_FRAGMENT, SHEET_FRAGMENT, SHEET_VERTEX, SIDE } from './dyeShaders';
import { FLAT_VERTEX } from './waterShaders';
import type { Water } from './water';

export const BODIES = 6;
const MOST_SHEETS = 24;

/** Dye in the water: bodies of thin sheets, whose points are carried by the flow */
export function createDye(renderer: THREE.WebGLRenderer, perBody: number) {
  const sheets = BODIES * perBody;
  const make = () => new THREE.WebGLRenderTarget(AROUND * SIDE, (OUT * sheets) / SIDE, {
    type: THREE.FloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
  });
  let a = make();
  let b = make();
  const brush = (fragmentShader: string, uniforms: Record<string, { value: unknown }>) => new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: FLAT_VERTEX, fragmentShader, depthTest: false, depthWrite: false, uniforms: { uPlace: { value: null }, ...uniforms },
  });
  const ideal = [new THREE.Vector4(), new THREE.Vector4()];
  const drift = brush(DRIFT_FRAGMENT, { uCells: { value: new THREE.Vector3() }, uColumns: { value: 1 }, uCell: { value: 1 }, uMirror: { value: false }, uFlow: { value: null }, uDt: { value: 0 }, uInBox: { value: 0 }, uRing: { value: ideal } });
  const puff = brush(PUFF_FRAGMENT, {
    uBody: { value: 0 }, uSheets: { value: perBody }, uSize: { value: new THREE.Vector3() }, uHeart: { value: 9 }, uTube: { value: 0.8 }, uTubes: { value: 0 }, uSkirt: { value: false },
    uCentre: { value: new THREE.Vector3() }, uAxis: { value: new THREE.Vector3() }, uSide: { value: new THREE.Vector3() }, uOther: { value: new THREE.Vector3() },
  });
  const skirts: boolean[] = [];
  const scene = new THREE.Scene();
  const page = screenFiller(drift);
  scene.add(page);
  const eye = new THREE.Camera();

  const index = new Uint32Array((OUT - 1) * AROUND * 6);
  for (let j = 0, k = 0; j < OUT - 1; j++) for (let i = 0; i < AROUND; i++) {
    const [p, q] = [j * AROUND + i, j * AROUND + ((i + 1) % AROUND)];
    for (const v of [p, q, p + AROUND, q, q + AROUND, p + AROUND]) index[k++] = v;
  }
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.instanceCount = sheets;
  const inks = Array.from({ length: MOST_SHEETS }, () => new THREE.Vector2());
  const material = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: SHEET_VERTEX, fragmentShader: SHEET_FRAGMENT, side: THREE.DoubleSide, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true,
    uniforms: { uPlace: { value: a.texture }, uInk: { value: inks }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uMiddle: { value: 10 }, uCrown: { value: true } },
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;

  const paint = (with_: THREE.ShaderMaterial) => {
    with_.uniforms.uPlace.value = a.texture;
    page.material = with_;
    renderer.setRenderTarget(b);
    renderer.render(scene, eye);
    renderer.setRenderTarget(null);
    [a, b] = [b, a];
    material.uniforms.uPlace.value = a.texture;
  };

  return {
    mesh,
    look: material.uniforms,
    /** Put a puff of dye in the place where a ring begins. `tubes` and `skirt` say which sheets it is made of. */
    puff(body: number, centre: Vec3, axis: Vec3, { radius, tubes, skirt }: { radius: number; tubes: number; skirt: boolean }) {
      const u = puff.uniforms;
      const [side, other] = across(axis);
      u.uBody.value = body;
      u.uCentre.value.set(...centre);
      u.uAxis.value.set(...axis);
      u.uSide.value.set(...side);
      u.uOther.value.set(...other);
      u.uSize.value.set(radius, 0.34, 0.17);
      u.uTubes.value = tubes;
      u.uSkirt.value = skirts[body] = skirt;
      paint(puff);
    },
    /** Crimson and blue, for one body, and how much of its wisp is still to be seen */
    ink(body: number, crimson: number, blue: number, wisp: number) {
      for (let s = 0; s < perBody; s++) inks[body * perBody + s].set(crimson, blue).multiplyScalar((4 / perBody) * (skirts[body] && s === perBody - 1 ? wisp : 1));
    },
    /** Carry the dye along, with the water in the box or with ideal rings */
    drift(dt: number, water: Water, rings: readonly Ring[] | null) {
      const u = drift.uniforms;
      for (const k of ['uCells', 'uColumns', 'uCell', 'uMirror'] as const) u[k].value = water.where[k].value;
      u.uFlow.value = water.flow;
      u.uDt.value = dt;
      u.uInBox.value = rings ? 0 : 1;
      if (rings) ideal.forEach((v, i) => { const r = rings[i]; if (r) v.set(r.x, r.radius, r.circulation, r.core); else v.set(0, 1, 0, 1); });
      paint(drift);
    },
    dispose() {
      [a, b, drift, puff, material, page.geometry, geometry].forEach((t) => t.dispose());
    },
  };
}
