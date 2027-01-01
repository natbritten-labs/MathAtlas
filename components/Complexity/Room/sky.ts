import * as THREE from 'three';
import { screenFiller } from '@/components/shared/room/stage';
import { CLOUD_FRAGMENT, NOISE_FRAGMENT, QUAD_VERTEX } from './shaders';

const CUBE = 64;
/** Where the storm ends on the left and the evening sky begins, in radians from the middle */
export const GAP = { small: -0.13, large: -0.265 };
/** Seconds between two pictures of the clouds, which melt into each other */
const TURN = 9;

/**
 * Pictures of the storm clouds. One is painted in small pieces while the last two are shown, melting
 * into each other, so that the clouds can be thick and lit from all sides and still cost little.
 */
export function createSky(renderer: THREE.WebGLRenderer, small: boolean, calm: boolean) {
  const [across, up] = small ? [1536, 768] : [2560, 1100];
  const tiles = small ? 48 : 110;
  const camera = new THREE.Camera();
  const scene = new THREE.Scene();

  const cube = new THREE.WebGL3DRenderTarget(CUBE, CUBE, CUBE, { depthBuffer: false });
  Object.assign(cube.texture, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const slice = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: QUAD_VERTEX, fragmentShader: NOISE_FRAGMENT, depthTest: false, depthWrite: false, uniforms: { uSlice: { value: 0 }, uSize: { value: CUBE } } });
  const mesh = screenFiller(slice);
  scene.add(mesh);
  for (let z = 0; z < CUBE; z++) {
    slice.uniforms.uSlice.value = (z + 0.5) / CUBE;
    renderer.setRenderTarget(cube, z);
    renderer.render(scene, camera);
  }
  renderer.setRenderTarget(null);

  const clouds = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: QUAD_VERTEX, fragmentShader: CLOUD_FRAGMENT, depthTest: false, depthWrite: false,
    uniforms: { uNoise: { value: cube.texture }, uPicture: { value: new THREE.Vector2(across, up) }, uAge: { value: 0 }, uGap: { value: small ? GAP.small : GAP.large }, uSteps: { value: small ? 130 : 150 } },
  });
  mesh.material = clouds;
  const pictures = [0, 1, 2].map(() => new THREE.WebGLRenderTarget(across, up, { type: THREE.HalfFloatType, depthBuffer: false }));
  let [old, fresh] = [pictures[1], pictures[1]];
  let [next, spare] = [pictures[0], pictures[2]];
  let painted = 0;
  let age = 0;
  let shown = 0;
  let blend = 1;
  const paint = (target: THREE.WebGLRenderTarget, many: number) => {
    const keep = renderer.autoClear;
    renderer.autoClear = false;
    clouds.uniforms.uAge.value = age;
    target.scissorTest = true;
    const wide = Math.ceil(across / tiles);
    for (let i = 0; i < many && painted < tiles; i++, painted++) {
      target.scissor.set(painted * wide, 0, wide, up);
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
    }
    renderer.setRenderTarget(null);
    renderer.autoClear = keep;
  };

  return {
    noise: cube.texture,
    get old() { return old.texture; },
    get fresh() { return fresh.texture; },
    get blend() { return blend; },
    /** 0 until the first picture is done, then up to 1 */
    get shown() { return shown; },
    step(dt: number) {
      if (shown === 0) {
        paint(fresh, calm ? tiles : Math.ceil(tiles / 24));
        if (painted < tiles) return;
        // Until the second picture is ready, both that are shown are the first
        old = fresh;
        [next, spare] = [pictures[0], pictures[2]];
        [painted, age, shown, blend] = [0, 1, 1e-4, 0];
        return;
      }
      shown = calm ? 1 : Math.min(1, shown + dt / 1.6);
      if (calm) return;
      blend = Math.min(1, blend + dt / TURN);
      if (painted < tiles && blend < 1) paint(next, Math.ceil(tiles * blend * 1.15) - painted);
      if (blend === 1) {
        if (painted < tiles) paint(next, tiles);
        [old, fresh, next, spare] = old === fresh ? [fresh, next, spare, old] : [fresh, next, old, spare];
        [painted, blend, age] = [0, 0, age + 1];
      }
    },
    dispose() {
      for (const p of pictures) p.dispose();
      cube.dispose();
      slice.dispose();
      clouds.dispose();
      mesh.geometry.dispose();
    },
  };
}
