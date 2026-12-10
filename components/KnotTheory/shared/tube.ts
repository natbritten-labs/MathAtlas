import * as THREE from 'three';

/**
 * Adapted from components/Topology/tube.ts, with the triangle winding reversed so the outside of the
 * tube is the front face: with the original order the renderer culls the outer surface and shows
 * the unlit inside of the far wall.
 *
 * Fills (or creates) a tube BufferGeometry around a polyline. Frames are
 * parallel-transported along the curve; for closed curves the leftover
 * rotation is spread evenly so the tube joins up without a seam. Reuses the
 * geometry's buffers when the size is unchanged, so it can run every frame.
 *
 * `radius` may vary per point; a radius of 0 pinches the tube shut, which is
 * how a nick in a DNA strand is drawn.
 */
export function writeTube(
  geometry: THREE.BufferGeometry | null,
  points: ArrayLike<number>,
  count: number,
  closed: boolean,
  radius: number | ((i: number) => number),
  radial = 8,
): THREE.BufferGeometry {
  const rings = count;
  const vertCount = rings * (radial + 1);
  const segs = closed ? rings : rings - 1;
  const indexCount = segs * radial * 6;

  let geom = geometry;
  if (
    !geom ||
    (geom.getAttribute('position') as THREE.BufferAttribute | undefined)?.count !== vertCount ||
    geom.getIndex()?.count !== indexCount
  ) {
    geom?.dispose();
    geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(vertCount * 3), 3));
    geom.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(vertCount * 3), 3));
    const index = new Uint32Array(indexCount);
    let k = 0;
    for (let i = 0; i < segs; i++) {
      const i2 = (i + 1) % rings;
      for (let j = 0; j < radial; j++) {
        const a = i * (radial + 1) + j;
        const b = i2 * (radial + 1) + j;
        const c = i2 * (radial + 1) + j + 1;
        const d = i * (radial + 1) + j + 1;
        index[k++] = a;
        index[k++] = d;
        index[k++] = b;
        index[k++] = b;
        index[k++] = d;
        index[k++] = c;
      }
    }
    geom.setIndex(new THREE.BufferAttribute(index, 1));
  }

  const pos = geom.getAttribute('position') as THREE.BufferAttribute;
  const nor = geom.getAttribute('normal') as THREE.BufferAttribute;
  const P = (i: number, c: number) => points[3 * i + c];

  // Tangents by central differences.
  const T = new Float32Array(rings * 3);
  for (let i = 0; i < rings; i++) {
    const a = closed ? (i - 1 + rings) % rings : Math.max(i - 1, 0);
    const b = closed ? (i + 1) % rings : Math.min(i + 1, rings - 1);
    let x = P(b, 0) - P(a, 0);
    let y = P(b, 1) - P(a, 1);
    let z = P(b, 2) - P(a, 2);
    const len = Math.hypot(x, y, z) || 1;
    x /= len;
    y /= len;
    z /= len;
    T[3 * i] = x;
    T[3 * i + 1] = y;
    T[3 * i + 2] = z;
  }

  // Parallel transport of a normal vector.
  const N = new Float32Array(rings * 3);
  {
    const t0 = new THREE.Vector3(T[0], T[1], T[2]);
    const helper = Math.abs(t0.x) < 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const n0 = helper.sub(t0.clone().multiplyScalar(helper.dot(t0))).normalize();
    N[0] = n0.x;
    N[1] = n0.y;
    N[2] = n0.z;
  }
  const n = new THREE.Vector3();
  const tPrev = new THREE.Vector3();
  const tCur = new THREE.Vector3();
  const axis = new THREE.Vector3();
  for (let i = 1; i < rings; i++) {
    n.set(N[3 * i - 3], N[3 * i - 2], N[3 * i - 1]);
    tPrev.set(T[3 * i - 3], T[3 * i - 2], T[3 * i - 1]);
    tCur.set(T[3 * i], T[3 * i + 1], T[3 * i + 2]);
    axis.crossVectors(tPrev, tCur);
    const s = axis.length();
    if (s > 1e-9) {
      axis.divideScalar(s);
      n.applyAxisAngle(axis, Math.atan2(s, tPrev.dot(tCur)));
    }
    n.sub(tCur.clone().multiplyScalar(n.dot(tCur))).normalize();
    N[3 * i] = n.x;
    N[3 * i + 1] = n.y;
    N[3 * i + 2] = n.z;
  }
  let holonomy = 0;
  if (closed) {
    // Transport the last normal onto the first ring and measure the mismatch.
    n.set(N[3 * rings - 3], N[3 * rings - 2], N[3 * rings - 1]);
    tPrev.set(T[3 * rings - 3], T[3 * rings - 2], T[3 * rings - 1]);
    tCur.set(T[0], T[1], T[2]);
    axis.crossVectors(tPrev, tCur);
    const s = axis.length();
    if (s > 1e-9) {
      axis.divideScalar(s);
      n.applyAxisAngle(axis, Math.atan2(s, tPrev.dot(tCur)));
    }
    const n0 = new THREE.Vector3(N[0], N[1], N[2]);
    const b0 = new THREE.Vector3().crossVectors(tCur, n0);
    holonomy = Math.atan2(n.dot(b0), n.dot(n0));
  }

  const nv = new THREE.Vector3();
  const bv = new THREE.Vector3();
  const tv = new THREE.Vector3();
  for (let i = 0; i < rings; i++) {
    tv.set(T[3 * i], T[3 * i + 1], T[3 * i + 2]);
    nv.set(N[3 * i], N[3 * i + 1], N[3 * i + 2]);
    if (closed && holonomy !== 0) nv.applyAxisAngle(tv, (-holonomy * i) / rings);
    bv.crossVectors(tv, nv);
    const r = typeof radius === 'number' ? radius : radius(i);
    for (let j = 0; j <= radial; j++) {
      const th = (2 * Math.PI * j) / radial;
      const c = Math.cos(th);
      const s = Math.sin(th);
      const nx = c * nv.x + s * bv.x;
      const ny = c * nv.y + s * bv.y;
      const nz = c * nv.z + s * bv.z;
      const v = i * (radial + 1) + j;
      pos.setXYZ(v, P(i, 0) + r * nx, P(i, 1) + r * ny, P(i, 2) + r * nz);
      nor.setXYZ(v, nx, ny, nz);
    }
  }
  pos.needsUpdate = true;
  nor.needsUpdate = true;
  geom.computeBoundingSphere();
  return geom;
}

/** Calls `onChange(visible)` as the element scrolls in and out of view. */
export function observeVisibility(el: Element, onChange: (visible: boolean) => void): () => void {
  if (typeof IntersectionObserver === 'undefined') {
    onChange(true);
    return () => {};
  }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) onChange(e.isIntersecting);
  });
  io.observe(el);
  return () => io.disconnect();
}
