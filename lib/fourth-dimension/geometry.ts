export type Point = [number, number, number, number];
export type Edge = [number, number];
export interface Shape {
  points: Point[];
  edges: Edge[];
}
export const planes = ['XY', 'XZ', 'YZ', 'XW', 'YW', 'ZW'] as const;
const axes = [
  [0, 1],
  [0, 2],
  [1, 2],
  [0, 3],
  [1, 3],
  [2, 3],
];
export function rotate(p: Point, angles: number[]): Point {
  const q: Point = [...p];
  angles.forEach((angle, k) => {
    const [i, j] = axes[k],
      a = (angle * Math.PI) / 180,
      c = Math.cos(a),
      s = Math.sin(a);
    [q[i], q[j]] = [c * q[i] - s * q[j], s * q[i] + c * q[j]];
  });
  return q;
}
export function project([x, y, z, w]: Point, mode: number): Point {
  const r = Math.hypot(x, y, z, w);
  // Stereographic projection of the directions on the unit 3-sphere.
  const scale = mode === 0 ? 1 : mode === 1 ? 2 / (2 - w) : 1 / Math.max(1e-9, r - w);
  return [x * scale, y * scale, z * scale, w];
}
export function cube(n = 4): Shape {
  const points: Point[] = [],
    edges: Edge[] = [];
  for (let i = 0; i < 2 ** n; i++) {
    const p: Point = [0, 0, 0, 0];
    for (let k = 0; k < n; k++) {
      const sign = i & (1 << k) ? 1 : -1;
      if (sign === 1) edges.push([i ^ (1 << k), i]);
      if (k < 4) p[k] = sign / Math.sqrt(n);
      else for (let j = 0; j < 4; j++) p[j] += (sign * Math.sin((k + 1) * (j + 1))) / Math.sqrt(2 * n);
    }
    points.push(p);
  }
  return { points, edges };
}
function regular(points: Point[]): Shape {
  const edges: Edge[] = [];
  const distance = (a: Point, b: Point) => a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0);
  const d = Math.min(...points.slice(1).map((p) => distance(p, points[0])));
  points.forEach((p, i) => {
    for (let j = 0; j < i; j++) if (Math.abs(distance(p, points[j]) - d) < 1e-8) edges.push([j, i]);
  });
  return { points, edges };
}
function cross() {
  return Array.from(
    { length: 8 },
    (_, i) => [0, 1, 2, 3].map((j) => (j === i >> 1 ? (i % 2 ? 1 : -1) : 0)) as Point,
  );
}
function sixHundred() {
  const phi = (1 + Math.sqrt(5)) / 2;
  const points = [...cross(), ...cube().points];
  // 12 even permutations, each with eight independent sign choices.
  for (let a = 0; a < 4; a++)
    for (let b = 0; b < 4; b++)
      for (let c = 0; c < 4; c++) {
        if (new Set([a, b, c]).size !== 3) continue;
        const perm = [a, b, c, 6 - a - b - c];
        if (perm.reduce((n, x, i) => n + perm.slice(i + 1).filter((y) => y < x).length, 0) % 2) continue;
        for (const i of [-1, 1])
          for (const j of [-1, 1])
            for (const k of [-1, 1])
              points.push(perm.map((t) => [0, i / 2, (j * phi) / 2, k / (2 * phi)][t]) as Point);
      }
  return regular(points);
}
function dual({ points, edges }: Shape) {
  // Each tetrahedral facet is a four-clique. Its radial center is a dual vertex.
  const near = points.map(() => new Set<number>());
  edges.forEach(([a, b]) => near[a].add(b));
  const centers: Point[] = [];
  near.forEach((neighbors, a) => {
    for (const b of neighbors)
      for (const c of near[b])
        if (neighbors.has(c))
          for (const d of near[c])
            if (neighbors.has(d) && near[b].has(d)) {
              const v = points[a].map((x, i) => x + points[b][i] + points[c][i] + points[d][i]);
              const r = Math.hypot(...v);
              centers.push(v.map((x) => x / r) as Point);
            }
  });
  return regular(centers);
}
export const solids = ['5-cell', 'Tesseract', '16-cell', '24-cell', '120-cell', '600-cell'];
const cache = new Map<number, Shape>();
export function solid(i: number): Shape {
  if (!cache.has(i)) {
    const simplex: Point[] = cube(3)
      .points.filter(([x, y, z]) => x * y * z > 0)
      .map(([x, y, z]) => {
        const s = Math.sqrt(15) / 4;
        return [x * s, y * s, z * s, -0.25];
      });
    simplex.push([0, 0, 0, 1]);
    cache.set(
      i,
      i === 0
        ? regular(simplex)
        : i === 1
          ? cube()
          : i === 2
            ? regular(cross())
            : i === 3
              ? regular([...cross(), ...cube().points])
              : i === 4
                ? dual(solid(5))
                : sixHundred(),
    );
  }
  return cache.get(i)!;
}

// Intersect every square face with w = h. Deduplicate shared edges and
// preserve the boundary of faces lying entirely in the cutting plane.
export function slice(angles: number[], h: number): Shape {
  const vs = solid(1).points.map((p) => rotate(p, angles));
  const points: Point[] = [],
    edges: Edge[] = [];
  const index = (p: Point) => {
    const i = points.findIndex((q) => q.every((v, j) => Math.abs(v - p[j]) < 1e-8));
    return i >= 0 ? i : points.push(p) - 1;
  };
  const link = (a: number, b: number) => {
    if (a !== b && !edges.some(([i, j]) => (i === a && j === b) || (i === b && j === a))) edges.push([a, b]);
  };
  for (const a of [1, 2, 4, 8])
    for (const b of [1, 2, 4, 8])
      if (a < b)
        for (let i = 0; i < 16; i++)
          if (!(i & (a | b))) {
            const ids = [i, i + a, i + a + b, i + b],
              hits = new Set<number>();
            ids.forEach((id, j) => {
              const p = vs[id],
                q = vs[ids[(j + 1) % 4]],
                u = p[3] - h,
                v = q[3] - h;
              if (Math.abs(u) < 1e-9) hits.add(index(p));
              if (Math.abs(u) < 1e-9 && Math.abs(v) < 1e-9) link(index(p), index(q));
              if (u * v < 0) hits.add(index(p.map((x, k) => x + ((q[k] - x) * u) / (u - v)) as Point));
            });
            if (hits.size === 2) {
              const [x, y] = hits;
              link(x, y);
            }
          }
  return { points, edges };
}
export function loop(fn: (t: number) => Point, n = 128): Shape {
  return {
    points: Array.from({ length: n }, (_, i) => fn((i * 2 * Math.PI) / n)),
    edges: Array.from({ length: n }, (_, i) => [i, (i + 1) % n]),
  };
}
export function combine(shapes: Shape[]): Shape {
  const points: Point[] = [],
    edges: Edge[] = [];
  for (const s of shapes) {
    const start = points.length;
    for (const [a, b] of s.edges) edges.push([a + start, b + start]);
    points.push(...s.points);
  }
  return { points, edges };
}
export function sphere(h: number) {
  const r = Math.sqrt(Math.max(0, 1 - h * h));
  return combine(
    Array.from({ length: 10 }, (_, i) =>
      loop(
        (t) => [
          r * Math.cos(t) * Math.cos((i * Math.PI) / 10),
          r * Math.cos(t) * Math.sin((i * Math.PI) / 10),
          r * Math.sin(t),
          h,
        ],
        64,
      ),
    ),
  );
}
