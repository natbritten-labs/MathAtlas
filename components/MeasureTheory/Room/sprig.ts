import * as THREE from 'three';

/** A twig with one leaf, lying on the stone in front of the fruit */
export function createSprig(x: number, z: number, angle: number, size: number): THREE.BufferGeometry {
  const place: number[] = [];
  const leaf: number[] = [];
  const index: number[] = [];
  const grid = (rows: number, columns: number, at: (u: number, v: number) => THREE.Vector3, tag: (u: number, v: number) => [number, number, number]) => {
    const base = place.length / 3;
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= columns; j++) {
      place.push(...at(i / rows, j / columns).toArray());
      leaf.push(...tag(i / rows, j / columns));
      if (i < rows && j < columns) {
        const a = base + i * (columns + 1) + j;
        index.push(a, a + 1, a + columns + 1, a + 1, a + columns + 2, a + columns + 1);
      }
    }
  };
  const stalk = (u: number) => new THREE.Vector3(-0.62 + 0.72 * u, 0.045 + 0.10 * Math.sin(u * 2.6), 0.10 * Math.sin(u * 3.0) - 0.05);
  grid(24, 8, (u, v) => {
    const c = stalk(u);
    const thick = 0.030 * (1.15 - 0.55 * u) * (1 + 0.5 * Math.exp(-u * 18)) * (1 + 0.12 * Math.sin(u * 31));
    const t = v * Math.PI * 2;
    return c.add(new THREE.Vector3(0, Math.sin(t) * thick, Math.cos(t) * thick));
  }, (u, v) => [u, v, 1]);
  // The leaf arches from the end of the twig, folded a little along its middle, and its tip curls
  const from = stalk(0.97);
  grid(60, 28, (u, v) => {
    const s = 2 * v - 1;
    const wide = 0.40 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.82)), 0.85) * (1 - 0.25 * u) + 0.004;
    const way = 1.55 * u;
    const ripple = 0.030 * Math.sin(u * 17 + s * 2) * s * s;
    return new THREE.Vector3(
      from.x + way - 0.10 * u * u * u,
      from.y + 0.44 * Math.sin(u * 2.35) * (1 - 0.18 * u) - 0.10 * u + 0.16 * Math.abs(s) * wide * 1.9 - 0.16 * s * wide + ripple,
      from.z + 0.30 * Math.sin(u * 2.2) * u + s * wide,
    );
  }, (u, v) => [u, 2 * v - 1, 0]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(place, 3));
  g.setAttribute('aLeaf', new THREE.Float32BufferAttribute(leaf, 3));
  g.setIndex(index);
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle), new THREE.Vector3(size, size, size)));
  g.computeVertexNormals();
  return g;
}
