import * as THREE from 'three';

/** A map from the parameter square [0, 1]² into space. */
export type Param3 = (u: number, v: number) => readonly [number, number, number];

/**
 * A grid mesh of a parametric surface, (nu + 1) × (nv + 1) vertices. Seams are not welded, so a
 * surface whose parameter square is glued (a torus, a Klein bottle) still shades correctly, and
 * the same geometry can be reshaped in place with `reshapeParametric`.
 */
export function parametricGeometry(f: Param3, nu: number, nv: number): THREE.BufferGeometry {
  const positions = new Float32Array((nu + 1) * (nv + 1) * 3);
  const uvs = new Float32Array((nu + 1) * (nv + 1) * 2);
  const index: number[] = [];
  for (let i = 0; i <= nu; i++) {
    for (let j = 0; j <= nv; j++) {
      const k = i * (nv + 1) + j;
      uvs[2 * k] = i / nu;
      uvs[2 * k + 1] = j / nv;
      if (i < nu && j < nv) {
        const a = k;
        const b = k + nv + 1;
        index.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  reshapeParametric(geometry, f, nu, nv);
  return geometry;
}

/** Move the vertices of a geometry made by `parametricGeometry` onto a new surface. */
export function reshapeParametric(geometry: THREE.BufferGeometry, f: Param3, nu: number, nv: number) {
  const pos = geometry.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i <= nu; i++) {
    for (let j = 0; j <= nv; j++) {
      const [x, y, z] = f(i / nu, j / nv);
      const k = i * (nv + 1) + j;
      pos.setXYZ(k, Number.isFinite(x) ? x : 0, Number.isFinite(y) ? y : 0, Number.isFinite(z) ? z : 0);
    }
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
}

/** A double-sided surface material: violet outside, a second colour inside, so one-sidedness shows. */
export function twoToneMaterials(front: number, back: number, opacity = 1): THREE.Material[] {
  const common = { transparent: opacity < 1, opacity, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
  return [
    new THREE.MeshStandardMaterial({ color: front, side: THREE.FrontSide, roughness: 0.55, metalness: 0.05, ...common }),
    new THREE.MeshStandardMaterial({ color: back, side: THREE.BackSide, roughness: 0.55, metalness: 0.05, ...common }),
  ];
}

/** Two meshes sharing one geometry, front and back faces in different colours. */
export function twoToneMesh(geometry: THREE.BufferGeometry, front: number, back: number, opacity = 1): THREE.Group {
  const group = new THREE.Group();
  for (const material of twoToneMaterials(front, back, opacity)) group.add(new THREE.Mesh(geometry, material));
  return group;
}
