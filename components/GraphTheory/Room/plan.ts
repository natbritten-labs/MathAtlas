import type { Link } from '@/lib/graph-theory/routes';
import { cheapest, roadMap, routeTo } from '@/lib/graph-theory/routes';

/**
 * The lie of the land. x runs east and z south, and the river flows west. The river, the islands and the seven
 * bridges are laid out as on the old maps, though not to scale. Streets and houses are made up.
 */
export type Flat = readonly [number, number];

/** Quays stand this high above the water */
export const QUAY = 0.12;
/** Half the side of the square that the plan covers */
export const REACH = 14;

/** Outlines of the four lands, in the order of LANDS */
export const SHORES: readonly (readonly Flat[])[] = [
  [[-30, -30], [-30, -3.5], [-14, -3.3], [-9, -2.86], [-6, -2.76], [-4.4, -2.72], [-2.7, -2.68], [-0.6, -2.7], [1.2, -2.8], [3.6, -2.82], [6.4, -2.74], [9, -2.8], [14, -2.5], [30, -2.2], [30, -30]],
  [[-30, 30], [-30, 3.7], [-14, 3.5], [-9, 3.06], [-6, 2.92], [-4.4, 2.82], [-2.7, 2.76], [-0.6, 2.8], [1.2, 2.92], [3.6, 2.96], [6.4, 2.88], [9, 2.95], [14, 2.7], [30, 2.4], [30, 30]],
  [[-4.42, 0.1], [-4.34, -0.72], [-3.98, -1.26], [-3.62, -1.48], [-2, -1.54], [-0.62, -1.5], [-0.28, -1.26], [-0.2, -0.4], [-0.18, 0.7], [-0.24, 1.26], [-0.56, 1.52], [-2, 1.55], [-3.6, 1.5], [-4.02, 1.24], [-4.36, 0.8]],
  [[0.98, 0.2], [1.0, -1.0], [1.36, -1.52], [2.4, -1.68], [4, -1.74], [6.4, -1.66], [9, -1.5], [14, -1.2], [30, -0.9], [30, 0.9], [14, 1.3], [9, 1.62], [6.4, 1.76], [4, 1.84], [2.2, 1.78], [1.36, 1.6], [1.02, 1.1]],
];

export interface Crossing {
  ends: Link;
  /** Where it meets the first and the second land */
  a: Flat;
  b: Flat;
  stone?: boolean;
}

const over = (x: number, z0: number, z1: number, ends: Link, stone?: boolean): Crossing => ({ ends, a: [x, z0], b: [x, z1], stone });

/** The seven bridges, in the order of BRIDGES, and then one place for a new bridge between each two lands */
export const CROSSINGS: readonly Crossing[] = [
  over(-3.35, -2.76, -1.4, [0, 2], true),
  over(-2.15, -2.76, -1.46, [0, 2]),
  over(-3.35, 2.84, 1.42, [1, 2], true),
  over(-2.15, 2.84, 1.47, [1, 2]),
  over(2.6, -2.88, -1.62, [0, 3]),
  over(2.3, 3.02, 1.71, [1, 3]),
  { ends: [2, 3], a: [-0.26, 0.45], b: [1.06, 0.45] },
  over(-1.2, -2.76, -1.46, [0, 2]),
  over(-1.0, 2.86, 1.47, [1, 2]),
  over(4.1, -2.82, -1.66, [0, 3]),
  over(4.0, 3.02, 1.76, [1, 3]),
  { ends: [2, 3], a: [-0.28, -0.8], b: [1.06, -0.8] },
  over(-4.95, -2.82, 2.94, [0, 1]),
];
/** The first crossing that is only a place for a new bridge */
export const SITES = 7;

