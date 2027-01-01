import * as THREE from 'three';
import { PIVOT, SLIVERS } from '@/lib/kakeya/fan';
import { type Needle } from '@/lib/kakeya/needle';
import {
  BLADE_VERTEX, DYE_FRAGMENT, FLAT_VERTEX, LEAF_FRAGMENT, SILK_FRAGMENT, TRACE_FRAGMENT, TRACE_VERTEX,
} from './shaders';

/** Steps in a whole turn of the needle’s trace */
const STEPS = 720;
/** Numbers kept for each piece of silk, in each of its two attributes */
const EACH = 4;

const layer = (width: number, height: number, options: THREE.RenderTargetOptions = {}) => new THREE.WebGLRenderTarget(width, height, {
  type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, ...options,
});

/** The pictures worked out before the view: the ground (once), the silk as the camera sees it, and what the needle swept */
export function createSilk(renderer: THREE.WebGLRenderer, small: boolean, camera: Record<string, THREE.IUniform>) {
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const clearer = new THREE.Color();
  const draw = (scene: THREE.Scene, target: THREE.WebGLRenderTarget) => {
    const [before, clear] = [renderer.getRenderTarget(), renderer.getClearAlpha()];
    renderer.getClearColor(clearer);
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, flat);
    renderer.setRenderTarget(before);
    renderer.setClearColor(clearer, clear);
  };

  const ground = layer(small ? 1536 : 2560, small ? 1536 : 2560, { anisotropy: 4, wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping });
  {
    const scene = new THREE.Scene();
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      vertexShader: FLAT_VERTEX, fragmentShader: LEAF_FRAGMENT, blending: THREE.NoBlending, depthTest: false, depthWrite: false,
    }));
    scene.add(sheet);
    draw(scene, ground);
    sheet.geometry.dispose();
    sheet.material.dispose();
  }

  const cloth = layer(4, 4);
  const dye = layer(4, 4);
  const quad = new THREE.PlaneGeometry(1, 1).translate(0.5, 0.5, 0);
  const strips = new THREE.InstancedBufferGeometry();
  strips.index = quad.index;
  strips.setAttribute('position', quad.attributes.position);
  const [pieces, looks] = [0, 1].map(() => new THREE.InstancedBufferAttribute(new Float32Array(2 * EACH * SLIVERS), EACH).setUsage(THREE.DynamicDrawUsage));
  strips.setAttribute('aPiece', pieces);
  strips.setAttribute('aLook', looks);
  const uniforms = {
    ...camera, uWidth: { value: 2 / SLIVERS }, uOpen: { value: 1 }, uSecond: { value: new THREE.Vector3(Math.PI / 2, 0, 1) }, uPivot: { value: new THREE.Vector2(...PIVOT) },
    uPixel: { value: 0.002 }, uSkirt: { value: 0.03 }, uGauze: { value: 0.8 },
  };
  const side = { side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true };
  const over = new THREE.ShaderMaterial({
    vertexShader: BLADE_VERTEX, fragmentShader: SILK_FRAGMENT, uniforms, ...side,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const sum = new THREE.ShaderMaterial({
    vertexShader: BLADE_VERTEX, fragmentShader: DYE_FRAGMENT, uniforms, ...side,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  });
  const silkScene = new THREE.Scene();
  const mesh = new THREE.Mesh(strips, over);
  mesh.frustumCulled = false;
  silkScene.add(mesh);

  const swept = layer(1024, 1024, { samples: 4 });
  const traceScene = new THREE.Scene();
  const ink = new THREE.ShaderMaterial({
    vertexShader: TRACE_VERTEX, fragmentShader: TRACE_FRAGMENT, ...side,
    blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  });
  const trace = new THREE.Mesh(new THREE.BufferGeometry(), ink);
  trace.frustumCulled = false;
  traceScene.add(trace);
  /** Between two moments the needle passes over the quadrilateral of its ends: all four triangles of it, as its sides may cross */
  const ribbon = (at: (angle: number) => Needle) => {
    const points = new Float32Array(3 * 2 * (STEPS + 1)), times = new Float32Array(2 * (STEPS + 1));
    const index: number[] = [];
    for (let i = 0; i <= STEPS; i++) {
      const time = (2 * Math.PI * i) / STEPS;
      at(time).forEach(([x, y], e) => { points.set([x, y, 0], 3 * (2 * i + e)); times[2 * i + e] = time; });
      if (i < STEPS) { const [a, b, c, d] = [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 3]; index.push(a, b, c, a, b, d, a, c, d, b, c, d); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(points, 3));
    g.setAttribute('aTime', new THREE.BufferAttribute(times, 1));
    g.setIndex(index);
    return g;
  };
  const ribbons: THREE.BufferGeometry[] = [];

  return {
    cloth: cloth.texture, dye: dye.texture, trace: swept.texture, ground: ground.texture, uniforms,
    pieces: pieces.array as Float32Array, looks: looks.array as Float32Array,
    size(width: number, height: number) {
      cloth.setSize(width, height);
      dye.setSize(Math.ceil(width / 2), Math.ceil(height / 2));
    },
    /** Draw the first `count` pieces as the camera sees them */
    draw(count: number) {
      strips.instanceCount = count;
      pieces.needsUpdate = looks.needsUpdate = true;
      mesh.material = over;
      draw(silkScene, cloth);
      mesh.material = sum;
      draw(silkScene, dye);
    },
    /** Get ready to trace a way of turning: `at` gives the needle at each angle of a whole turn */
    prepare: (at: (angle: number) => Needle) => ribbons.push(ribbon(at)) - 1,
    /** Mark everything swept between two angles, at most half a turn apart, the first of them within the first half turn */
    sweep(which: number, from: number, to: number) {
      const [a, b] = [from, to].map((x) => Math.round((x / (2 * Math.PI)) * STEPS));
      trace.geometry = ribbons[which];
      trace.geometry.setDrawRange(12 * a, 12 * (b - a));
      draw(traceScene, swept);
    },
    dispose() {
      for (const t of [ground, cloth, dye, swept]) t.dispose();
      for (const g of [quad, strips, ...ribbons]) g.dispose();
      for (const m of [over, sum, ink]) m.dispose();
    },
  };
}
