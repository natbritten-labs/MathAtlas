import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { HALF_SPAN } from '@/lib/rl/soaring';

/** Metres in one unit of the picture */
export const UNIT = 100;

interface Rib { at: [number, number, number]; chord: number; thick: number; /** 0 lies flat, π/2 stands upright */ lean: number }

/** What each point belongs to: 0 body, 1 glass, 2 a wing. Then how far back on the wing it is, and how far out. */
type Part = [number, number, number];

/** A wing drawn through its ribs. Forward is +x, up +y, and the ribs run along +z. */
function wing(ribs: Rib[], around = 36): THREE.BufferGeometry {
  const place: number[] = [];
  const part: number[] = [];
  const index: number[] = [];
  ribs.forEach(({ at, chord, thick, lean }, r) => {
    for (let i = 0; i <= around; i++) {
      // Once round the section, from the back edge over the top and back underneath
      const a = (i / around) * 2 * Math.PI;
      const c = 0.5 + 0.5 * Math.cos(a);
      const half = 5 * thick * (0.2969 * Math.sqrt(c) - 0.126 * c - 0.3516 * c * c + 0.2843 * c ** 3 - 0.1036 * c ** 4);
      const y = 0.16 * c * (1 - c) + (a <= Math.PI ? half : -half);
      place.push(at[0] + (0.3 - c) * chord, at[1] + y * chord * Math.cos(lean), at[2] - y * chord * Math.sin(lean));
      part.push(2, c, r / (ribs.length - 1));
      if (r && i < around) {
        const b = r * (around + 1) + i, d = b - around - 1;
        index.push(d, b, d + 1, d + 1, b, b + 1);
      }
    }
  });
  return finish(place, part, index);
}

function finish(place: number[], part: number[], index: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(place, 3));
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** A body drawn through ovals: place along it, half height, half width, middle height */
function body(ovals: [number, number, number, number][], kind: number, round = 36): THREE.BufferGeometry {
  const place: number[] = [];
  const part: Part[] = [];
  const index: number[] = [];
  const curve = (k: number) => new THREE.CatmullRomCurve3(ovals.map((o) => new THREE.Vector3(o[0], o[k], 0)));
  const [high, wide, mid] = [curve(1), curve(2), curve(3)];
  const steps = 72;
  for (let s = 0; s <= steps; s++) {
    const [h, w, m] = [high.getPoint(s / steps), wide.getPoint(s / steps), mid.getPoint(s / steps)];
    for (let i = 0; i <= round; i++) {
      const a = (i / round) * 2 * Math.PI;
      place.push(h.x, m.y + Math.max(0, h.y) * Math.sin(a), Math.max(0, w.y) * Math.cos(a));
      part.push([kind, s / steps, 0]);
      if (s && i < round) {
        const b = s * (round + 1) + i, d = b - round - 1;
        index.push(d, d + 1, b, d + 1, b + 1, b);
      }
    }
  }
  return finish(place, part.flat(), index);
}

/** The glider, in units of the picture: long wings that taper, sweep and curve up to their tips, a slim body and a T-tail */
export function gliderGeometry(): THREE.BufferGeometry {
  const ribs: Rib[] = Array.from({ length: 56 }, (_, i) => {
    const u = 1 - (1 - i / 55) ** 1.5;
    const tip = Math.max(0, (u - 0.9) / 0.1);
    // Fuller at the root, where the wing runs into the body
    const root = 0.42 * Math.exp(-((u / 0.045) ** 2));
    return {
      at: [0.25 + 0.12 * u - 0.75 * u ** 3 - 0.5 * tip * tip, 0.17 + 0.30 * u + 0.75 * u ** 3.2 + 0.55 * tip * tip, u * HALF_SPAN * (1 - 0.02 * tip)],
      chord: (1.42 * Math.sqrt(1 - 0.80 * u ** 1.7) + root) * (1 - 0.6 * tip * tip), thick: 0.15 - 0.05 * u + 0.05 * root, lean: 0.03 + 0.28 * u ** 2.2 + 0.95 * tip * tip,
    };
  });
  const right = wing(ribs);
  const mirror = (g: THREE.BufferGeometry) => {
    const m = g.clone().scale(1, 1, -1);
    m.setIndex(Array.from(m.index!.array).reverse());
    m.computeVertexNormals();
    return m;
  };
  const tail = wing([0, 0.3, 0.6, 0.9, 1.2, 1.42, 1.55].map((z) => ({ at: [-4.72 - 0.14 * z * z, 1.52, z], chord: 0.72 * Math.sqrt(1 - 0.32 * z * z), thick: 0.11, lean: 0 })), 20);
  const fin = wing([0, 0.3, 0.6, 0.9, 1.2, 1.5].map((h) => ({ at: [-4.1 - 0.36 * h, 0.03 + h, 0], chord: 1.28 - 0.34 * h, thick: 0.11, lean: Math.PI / 2 })), 20);
  // The body is a slim pod that runs out into a thin boom
  const pod = body([[3.0, 0, 0, -0.14], [2.88, 0.13, 0.12, -0.13], [2.3, 0.31, 0.27, -0.07], [1.4, 0.44, 0.34, 0.0], [0.4, 0.42, 0.31, 0.03], [-0.6, 0.27, 0.21, 0.06], [-1.7, 0.155, 0.135, 0.07], [-3.2, 0.12, 0.10, 0.07], [-4.8, 0.10, 0.06, 0.07], [-5.1, 0, 0, 0.07]], 0);
  const canopy = body([[2.66, 0, 0, 0.04], [2.45, 0.15, 0.16, 0.07], [1.9, 0.27, 0.27, 0.17], [1.25, 0.30, 0.30, 0.25], [0.7, 0.21, 0.23, 0.30], [0.35, 0, 0, 0.35]], 1);
  const parts = [right, mirror(right), tail, mirror(tail), fin, pod, canopy];
  const all = mergeGeometries(parts)!;
  parts.forEach((g) => g.dispose());
  return all.scale(1 / UNIT, 1 / UNIT, 1 / UNIT);
}