/** Streets, each along x or along z */
interface Street { land: number; a: Flat; b: Flat }
const street = (land: number, x0: number, z0: number, x1: number, z1: number): Street => ({ land, a: [x0, z0], b: [x1, z1] });
export const STREETS: readonly Street[] = [
  street(0, -9, -3.02, 11, -3.02), street(0, -11, -4.25, 11.5, -4.25), street(0, -9, -5.5, 10, -5.5), street(0, -8, -6.9, 9, -6.9), street(0, -7, -8.4, 7, -8.4),
  street(0, -4.95, -5.5, -4.95, -2.82), street(0, -3.35, -9, -3.35, -2.76), street(0, -2.15, -5.5, -2.15, -2.76), street(0, -1.2, -3.02, -1.2, -2.76),
  street(0, 0.35, -8.4, 0.35, -3.02), street(0, 2.6, -8.4, 2.6, -2.88), street(0, 4.1, -7, 4.1, -2.82), street(0, 7.6, -6.9, 7.6, -3.02), street(0, -7.8, -5.5, -7.8, -3.02),
  street(1, -9, 3.22, 11, 3.22), street(1, -10, 4.5, 11, 4.5), street(1, -9, 5.8, 10, 5.8), street(1, -7, 7.2, 8, 7.2),
  street(1, -4.95, 2.94, -4.95, 7.2), street(1, -3.35, 2.84, -3.35, 9), street(1, -2.15, 2.84, -2.15, 3.22), street(1, -1, 2.86, -1, 5.8),
  street(1, 0.8, 3.22, 0.8, 7.2), street(1, 2.3, 3.02, 2.3, 7.2), street(1, 4, 3.02, 4, 7.2), street(1, 7.4, 3.22, 7.4, 5.8),
  street(2, -3.35, -1.4, -3.35, 1.42), street(2, -2.15, -1.46, -2.15, 1.47), street(2, -3.35, 0.45, -0.26, 0.45), street(2, -3.35, -0.42, -2.15, -0.42),
  street(2, -3.8, -1.33, -0.42, -1.33), street(2, -3.8, 1.34, -0.42, 1.34), street(2, -0.42, -1.33, -0.42, 1.34), street(2, -0.42, -0.8, -0.28, -0.8),
  street(2, -1.2, -1.46, -1.2, -1.33), street(2, -1, 1.34, -1, 1.47), street(2, -4.14, -0.42, -3.35, -0.42), street(2, -4.14, 0.45, -3.35, 0.45),
  street(3, 1.22, -1.0, 1.22, 1.2), street(3, 1.06, 0.45, 1.22, 0.45), street(3, 1.06, -0.8, 1.22, -0.8), street(3, 1.22, 0, 10, 0),
  street(3, 2.6, -1.62, 2.6, 0), street(3, 2.3, 0, 2.3, 1.71), street(3, 4.1, -1.66, 4.1, 0), street(3, 4, 0, 4, 1.76), street(3, 5.7, -1.4, 5.7, 1.4), street(3, 7.6, -1.3, 7.6, 1.4),
];
export const LANE = 0.1;

const away = (p: Flat, a: Flat, b: Flat) => {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const t = Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz);
};

/** Distance to the water, or on the water the distance to land with a minus sign, and which land is nearest */
export function shore(p: Flat): { inland: number; land: number } {
  let best = { inland: -Infinity, land: 0 };
  SHORES.forEach((outline, land) => {
    let inside = false;
    let d = Infinity;
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const [a, b] = [outline[i], outline[j]];
      if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
      d = Math.min(d, away(p, a, b));
    }
    const inland = inside ? d : -d;
    if (inland > best.inland) best = { inland, land };
  });
  return best;
}

/** For the shaders: distance from the water and distance from the nearest street, over the whole plan */
export function planMap(size: number): Float32Array {
  const map = new Float32Array(size * size * 4);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const p: Flat = [((i + 0.5) / size) * 2 * REACH - REACH, ((j + 0.5) / size) * 2 * REACH - REACH];
      const { inland, land } = shore(p);
      let lane = 1;
      if (inland > 0) for (const s of STREETS) if (s.land === land) lane = Math.min(lane, away(p, s.a, s.b));
      map.set([inland, lane, land, 1], 4 * (j * size + i));
    }
  }
  return map;
}

