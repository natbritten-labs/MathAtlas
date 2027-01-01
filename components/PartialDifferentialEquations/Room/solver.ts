import * as THREE from 'three';
import type { Chameleon } from '@/lib/pdes/chameleon';
import { calmState, fateOf } from '@/lib/pdes/patterns';
import { COATS, spacingOn, type Coat } from '@/lib/pdes/skin';
import { CLEAR_FRAGMENT, DAB_FRAGMENT, FLAT_VERTEX, MANY, ROW, START_FRAGMENT, STEP_FRAGMENT } from './shaders';
import type { Law } from './words';

/** Lowest and highest value of the first substance in a grown coat, for its colours */
const REACH: Record<Coat, [number, number]> = { spots: [0.2, 3.0], both: [0.42, 3.0], stripes: [0.5, 2.95], labyrinth: [0.8, 2.65] };
/** Speed of ripples in units of the animal per second, and how fast they die down */
const WAVE = { speed: 0.55, loss: 0.22 };
/** How fast warmth spreads, in square units per second */
const WARMTH = 0.0085;

/** Runs the chosen law on the animal’s skin, with one texel for each point of it */
export function createSolver(renderer: THREE.WebGLRenderer, skin: Chameleon) {
  const n = skin.points.length / 3;
  const rows = Math.ceil(n / ROW);
  const sheet = (data: Float32Array, wide: number, format: THREE.PixelFormat) => {
    const t = new THREE.DataTexture(data, wide, rows, format, THREE.FloatType);
    t.needsUpdate = true;
    return t;
  };
  const four = (three: Float32Array, last: Float32Array) => {
    const out = new Float32Array(ROW * rows * 4);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) out[4 * i + k] = three[3 * i + k]; out[4 * i + 3] = last[i]; }
    return out;
  };
  const near = new Float32Array(ROW * MANY * rows * 2);
  for (let i = 0; i < n; i++) {
    let k = 0;
    for (let j = skin.links.start[i]; j < skin.links.start[i + 1] && k < MANY; j++) if (skin.links.weight[j] > 0) near.set([skin.links.near[j], skin.links.weight[j]], 2 * (i * MANY + k++));
  }
  const place = sheet(four(skin.points, skin.open), ROW, THREE.RGBAFormat);
  const way = sheet(four(skin.normals, skin.away), ROW, THREE.RGBAFormat);
  const beside = sheet(near, ROW * MANY, THREE.RGFormat);
  const made = () => new THREE.WebGLRenderTarget(ROW, rows, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  let [now, next] = [made(), made()];

  const material = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: FLAT_VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false });
  const state = { value: now.texture };
  const step = material(STEP_FRAGMENT, { uState: state, uNear: { value: beside }, uLaw: { value: 0 }, uStep: { value: 0 }, uMix: { value: new THREE.Vector4() }, uWave: { value: new THREE.Vector2(WAVE.speed ** 2, WAVE.loss) } });
  const dab = material(DAB_FRAGMENT, { uState: state, uPlace: { value: place }, uWay: { value: way }, uSpot: { value: new THREE.Vector4() }, uFacing: { value: new THREE.Vector3() }, uGive: { value: new THREE.Vector4() }, uWipe: { value: new THREE.Vector3() } });
  const start = material(START_FRAGMENT, { uWay: { value: way }, uCalm: { value: new THREE.Vector2() }, uSeed: { value: 0 }, uLean: { value: 2 }, uStrong: { value: 0.4 } });
  /** Warmth and waves begin from nothing. The two substances stay as they are. */
  const clear = material(CLEAR_FRAGMENT, { uState: state });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const mesh = new THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>(geometry, step);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  const camera = new THREE.Camera();
  const pass = (m: THREE.ShaderMaterial) => {
    mesh.material = m;
    state.value = now.texture;
    renderer.setRenderTarget(next);
    renderer.render(scene, camera);
    [now, next] = [next, now];
    state.value = now.texture;
  };

  let coat: Coat = 'both';
  let size = 0.27;
  let fate = fateOf(COATS[coat]);
  let law: Law = 'pattern';
  let owed = 0;
  /** What one unit of length of the mixture is on the animal, so that the fastest-growing ripple is `size` long */
  const unit = () => (size * fate.k) / (2 * Math.PI);
  const longest = () => {
    if (law === 'heat') return 1.8 / skin.links.stiffest;
    if (law === 'wave') return 1.5 / (WAVE.speed * Math.sqrt(skin.links.stiffest));
    return Math.min(0.02, 1.8 / (COATS[coat].d * unit() ** 2 * skin.links.stiffest));
  };
  const apply = () => {
    const mix = COATS[coat];
    step.uniforms.uMix.value.set(mix.a, mix.b, mix.d, unit() ** 2);
    step.uniforms.uLaw.value = { pattern: 0, heat: 1, wave: 2 }[law];
    step.uniforms.uStep.value = longest();
    const [u, v] = calmState(mix);
    start.uniforms.uCalm.value.set(u, v);
    dab.uniforms.uWipe.value.set(u, v, 0);
    owed = 0;
  };
  apply();

  const held = new Float32Array(ROW * rows * 4);
  let reading = false;
  return {
    place, way, state, rows,
    get coat() { return coat; },
    get size() { return size; },
    get law() { return law; },
    /** For the colours: calm, one over the rise to a crest and one over the fall to a trough */
    get levels(): [number, number, number] { const [u] = calmState(COATS[coat]); const [lo, hi] = REACH[coat]; return [u, 1 / (hi - u), 1 / (u - lo)]; },
    set(to: { law?: Law; coat?: Coat; size?: number }) {
      if (to.coat && to.coat !== coat) { coat = to.coat; fate = fateOf(COATS[coat]); }
      if (to.size) size = to.size;
      if (to.law && to.law !== law) {
        law = to.law;
        pass(clear);
      }
      apply();
    },
    /** Plain skin. `lean` is how quickly the unevenness fades with the distance from the eye. */
    begin(seed: number, lean: number, strong: number) {
      start.uniforms.uSeed.value = seed;
      start.uniforms.uLean.value = lean;
      start.uniforms.uStrong.value = strong;
      pass(start);
    },
    /** Lets the law run for a while, in the mixture’s own time or in seconds, and in no more than `most` steps */
    run(time: number, most: number) {
      const dt = step.uniforms.uStep.value as number;
      owed = Math.min(owed + (law === 'heat' ? time * WARMTH : time) / dt, most);
      for (; owed >= 1; owed--) pass(step);
    },
    dab(at: THREE.Vector3, facing: THREE.Vector3, reach: number, give: [number, number, number, number], wipe: number) {
      dab.uniforms.uSpot.value.set(at.x, at.y, at.z, reach);
      dab.uniforms.uFacing.value.copy(facing);
      dab.uniforms.uGive.value.set(...give);
      dab.uniforms.uWipe.value.z = wipe;
      pass(dab);
    },
    /** How far apart the crests stand on the skin right now, or null while hardly any have grown */
    async measure(): Promise<number | null> {
      if (reading) return null;
      reading = true;
      await renderer.readRenderTargetPixelsAsync(now, 0, 0, ROW, rows, held);
      reading = false;
      const u = Float32Array.from({ length: n }, (_, i) => held[4 * i]);
      const [calm] = calmState(COATS[coat]);
      let grown = 0;
      for (const x of u) grown += Math.abs(x - calm) / n;
      return grown < 0.25 * (REACH[coat][1] - calm) * 0.8 ? null : spacingOn(skin.links, u);
    },
    dispose() {
      for (const t of [now, next, place, way, beside]) t.dispose();
      for (const m of [step, dab, start, clear]) m.dispose();
      geometry.dispose();
    },
  };
}
