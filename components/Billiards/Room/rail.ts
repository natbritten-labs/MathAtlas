import * as THREE from 'three';
import { SIZE } from '@/lib/billiards/light-table';
import { BALL } from './shaders';

/** Directions the wall faces, all the way round. At the top and bottom it faces one way along the whole straight side. */
function rims(): [number, number, number][] {
  const out: [number, number, number][] = [];
  const [arc, side] = [150, 24];
  for (let i = 0; i <= arc; i++) { const t = Math.PI * (i / arc - 0.5); out.push([Math.cos(t), Math.sin(t), 1]); }
  for (let i = 1; i < side; i++) out.push([0, 1, 1 - (2 * i) / side]);
  for (let i = 0; i <= arc; i++) { const t = Math.PI * (i / arc + 0.5); out.push([Math.cos(t), Math.sin(t), -1]); }
  for (let i = 1; i < side; i++) out.push([0, -1, (2 * i) / side - 1]);
  out.push([Math.cos(-Math.PI / 2), -1, 1]);
  return out;
}

export function clothShape(): THREE.BufferGeometry {
  const rim = rims();
  const [aRim, aOut, index]: number[][] = [[], [], []];
  // Rings close together near the cushion, where the cloth goes into shade
  const rings = [0, 0.5, 0.9, 1];
  rings.forEach((out, k) => rim.forEach((r, i) => {
    aRim.push(...r);
    aOut.push(out);
    if (k && i) {
      const [a, b] = [k * rim.length + i, (k - 1) * rim.length + i];
      index.push(b - 1, a - 1, a, b - 1, a, b);
    }
  }));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(aRim.length), 3));
  g.setAttribute('aRim', new THREE.Float32BufferAttribute(aRim, 3));
  g.setAttribute('aOut', new THREE.Float32BufferAttribute(aOut, 1));
  g.setIndex(index);
  return g;
}

/** A piece of the rail's cross-section: places across and up with their normals. Bands: 0 cloth, 1 walnut, 2 brass. */
interface Band { band: number; points: [number, number, number, number][] }

function crossSection(): Band[] {
  const bead = (x: number, z: number, r: number, from: number, to: number, n = 8): Band['points'] =>
    Array.from({ length: n + 1 }, (_, i) => {
      const t = from + ((to - from) * i) / n;
      return [x + r * Math.cos(t), z + r * Math.sin(t), Math.cos(t), Math.sin(t)];
    });
  const b = BALL;
  const crown: Band['points'] = Array.from({ length: 17 }, (_, i) => {
    const t = i / 16;
    const [x, z] = [b + 0.066 + t * 0.142, 0.049 + 0.010 * Math.sin(Math.PI * t) ** 0.8];
    const slope = -0.20 * Math.cos(Math.PI * t);
    const l = Math.hypot(1, slope);
    return [x, z, slope / l, 1 / l];
  });
  const end = crown[crown.length - 1];
  return [
    { band: 0, points: [[b + 0.016, -0.001, -0.9, -0.4], [b + 0.003, 0.026, -0.95, -0.3], ...bead(b + 0.006, 0.031, 0.006, Math.PI, Math.PI * 0.62, 6), [b + 0.052, 0.049, -0.26, 0.965]] },
    { band: 2, points: bead(b + 0.059, 0.048, 0.007, Math.PI, 0, 10) },
    { band: 1, points: crown },
    { band: 1, points: bead(end[0], end[1] - 0.024, 0.024, Math.PI / 2, 0, 10) },
    { band: 2, points: bead(end[0] + 0.022, 0.017, 0.008, Math.PI / 2, -Math.PI / 2, 10) },
    { band: 1, points: [[end[0] + 0.022, 0.009, 1, 0.1], [end[0] + 0.016, -0.05, 1, -0.05], [end[0] + 0.016, -0.11, 1, 0], [end[0] - 0.02, -0.16, 0.8, -0.6]] },
    { band: 2, points: bead(end[0] - 0.02, -0.166, 0.007, Math.PI / 2, -Math.PI / 2, 8) },
    { band: 1, points: [[end[0] - 0.024, -0.172, 1, 0], [end[0] - 0.08, -0.24, 0.8, -0.6]] },
  ];
}

export function railShape(): { shape: THREE.BufferGeometry; round: THREE.Vector3 } {
  const rim = rims();
  const place = [
    ([x, y]: number[]) => { const l = Math.hypot(SIZE.a * x, SIZE.b * y); return [(SIZE.a ** 2 * x) / l, (SIZE.b ** 2 * y) / l]; },
    ([x, y]: number[]) => [SIZE.circle * x, SIZE.circle * y],
    ([x, y, s]: number[]) => [s * SIZE.side + SIZE.end * x, SIZE.end * y],
  ];
  const gone = place.map((at) => {
    const sums = [0];
    for (let i = 1; i < rim.length; i++) { const [p, q] = [at(rim[i - 1]), at(rim[i])]; sums.push(sums[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1])); }
    return sums;
  });
  const round = gone.map((g) => g[g.length - 1]);
  const [aRim, aCut, aBand, aGone, index]: number[][] = [[], [], [], [], []];
  let base = 0;
  for (const { band, points } of crossSection()) {
    rim.forEach((r, i) => points.forEach((p, k) => {
      const l = Math.hypot(p[2], p[3]);
      aRim.push(...r);
      aCut.push(p[0], p[1], p[2] / l, p[3] / l);
      aBand.push(band);
      aGone.push(...gone.map((g, j) => g[i] / round[j]));
      if (i && k) {
        const v = base + i * points.length + k;
        index.push(v - 1 - points.length, v - 1, v, v - 1 - points.length, v, v - points.length);
      }
    }));
    base += rim.length * points.length;
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(aRim.length), 3));
  shape.setAttribute('aRim', new THREE.Float32BufferAttribute(aRim, 3));
  shape.setAttribute('aCut', new THREE.Float32BufferAttribute(aCut, 4));
  shape.setAttribute('aBand', new THREE.Float32BufferAttribute(aBand, 1));
  shape.setAttribute('aGone', new THREE.Float32BufferAttribute(aGone, 3));
  shape.setIndex(index);
  return { shape, round: new THREE.Vector3(...round) };
}
