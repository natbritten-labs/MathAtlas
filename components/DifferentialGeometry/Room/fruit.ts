/** Oranges: their skins, worked out once, and the small green things that grow on them */
import * as THREE from 'three';
import { BAKE_VERTEX, FLESH_BAKE, PITH_BAKE, ZEST_BAKE } from './shaders';
import { THICK } from './peel';

export function bakeSkins(renderer: THREE.WebGLRenderer, small: boolean) {
  const scene = new THREE.Scene();
  const box = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2));
  scene.add(box);
  const targets = [ZEST_BAKE, PITH_BAKE, FLESH_BAKE].map((fragmentShader, i) => {
    const target = new THREE.WebGLCubeRenderTarget((small ? [768, 384, 512] : [1024, 512, 1024])[i], {
      type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
    });
    target.texture.anisotropy = 4;
    const material = new THREE.ShaderMaterial({ vertexShader: BAKE_VERTEX, fragmentShader, side: THREE.BackSide, depthTest: false });
    box.material = material;
    new THREE.CubeCamera(0.1, 10, target).update(renderer, scene);
    material.dispose();
    return target;
  });
  box.geometry.dispose();
  return {
    uZest: { value: targets[0].texture }, uPith: { value: targets[1].texture }, uFlesh: { value: targets[2].texture },
    dispose() { targets.forEach((t) => t.dispose()); },
  };
}

/** The bare fruit: a ball with ten shallow furrows and a dimple at each end */
export function bareGeometry(): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, 220, 110);
  const p = g.getAttribute('position');
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const wide = Math.hypot(v.x, v.z);
    const turn = (Math.atan2(v.z, v.x) / (2 * Math.PI)) * 10;
    const seam = Math.abs(turn - Math.floor(turn) - 0.5) * 0.628 * wide;
    const r = 1 - THICK - 0.006 - 0.022 * Math.exp(-((seam / 0.05) ** 2)) * Math.min(1, wide * 3) - 0.05 * Math.exp(-((wide / 0.16) ** 2));
    p.setXYZ(i, v.x * r, v.y * r, v.z * r);
  }
  g.computeVertexNormals();
  return g;
}