/** The corners of the streets of all lands, joined up, so that a walker keeps to the streets */
const roads = (() => {
  const corners: Flat[] = [];
  const at = (p: Flat) => {
    const k = corners.findIndex((c) => Math.hypot(c[0] - p[0], c[1] - p[1]) < 1e-6);
    return k < 0 ? corners.push(p) - 1 : k;
  };
  const links: Link[] = [];
  for (const s of STREETS) {
    const upright = s.a[0] === s.b[0];
    const along: Flat[] = [s.a, s.b, ...CROSSINGS.flatMap(({ a, b }) => [a, b]).filter((p) => away(p, s.a, s.b) < 1e-6)];
    for (const o of STREETS) {
      if (o.land !== s.land || (o.a[0] === o.b[0]) === upright) continue;
      const meet: Flat = upright ? [s.a[0], o.a[1]] : [o.a[0], s.a[1]];
      if (away(meet, s.a, s.b) < 1e-6 && away(meet, o.a, o.b) < 1e-6) along.push(meet);
    }
    const axis = upright ? 1 : 0;
    const order = [...new Set(along.sort((p, q) => p[axis] - q[axis]).map(at))];
    for (let i = 1; i < order.length; i++) links.push([order[i - 1], order[i]]);
  }
  const length = links.map(([a, b]) => Math.hypot(corners[a][0] - corners[b][0], corners[a][1] - corners[b][1]));
  return { corners, links, length, map: roadMap(corners.length, links) };
})();

/** The shortest way through the streets between two places on one land, as corners */
export function streetsBetween(from: Flat, to: Flat): Flat[] {
  const { corners, links, length, map } = roads;
  const near = (p: Flat) => corners.reduce((best, c, k) => (Math.hypot(c[0] - p[0], c[1] - p[1]) < Math.hypot(corners[best][0] - p[0], corners[best][1] - p[1]) ? k : best), 0);
  const [a, b] = [near(from), near(to)];
  const route = routeTo(links, cheapest(map, length, a), b) ?? [];
  const way: Flat[] = [corners[a]];
  let at = a;
  for (const k of route) way.push(corners[(at = links[k][0] === at ? links[k][1] : links[k][0])]);
  return way;
}

/** Where a walk waits on each land before it begins: a corner in the open, in sight of a bridge */
export const DOORSTEP: readonly Flat[] = [[-1.2, -3.02], [0.8, 3.22], [-1.0, 1.34], [1.22, 0.45]];

/** Height of a bridge's deck, a part t of the way across */
export function deck({ a, b }: Crossing, t: number): number {
  const long = Math.hypot(a[0] - b[0], a[1] - b[1]);
  return QUAY + 0.012 + Math.min(0.13, 0.085 * long) * 4 * t * (1 - t);
}

/** The four lights and the threads between them, for when the city has gone */
export const LIGHTS: readonly (readonly [number, number, number])[] = [[-0.9, 0.95, -3.25], [-0.9, 0.95, 3.2], [-2.75, 0.95, 0], [3.7, 0.95, 0]];
/** A thread hangs from one light, over its own bridge, to the other light */
export function thread({ ends, a, b }: Crossing, t: number): [number, number, number] {
  const [p, q] = [LIGHTS[ends[0]], LIGHTS[ends[1]]];
  const long = ends[0] === 0 && ends[1] === 1;
  const mid = [(a[0] + b[0]) / 2, 0.42, (a[1] + b[1]) / 2];
  if (long) mid[1] = 0.6;
  return [0, 1, 2].map((i) => {
    const c = 2 * mid[i] - (p[i] + q[i]) / 2;
    return (1 - t) ** 2 * p[i] + 2 * t * (1 - t) * c + t * t * q[i];
  }) as [number, number, number];
}
