/**
 * The best shape of a convex solid, found by way of circles. If every edge of a solid touches a ball, then each
 * corner sees a cap of the ball and each face cuts one out. The rims of these caps are circles that touch or cross at
 * right angles where the edges touch. Conversely the circles give the solid back. They exist for every solid, and in
 * the plane their sizes are the lowest point of a convex function, so Newton's method finds them whatever the solid
 * looked like before (Bobenko and Springborn, "Variational principles for circle patterns and Koebe's theorem", 2004).
 */
import { add, cross, dot, mean, norm, scale, solve, unit, type Vec } from './vec';

/** For each corner of a face: the corner, the face, the edge after it and the edge before it. */
type Kite = [corner: number, face: number, after: number, before: number];

/** Sizes of the circles, as logarithms. Circles numbered in `lines` have become straight lines, and count as infinite. */
function sizes(kites: readonly Kite[], many: number, lines: ReadonlySet<number>): Float64Array {
  const x = new Float64Array(many);
  const pairs = kites.map(([c, f]) => [c, f]).filter(([c, f]) => !lines.has(c) && !lines.has(f));
  const fixed = new Float64Array(many).fill(2 * Math.PI);
  for (const [c, f] of kites) {
    if (lines.has(c)) fixed[f] -= Math.PI;
    if (lines.has(f)) fixed[c] -= Math.PI;
  }
  for (const i of lines) fixed[i] = 0;
  /** What each circle lacks of a full turn. */
  const lack = (at: Float64Array) => {
    const g = fixed.slice();
    for (const [c, f] of pairs) {
      const a = 2 * Math.atan(Math.exp(at[f] - at[c]));
      g[c] -= a;
      g[f] -= Math.PI - a;
    }
    return g;
  };
  const along = (a: Float64Array, b: Float64Array) => a.reduce((s, v, i) => s + v * b[i], 0);
  let g = lack(x);
  for (let round = 0; round < 60; round++) {
    if (g.every((v) => Math.abs(v) < 1e-12)) break;
    // Newton's step: a set of linear equations, solved by conjugate gradients.
    const weight = pairs.map(([c, f]) => 1 / Math.cosh(x[f] - x[c]));
    const sum = new Float64Array(many).fill(1e-300);
    pairs.forEach(([c, f], i) => {
      sum[c] += weight[i];
      sum[f] += weight[i];
    });
    const step = new Float64Array(many);
    // All circles may grow together, which changes nothing. So what is to be shared out has to add up to nothing.
    const rest = g.reduce((s, v) => s + v, 0) / (many - lines.size);
    const r = g.map((v, i) => (lines.has(i) ? 0 : rest - v));
    let z = r.map((v, i) => v / sum[i]);
    let p = z.slice();
    let rz = along(r, z);
    const goal = rz * 1e-20;
    for (let i = 0; i < 2 * many && rz > goal; i++) {
      const q = new Float64Array(many);
      pairs.forEach(([c, f], j) => {
        const flow = weight[j] * (p[c] - p[f]);
        q[c] += flow;
        q[f] -= flow;
      });
      const a = rz / along(p, q);
      if (!(a > 0 && a < 1e6)) break;
      for (let j = 0; j < many; j++) {
        step[j] += a * p[j];
        r[j] -= a * q[j];
      }
      z = r.map((v, j) => v / sum[j]);
      const next = along(r, z);
      p = z.map((v, j) => v + (next / rz) * p[j]);
      rz = next;
    }
    // Not so far that the way leads up again.
    let t = Math.min(1, 3 / Math.max(...step.map(Math.abs)));
    let to = x;
    for (let half = 0; half < 40; half++, t /= 2) {
      to = x.map((v, i) => v + t * step[i]);
      g = lack(to);
      if (along(g, step) <= 1e-13) break;
    }
    x.set(to);
  }
  return x;
}

/** Turns the sphere, by a map that keeps circles circles, until the points on it balance round the middle. */
function balance(points: number[][]) {
  for (let round = 0; round < 200; round++) {
    const m = mean(points);
    if (norm(m) < 1e-14) return;
    const spread = [0, 1, 2].map((i) => [0, 1, 2].map((j) => (i === j ? 1 : 0) - points.reduce((s, p) => s + p[i] * p[j], 0) / points.length));
    const s = solve(spread, m) ?? m;
    const long = norm(s);
    const u = long > 0.6 ? scale(s, 0.6 / long) : s;
    const k = Math.sqrt(1 - dot(u, u));
    points.forEach((p, i) => {
      const d = dot(p, u);
      points[i] = unit(p.map((v, j) => (k * v - u[j] + (d / (1 + k)) * u[j]) / (1 - d)));
    });
  }
}

