import * as THREE from 'three';
import { STOP_SOLID } from './shaders';

const SUN = new THREE.Vector3(-0.66, 0.56, 0.50).normalize();
/** Half the width of what the sun sees */
const WIDE = 2.1;

/** One picture from the sun: how much thread and bronze its light has passed, at four depths */
export function createSun(renderer: THREE.WebGLRenderer, centre: THREE.Vector3, small: boolean) {
  const size = small ? 1536 : 2048;
  const target = new THREE.WebGLRenderTarget(size, size, {
    type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
  });
  const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), SUN).normalize(), up = new THREE.Vector3().crossVectors(SUN, right);
  const at = (v: THREE.Vector3, k: number) => [v.x * k, v.y * k, v.z * k, -v.dot(centre) * k] as const;
  const view = new THREE.Matrix4().set(...at(right, 1 / WIDE), ...at(up, 1 / WIDE), ...at(SUN, -1), 0, 0, 0, 1);
  const shared = { uSun: { value: SUN }, uSunView: { value: view }, uStopped: { value: target.texture }, uTime: { value: 3 } };
  const add = { depthTest: false, depthWrite: false, side: THREE.DoubleSide, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor } as const;
  const scene = new THREE.Scene(), camera = new THREE.Camera();
  const pairs: [THREE.Mesh, THREE.Mesh][] = [];
  const was = new THREE.Color();
  return {
    shared,
    /** Let this mesh stop the sun */
    stop(mesh: THREE.Mesh, paint: { vertexShader: string; fragmentShader: string; uniforms?: Record<string, THREE.IUniform> } = STOP_SOLID, dark = 4) {
      const twin = new THREE.Mesh(mesh.geometry, new THREE.ShaderMaterial({ ...paint, ...add, uniforms: { ...shared, ...paint.uniforms, uDark: { value: dark } } }));
      twin.matrixAutoUpdate = false;
      twin.frustumCulled = false;
      scene.add(twin);
      pairs.push([mesh, twin]);
    },
    draw() {
      for (const [mesh, twin] of pairs) { twin.matrix.copy(mesh.matrixWorld); twin.matrixWorldNeedsUpdate = true; }
      const before = renderer.getRenderTarget(), alpha = renderer.getClearAlpha();
      renderer.getClearColor(was);
      renderer.setClearColor(0, 0);
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(before);
      renderer.setClearColor(was, alpha);
    },
    dispose() { for (const [, twin] of pairs) (twin.material as THREE.Material).dispose(); target.dispose(); },
  };
}
export type Sun = ReturnType<typeof createSun>;
