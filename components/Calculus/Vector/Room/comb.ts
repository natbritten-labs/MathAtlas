import * as THREE from 'three';
import { COMB_FRAGMENT, ROUND_VERTEX, GROUND } from './shaders';

/**
 * How the barley is combed: random patches smeared along the wind, so that stalks on the same
 * stream lie together in long furrows. Worked out anew only when the wind changes.
 */
export function createComb(renderer: THREE.WebGLRenderer, side: number, wind: Record<string, { value: unknown }>) {
  const map = new THREE.WebGLRenderTarget(side, side, { type: THREE.HalfFloatType, depthBuffer: false });
  const scene = new THREE.Scene();
  const eye = new THREE.Camera();
  const { x, y, side: s } = GROUND;
  const square = new THREE.BufferGeometry();
  square.setAttribute('position', new THREE.Float32BufferAttribute([x, y, 0, x + 2 * s, y, 0, x, y + 2 * s, 0], 3));
  const material = new THREE.ShaderMaterial({ vertexShader: ROUND_VERTEX, fragmentShader: COMB_FRAGMENT, uniforms: wind, side: THREE.DoubleSide, depthTest: false, depthWrite: false });
  const mesh = new THREE.Mesh(square, material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  return {
    map: map.texture,
    draw() {
      const before = renderer.getRenderTarget();
      renderer.setRenderTarget(map);
      renderer.render(scene, eye);
      renderer.setRenderTarget(before);
    },
    dispose() { map.dispose(); square.dispose(); material.dispose(); },
  };
}
