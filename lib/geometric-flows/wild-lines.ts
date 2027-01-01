import { settle, spread, type Line } from './agate';

/** Closed lines that do not cross themselves, for the agate room to start from */

export const SHAPES = ['coast', 'star', 'flower', 'leaf', 'spiral', 'letter'] as const;
export type Shape = (typeof SHAPES)[number];
type Spot = [number, number];

/** A smooth closed line through the given places */
function through(spots: Spot[], each = 24): number[] {
  const n = spots.length;
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [spots[(i + n - 1) % n], spots[i], spots[(i + 1) % n], spots[(i + 2) % n]];
    // Centripetal spacing, which keeps the line from looping between places
    const gap = (p: Spot, q: Spot) => Math.sqrt(Math.hypot(p[0] - q[0], p[1] - q[1])) || 1e-6;
    const t1 = gap(a, b);
    const t2 = t1 + gap(b, c);
    const t3 = t2 + gap(c, d);
    for (let k = 0; k < each; k++) {
      const t = t1 + ((t2 - t1) * k) / each;
      for (const x of [0, 1]) {
        const a1 = ((t1 - t) * a[x] + t * b[x]) / t1;
        const a2 = ((t2 - t) * b[x] + (t - t1) * c[x]) / (t2 - t1);
        const a3 = ((t3 - t) * c[x] + (t - t2) * d[x]) / (t3 - t2);
        const b1 = ((t2 - t) * a1 + t * a2) / t2;
        const b2 = ((t3 - t) * a2 + (t - t1) * a3) / (t3 - t1);
        out.push(((t2 - t) * b1 + (t - t1) * b2) / (t2 - t1));
      }
    }
  }
  return out;
}

/** The outline of a brush stroke along a path, with a round end at each side */
function stroke(path: (t: number) => Spot, wide: (t: number) => number, steps = 400): number[] {
  const sides: [Spot[], Spot[]] = [[], []];
  const way = (t: number) => { const [a, b] = [path(t - 1e-4), path(t + 1e-4)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const [x, y] = path(t);
    const a = way(t);
    const w = wide(t);
    sides[0].push([x + w * Math.sin(a), y - w * Math.cos(a)]);
    sides[1].push([x - w * Math.sin(a), y + w * Math.cos(a)]);
  }
  const cap = (t: number, turn: number): Spot[] => Array.from({ length: 23 }, (_, i) => {
    const a = way(t) + turn + (Math.PI * (i + 1)) / 24;
    const [x, y] = path(t);
    return [x + wide(t) * Math.cos(a), y + wide(t) * Math.sin(a)];
  });
  return [...sides[0], ...cap(1, -Math.PI / 2), ...sides[1].reverse(), ...cap(0, Math.PI / 2)].flat();
}

/** A bulge towards one direction, or a bay if it reaches inwards: where it points, how far it reaches and how wide it is */
type Cape = [number, number, number];

/** A body with capes and bays of every size, and a little roughness all round. It can be drawn out sideways. */
function island(body: number, capes: Cape[], rough: number, broad: number): number[] {
  const steps = 4000;
  return Array.from({ length: steps }, (_, i) => (2 * Math.PI * i) / steps).flatMap((a) => {
    const fine = Math.cos(17 * a + 1) + 0.7 * Math.cos(29 * a + 2) + 0.5 * Math.cos(43 * a);
    const r = capes.reduce((sum, [at, far, wide]) => sum + far * Math.exp(-((Math.atan2(Math.sin(a - at), Math.cos(a - at)) / wide) ** 2)), body + rough * fine);
    return [broad * r * Math.cos(a), r * Math.sin(a)];
  });
}

const MAKERS: Record<Shape, () => number[]> = {
  /** A broad lopsided body with narrow bays and small capes of every size */
  coast: () => island(0.9, [
    [0.5, 0.5, 0.7], [3.5, 0.25, 0.6], [2.3, -0.1, 0.5],
    [0.03, -0.09, 0.04], [0.75, -0.42, 0.12], [1.11, -0.17, 0.06], [1.46, -0.25, 0.08], [2.1, -0.19, 0.07], [2.29, 0.17, 0.08], [2.86, 0.07, 0.04], [3.41, -0.1, 0.05],
    [3.92, 0.07, 0.04], [4.21, -0.33, 0.1], [4.77, 0.09, 0.05], [5.01, 0.08, 0.05], [5.46, -0.35, 0.1], [5.92, 0.26, 0.1],
  ], 0.01, 1.15),
  star: () => island(0.42, Array.from({ length: 8 }, (_, i): Cape => [(Math.PI * (i + 0.3)) / 4, 0.78 + 0.1 * Math.cos(2.4 * i), 0.2]), 0, 1),
  /** Five petals, each with a small notch, and narrow gaps between them */
  flower: () => Array.from({ length: 4000 }, (_, i) => (2 * Math.PI * i) / 4000).flatMap((a) => {
    const [c, s] = [Math.cos(5 * (a - Math.PI / 2)), Math.sin(5 * (a - Math.PI / 2))];
    const r = 0.46 + 0.66 * (0.5 + 0.5 * c) ** 0.42 - 0.1 * Math.exp(-((Math.atan2(s, c) / 0.55) ** 2));
    return [r * Math.cos(a), r * Math.sin(a)];
  }),
  leaf: () => {
    const half: Spot[] = [[0.05, -1.3], [0.07, -0.62], [0.50, -0.78], [0.42, -0.55], [0.98, -0.22], [0.84, -0.08], [1.12, 0.42], [0.74, 0.36], [0.68, 0.56], [0.34, 0.16], [0.44, 0.94], [0.24, 0.84], [0, 1.3]];
    return through([...half, ...half.slice(0, -1).reverse().map(([x, y]): Spot => [-x, y])]);
  },
  spiral: () => stroke((t) => { const a = 0.6 + 2 * Math.PI * 1.9 * t; const r = 0.16 + 0.98 * t; return [r * Math.cos(a), r * Math.sin(a)]; }, (t) => 0.145 + 0.05 * Math.sin(Math.PI * t)),
  letter: () => stroke((t) => {
    // An S: an arc turning left, then one turning right
    const a = t < 0.5 ? 0.15 * Math.PI + (t / 0.5) * 1.35 * Math.PI : 0.5 * Math.PI - ((t - 0.5) / 0.5) * 1.35 * Math.PI;
    return t < 0.5 ? [0.52 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)] : [0.52 * Math.cos(a), -0.5 + 0.5 * Math.sin(a)];
  }, (t) => 0.17 + 0.05 * Math.sin(Math.PI * t)),
};

/** How many points the room follows */
export const POINTS = 800;

/** The line as evenly spaced points, with area π, turned by an angle */
export function wildLine(shape: Shape, count = POINTS, turn = 0): Line {
  const p = settle(spread(MAKERS[shape](), count));
  for (let i = 0; i < p.length; i += 2) {
    const [x, y] = [p[i], p[i + 1]];
    p[i] = x * Math.cos(turn) - y * Math.sin(turn);
    p[i + 1] = x * Math.sin(turn) + y * Math.cos(turn);
  }
  return p;
}