/** Corners for a solid with these faces (anticlockwise from outside) whose edges all touch the unit ball, balanced round its middle. */
export function onTheBall(faces: readonly (readonly number[])[], corners: number): number[][] {
  const number = new Map<string, number>();
  const edge = (a: number, b: number) => {
    const key = a < b ? `${a},${b}` : `${b},${a}`;
    if (!number.has(key)) number.set(key, number.size);
    return number.get(key)!;
  };
  // Circles 0 … corners − 1 belong to the corners, the others to the faces.
  const kites = faces.flatMap((f, k) => f.map((c, i): Kite => [c, corners + k, edge(c, f[(i + 1) % f.length]), edge(c, f[(i + f.length - 1) % f.length])]));
  // The point where the first edge touches goes to infinity, and its four circles become the sides of a rectangle.
  const lines = new Set(kites.filter(([, , a, b]) => a === 0 || b === 0).flatMap(([c, f, a]) => (a === 0 ? [c, f] : [f])));
  const many = corners + faces.length;
  const radius = sizes(kites, many, lines).map(Math.exp);
  // Going round a circle, each edge leads to the kite that begins with it.
  const from = Array.from({ length: many }, () => new Map<number, Kite>());
  for (const k of kites) {
    from[k[0]].set(k[2], k);
    from[k[1]].set(k[3], k);
  }
  const touch: number[][] = [];
  const placed = new Set<number>(lines);
  const first = from.findIndex((_, i) => !lines.has(i));
  placed.add(first);
  const queue: { circle: number; at: number[]; edge: number; angle: number }[] = [{ circle: first, at: [0, 0], edge: from[first].keys().next().value!, angle: 0 }];
  for (const { circle, at, edge: start, angle } of queue) {
    let [e, turn] = [start, angle];
    do {
      const r = radius[circle];
      touch[e] ??= [at[0] + r * Math.cos(turn), at[1] + r * Math.sin(turn)];
      const [c, f, after, before] = from[circle].get(e)!;
      const other = circle === c ? f : c;
      const half = lines.has(other) ? Math.PI / 2 : Math.atan(radius[other] / r);
      if (!placed.has(other)) {
        placed.add(other);
        const away = Math.hypot(r, radius[other]);
        const centre = [at[0] + away * Math.cos(turn + half), at[1] + away * Math.sin(turn + half)];
        // Seen from the other circle, its kite begins with the edge where this one ends.
        const next = circle === c ? before : after;
        queue.push({ circle: other, at: centre, edge: next, angle: turn + 2 * half + Math.PI / 2 });
      }
      turn += 2 * half;
      e = circle === c ? before : after;
    } while (e !== start);
  }
  // From the plane to the sphere, with the point at infinity on top.
  const known = touch.filter(Boolean);
  const middle = mean(known);
  const size = known.reduce((s, p) => s + Math.hypot(p[0] - middle[0], p[1] - middle[1]), 0) / known.length;
  const ball = Array.from({ length: number.size }, (_, e) => {
    if (!touch[e]) return [0, 0, 1];
    const [a, b] = [(touch[e][0] - middle[0]) / size, (touch[e][1] - middle[1]) / size];
    const q = a * a + b * b + 1;
    return [(2 * a) / q, (-2 * b) / q, (q - 2) / q];
  });
  balance(ball);
  // A corner is the tip of the cone that touches the ball along its circle.
  return Array.from({ length: corners }, (_, c) => {
    const rim = [...from[c].keys()];
    const loop: number[][] = [];
    for (let e = rim[0], i = 0; i < rim.length; i++, e = from[c].get(e)![3]) loop.push(ball[e]);
    const n = unit(loop.reduce<number[]>((s, p, i) => add(s, cross(p, loop[(i + 1) % loop.length])), [0, 0, 0]));
    return scale(n, 1 / dot(n, mean(loop)));
  });
}

/** Turns a set of points, without mirroring it, until it lies as close as possible to another (Horn, 1987). */
export function turnTowards(points: readonly Vec[], goal: readonly Vec[]): number[][] {
  const s = [0, 1, 2].map((i) => [0, 1, 2].map((j) => points.reduce((t, p, k) => t + p[i] * goal[k][j], 0)));
  const [[a, b, c], [d, e, f], [g, h, i]] = s;
  let m = [[a + e + i, f - h, g - c, b - d], [f - h, a - e - i, b + d, c + g], [g - c, b + d, e - a - i, f + h], [b - d, c + g, f + h, i - a - e]];
  // The direction that grows most when the matrix is applied again and again.
  const shift = Math.max(...m.flat().map(Math.abs)) * 4 || 1;
  m = m.map((r, y) => r.map((v, x) => v + (x === y ? shift : 0)));
  for (let round = 0; round < 60; round++) {
    const top = Math.max(...m.flat().map(Math.abs));
    m = m.map((r) => r.map((_, x) => r.reduce((t, v, k) => t + (v / top) * (m[k][x] / top), 0)));
  }
  const [w, x, y, z] = unit(m.reduce((best, r) => (norm(r) > norm(best) ? r : best)));
  const turn = [[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]];
  return points.map((p) => turn.map((r) => dot(r, p)));
}
