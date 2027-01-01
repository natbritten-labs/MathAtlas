import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Half the width of the hall, and how far it reaches behind and in front of the middle */
export const HALL = { x: 10, back: 10, front: 19, high: 9 };
const KIND = { brass: 0, crystal: 1, wax: 2, top: 3, wood: 4 } as const;
const COLOURS: Record<keyof typeof KIND, [number, number, number]> = { brass: [0.62, 0.36, 0.12], crystal: [1, 1, 1], wax: [0.86, 0.74, 0.56], top: [0.03, 0.05, 0.06], wood: [0.075, 0.032, 0.018] };
/** Height of the top of the table */
export const TABLE_HIGH = 0.80;

export function hallGeometry() {
  const wall = (w: number, turn: number, x: number, z: number, n: [number, number, number]) => {
    const g = new THREE.PlaneGeometry(w, HALL.high).translate(0, HALL.high / 2, 0).rotateY(turn).translate(x, 0, z);
    g.setAttribute('aWall', new THREE.Float32BufferAttribute(Array.from({ length: 4 }, () => n).flat(), 3));
    return g;
  };
  const deep = HALL.back + HALL.front;
  const middle = (HALL.front - HALL.back) / 2;
  const walls = [wall(2 * HALL.x, 0, 0, -HALL.back, [0, 0, 1]), wall(deep, Math.PI / 2, -HALL.x, middle, [1, 0, 0]), wall(deep, -Math.PI / 2, HALL.x, middle, [-1, 0, 0])];
  const all = mergeGeometries(walls);
  walls.forEach((w) => w.dispose());
  return all;
}
export const floorGeometry = () => new THREE.PlaneGeometry(2 * HALL.x, HALL.back + HALL.front).rotateX(-Math.PI / 2).translate(0, 0, (HALL.front - HALL.back) / 2);

function solid(g: THREE.BufferGeometry, kind: keyof typeof KIND) {
  const out = g.index ? g.toNonIndexed() : g;
  if (out !== g) g.dispose();
  out.deleteAttribute('uv');
  const n = out.getAttribute('position').count;
  out.setAttribute('aColour', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => COLOURS[kind]).flat(), 3));
  out.setAttribute('aKind', new THREE.Float32BufferAttribute(new Float32Array(n).fill(KIND[kind]), 1));
  return out;
}
const join = (parts: THREE.BufferGeometry[]) => { const all = mergeGeometries(parts); parts.forEach((p) => p.dispose()); return all; };
const wire = (points: [number, number, number][], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 10, r, 5);

/** Two tiers of candles on brass rings, hung with strings of cut glass */
export function chandelier(places: readonly THREE.Vector3[], random: () => number) {
  const parts: THREE.BufferGeometry[] = [];
  const flames: number[] = [];
  for (const { x, y, z } of places) {
    const put = (g: THREE.BufferGeometry, kind: keyof typeof KIND) => parts.push(solid(g.translate(x, y, z), kind));
    const bead = (r: number, px: number, py: number, pz: number) => put(new THREE.OctahedronGeometry(r).scale(0.8, 1.5, 0.8).rotateY(random() * 3).translate(px, py, pz), 'crystal');
    put(new THREE.CylinderGeometry(0.016, 0.016, 5, 6).translate(0, 3.5, 0), 'brass');
    put(new THREE.SphereGeometry(0.10, 12, 8).translate(0, 1.0, 0), 'brass');
    for (const [r, h, count] of [[0.95, 0, 16], [0.52, 0.52, 9]]) {
      put(new THREE.TorusGeometry(r, 0.020, 6, 48).rotateX(Math.PI / 2).translate(0, h, 0), 'brass');
      for (let i = 0; i < count; i++) {
        const a = (2 * Math.PI * i) / count;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        put(new THREE.CylinderGeometry(0.014, 0.016, 0.15, 7).translate(r * c, h + 0.115, r * s), 'wax');
        put(new THREE.CylinderGeometry(0.040, 0.018, 0.035, 8).translate(r * c, h + 0.030, r * s), 'brass');
        flames.push(x + r * c, y + h + 0.245, z + r * s);
        bead(0.022, r * c, h - 0.06, r * s);
        bead(0.030, r * c, h - 0.14, r * s);
        if (i % 2 === 0) put(wire([[0, h + 0.5, 0], [r * 0.55 * c, h + 0.20, r * 0.55 * s], [r * c, h, r * s]], 0.008), 'brass');
      }
      // strings from the ring to the middle, above and below
      for (let i = 0; i < count * 2; i++) {
        const a = (Math.PI * (i + 0.5)) / count;
        for (let k = 1; k < 9; k++) {
          const t = k / 9;
          const q = r * (1 - t);
          bead(0.013, q * Math.cos(a), h - (r * 0.62) * Math.sin((t * Math.PI) / 2), q * Math.sin(a));
        }
      }
    }
    bead(0.06, 0, -0.68, 0);
  }
  return { geometry: join(parts), flames };
}

/** A round marble table on one leg, where the candle stands for the number t */
export function table(x: number, z: number, r: number) {
  const high = TABLE_HIGH;
  const leg = new THREE.LatheGeometry(([[0.34, 0], [0.34, 0.05], [0.16, 0.10], [0.07, 0.20], [0.10, 0.34], [0.055, 0.50], [0.09, 0.66], [0.30, high - 0.05]] as const).map(([a, b]) => new THREE.Vector2(a, b)), 28);
  const edge = new THREE.LatheGeometry(([[r - 0.06, high - 0.055], [r, high - 0.040], [r + 0.012, high - 0.018], [r, high + 0.004], [r - 0.022, high + 0.008]] as const).map(([a, b]) => new THREE.Vector2(a, b)), 72);
  return join([solid(leg, 'wood'), solid(edge, 'brass'), solid(new THREE.CircleGeometry(r - 0.02, 72).rotateX(-Math.PI / 2).translate(0, high, 0), 'top')]).translate(x, 0, z);
}
export function candle(size: number) {
  const dish = new THREE.LatheGeometry(([[0, 0.004], [0.072, 0.004], [0.084, 0.022], [0.078, 0.022], [0.066, 0.012], [0.020, 0.014], [0.016, 0.050], [0.026, 0.058], [0.026, 0.064], [0, 0.064]] as const).map(([a, b]) => new THREE.Vector2(a, b)), 28);
  return join([solid(dish, 'brass'), solid(new THREE.CylinderGeometry(0.019, 0.021, 0.20, 12).translate(0, 0.16, 0), 'wax')]).scale(size, size, size);
}
/** Height of the flame above the foot of the candle */
export const WICK = 0.315;
