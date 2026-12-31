import * as THREE from 'three';

/** Half the length and half the width of a needle, in steps of the grid */
export const HALF = 0.47;
export const WIDE = 0.056;
/** How high its middle stands on the pin, and how far it is pitched, bright tip up */
export const RISE = 0.17;
export const PITCH = 0.2;
const THICK = 0.024;

/** A slim blade with a ridge along the top, a brass cap with a jewel in it over the bearing, and a pin. It lies along x, about the origin. */
export function needleShape(): THREE.InstancedBufferGeometry {
  const place: number[] = [];
  const normal: number[] = [];
  const part: number[] = [];
  const add = (kind: number, points: number[][], normals: number[][]) => {
    points.forEach((p, i) => { place.push(...p); normal.push(...normals[i]); part.push(kind); });
  };
  const width = (x: number) => WIDE * (1 - Math.abs(x / HALF) ** 1.7);
  const steps = 22;
  // Closer together near the points, where the outline bends most
  const stations = Array.from({ length: steps + 1 }, (_, i) => HALF * Math.sin(((i / steps) * 2 - 1) * Math.PI / 2));
  for (let i = 0; i < steps; i++) {
    const [a, b] = [stations[i], stations[i + 1]];
    for (const side of [1, -1]) {
      const high = (x: number) => THICK * (0.06 + 0.94 * (width(x) / WIDE));
      const [r0, r1, e0, e1] = [[a, 0, high(a)], [b, 0, high(b)], [a, side * width(a), 0], [b, side * width(b), 0]];
      // Slightly hollow-ground and bowed, so that a reflection slides across it and along it
      const lean = (x: number, slope: number) => [0.30 * (x / HALF), side * slope, 1];
      const quad = side > 0 ? [r0, r1, e1, r0, e1, e0] : [r0, e1, r1, r0, e0, e1];
      add(0, quad, quad.map((p) => lean(p[0], Math.abs(p[1]) < 1e-9 && p[2] > 0 ? 0.30 : 0.62)));
    }
  }
  const around = 28;
  const ring = (k: number, r: number) => [r * Math.cos((2 * Math.PI * k) / around), r * Math.sin((2 * Math.PI * k) / around)];
  const lathe = (kind: number, rows: [number, number, number, number][]) => { // radius, height, and the normal's two parts
    for (let j = 0; j + 1 < rows.length; j++) for (let k = 0; k < around; k++) {
      const corner = (row: number, at: number) => [...ring(at, rows[row][0]), rows[row][1]];
      const slant = (row: number, at: number) => [...ring(at, rows[row][2]), rows[row][3]];
      const order: [number, number][] = [[j, k], [j, k + 1], [j + 1, k + 1], [j, k], [j + 1, k + 1], [j + 1, k]];
      add(kind, order.map(([r, a]) => corner(r, a)), order.map(([r, a]) => slant(r, a)));
    }
  };
  const dome = (r: number, base: number, high: number) => [0, 0.3, 0.6, 0.9, 1.25, Math.PI / 2].map((t): [number, number, number, number] => [
    r * Math.cos(t), base + high * Math.sin(t), Math.cos(t) / r, Math.sin(t) / high]);
  // The cap: a rolled foot, a waist and a shoulder, and the jewel set in it
  lathe(1, [[0.027, THICK * 0.5, 1, 0.1], [0.028, THICK * 0.8, 1, 0.3], [0.026, THICK * 1.05, 0.4, 1], [0.017, THICK * 1.15, 0.5, 1], [0.0155, THICK * 1.3, 1, 0.2], [0.0145, THICK * 1.75, 1, 0.3], [0.012, THICK * 1.9, 0.4, 1], [0.0095, THICK * 1.92, 0, 1]]);
  lathe(3, dome(0.0098, THICK * 1.85, 0.008));
  lathe(2, [[0.03, 0.002, 0.2, 1], [0.012, 0.008, 0.7, 0.7], [0.0065, 0.03, 1, 0.1], [0.004, RISE, 1, 0]]);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(place, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
  return geometry;
}
