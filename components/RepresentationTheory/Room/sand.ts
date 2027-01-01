import * as THREE from 'three';
import { screenFiller } from '@/components/shared/room/stage';
import { FLAT_VERTEX, PILE_FRAGMENT, PILE_VERTEX, SAND_STEP } from './shaders';

interface Plan {
  /** Plates across and up in the picture that holds them */
  tiles: [number, number];
  /** Grains, as rows of a square picture */
  rows: number;
  /** Points of the vibration along one side of a plate */
  cells: number;
  /** Half the width of a grain */
  grain: number;
  /** Cells along one side of a plate in which grains are counted */
  pile: number;
}

/** Sand on one plate or many. All of it lives on the graphics card. */
export function createSand(renderer: THREE.WebGLRenderer, { tiles, rows, cells, grain, pile }: Plan) {
  const plates = tiles[0] * tiles[1];
  const each = Math.floor((rows * rows) / plates);
  const half = new Uint16Array(tiles[0] * cells * tiles[1] * cells);
  const field = new THREE.DataTexture(half, tiles[0] * cells, tiles[1] * cells, THREE.RedFormat, THREE.HalfFloatType);
  field.minFilter = field.magFilter = THREE.LinearFilter;
  field.needsUpdate = true;
  const state = () => new THREE.WebGLRenderTarget(rows, rows, { count: 2, type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  let now = state(), next = state();
  const heaps = new THREE.WebGLRenderTarget(tiles[0] * pile, tiles[1] * pile, { type: THREE.HalfFloatType, format: THREE.RedFormat, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  const own = {
    uTiles: { value: new THREE.Vector2(...tiles) }, uEach: { value: each }, uA: { value: now.textures[0] }, uB: { value: now.textures[1] }, uField: { value: field }, uCells: { value: cells },
    uDt: { value: 1 / 60 }, uLoud: { value: 0 }, uWave: { value: 0.2 }, uStir: { value: 0 }, uStep: { value: 0 }, uFresh: { value: 1 }, uBroom: { value: new THREE.Vector4(9, 9, 0, 0) },
    uDot: { value: 1 }, uLayer: { value: Math.PI * (grain * pile) ** 2 }, uPile: { value: heaps.texture }, uPileCells: { value: pile }, uLayerHigh: { value: grain * 1.3 },
  };
  const camera = new THREE.Camera();
  const step = screenFiller(new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: FLAT_VERTEX, fragmentShader: SAND_STEP, uniforms: own, depthTest: false, depthWrite: false }));
  const grains = new THREE.BufferGeometry();
  grains.setDrawRange(0, each * plates);
  const dots = new THREE.Points(grains, new THREE.ShaderMaterial({ vertexShader: PILE_VERTEX, fragmentShader: PILE_FRAGMENT, uniforms: own, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }));
  dots.frustumCulled = false;
  const moving = new THREE.Scene(), counting = new THREE.Scene();
  moving.add(step);
  counting.add(dots);

  const paint = (what: THREE.Scene, on: THREE.WebGLRenderTarget) => { renderer.setRenderTarget(on); renderer.render(what, camera); renderer.setRenderTarget(null); };
  const advance = () => {
    own.uA.value = now.textures[0];
    own.uB.value = now.textures[1];
    own.uStep.value++;
    paint(moving, next);
    [now, next] = [next, now];
    own.uFresh.value = 0;
    own.uA.value = now.textures[0];
  };
  /** Count the grains. One layer that covers a cell counts as 1. */
  const count = () => {
    const tint = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
    renderer.setClearColor(0x000000, 0);
    paint(counting, heaps);
    renderer.setClearColor(tint, alpha);
  };
  return {
    each, plates, cells, pile, grains, field,
    heaps: heaps.texture,
    /** The picture that holds the grains changes places at every step, so this has to be read afresh */
    get places() { return now.textures[0]; },
    /** Write how one plate moves, with a typical size of 1 */
    lay(plate: number, values: Float32Array, scale: number) {
      const [x0, y0] = [(plate % tiles[0]) * cells, Math.floor(plate / tiles[0]) * cells];
      const wide = tiles[0] * cells;
      for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) half[(y0 + y) * wide + x0 + x] = THREE.DataUtils.toHalfFloat(values[y * cells + x] * scale);
      field.needsUpdate = true;
    },
    /** `loud` is how hard the plates shake, `wave` half a wavelength as part of the side, `stir` the share of resting grains thrown at once */
    step(dt: number, loud: number, wave: number, stir: number, times = 1) {
      own.uDt.value = dt / times;
      own.uLoud.value = loud;
      own.uWave.value = wave;
      own.uStir.value = stir;
      for (let i = 0; i < times; i++) { advance(); own.uBroom.value.set(9, 9, 0, 0); if (i % 2 === 0) count(); }
    },
    sweep(x: number, y: number, dx: number, dy: number) { own.uBroom.value.set(x, y, dx, dy); },
    dispose() {
      for (const t of [now, next, heaps]) t.dispose();
      field.dispose();
      grains.dispose();
      step.geometry.dispose();
      (step.material as THREE.Material).dispose();
      (dots.material as THREE.Material).dispose();
    },
  };
}
export type Sand = ReturnType<typeof createSand>;
