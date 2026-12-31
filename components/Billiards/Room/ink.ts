import * as THREE from 'three';
import { screenFiller } from '@/components/shared/room/stage';
import type { Vec } from '@/lib/billiards/table';
import { FADE_FRAGMENT, LAY_FRAGMENT, LAY_VERTEX, SHEET } from './shaders';

/** How far the ball runs while its light falls to 1/e: the part that shows its age, and the part that lasts */
const FADING = { young: 130, old: 900 };
const ROOM = 1024;

/** One flat piece, −1 to 1 across and 0 to 1 along, to be repeated for every stroke */
export function strip(): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.instanceCount = 0;
  return g;
}

/**
 * The sheet on which light gathers. Every piece of path adds the same light
 * per length, as it would on film, so a place grows bright only because
 * strokes crowd together there.
 */
export function createSheet(renderer: THREE.WebGLRenderer, width: number) {
  const height = Math.round((width * SHEET.y) / SHEET.x);
  const target = new THREE.WebGLRenderTarget(width, height, {
    type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
  });
  target.texture.anisotropy = 8;
  const shape = strip();
  const ends = new THREE.InstancedBufferAttribute(new Float32Array(ROOM * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const inks = new THREE.InstancedBufferAttribute(new Float32Array(ROOM), 1).setUsage(THREE.DynamicDrawUsage);
  shape.setAttribute('aEnds', ends);
  shape.setAttribute('aInk', inks);
  const add = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor } as const;
  const pen = new THREE.Mesh(shape, new THREE.ShaderMaterial({
    vertexShader: LAY_VERTEX, fragmentShader: LAY_FRAGMENT, side: THREE.DoubleSide, ...add, uniforms: { uHalf: { value: (2.6 * SHEET.x * 2) / width } },
  }));
  pen.frustumCulled = false;
  const keep = new THREE.Vector4(1, 1, 1, 1);
  const fade = screenFiller(new THREE.ShaderMaterial({
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FADE_FRAGMENT, uniforms: { uKeep: { value: keep } }, ...add,
    blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.SrcAlphaFactor,
  }));
  const [desk, eraser] = [new THREE.Scene(), new THREE.Scene()];
  desk.add(pen);
  eraser.add(fade);
  const eye = new THREE.Camera();
  const paint = (scene: THREE.Scene, mips: boolean) => {
    target.texture.generateMipmaps = mips;
    const clears = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setRenderTarget(target);
    renderer.render(scene, eye);
    renderer.setRenderTarget(null);
    renderer.autoClear = clears;
    target.texture.generateMipmaps = true;
  };
  let count = 0;
  let owed = 0;     // running not yet paid for in fading
  let wiped = 1;    // and wiping not yet done
  let light = 0;    // all the light on the sheet, as a length of path
  const flush = (mips: boolean) => {
    shape.instanceCount = count;
    ends.needsUpdate = inks.needsUpdate = true;
    paint(desk, mips);
    count = 0;
  };
  return {
    texture: target.texture,
    get light() { return light; },
    lay(p: Vec, q: Vec, ink: number) {
      if (count === ROOM) flush(false);
      ends.setXYZW(count, p.x, p.y, q.x, q.y);
      inks.setX(count++, ink);
      light += Math.hypot(q.x - p.x, q.y - p.y);
    },
    /** Let the light grow older by a distance run */
    age(distance: number) { owed += distance; light *= Math.exp(-distance / FADING.old); },
    wipe(share: number) { wiped *= share; light *= share; },
    /** Work off what is owed. Small fadings are saved up, because half-precision numbers would round them away. */
    develop() {
      const young = Math.exp(-owed / FADING.young) * wiped;
      const old = Math.exp(-owed / FADING.old) * wiped;
      if (young < 0.95) {
        keep.set(young, old, young, old);
        owed = 0;
        wiped = 1;
        paint(eraser, !count);
      }
      if (count) flush(true);
    },
    clear() {
      renderer.setRenderTarget(target);
      renderer.setClearColor(0x000000, 0);
      renderer.clear(true, false, false);
      renderer.setRenderTarget(null);
      count = owed = light = 0;
      wiped = 1;
    },
    dispose() {
      target.dispose();
      shape.dispose();
      (pen.material as THREE.Material).dispose();
      fade.geometry.dispose();
      (fade.material as THREE.Material).dispose();
    },
  };
}
