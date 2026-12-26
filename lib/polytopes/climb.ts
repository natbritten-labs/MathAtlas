/** Linear programs climbed along edges, through the middle, and by shrinking ellipses. */
import { dot, norm, solve, type Vec } from './vec';

/** Maximise goal·x where rows[i]·x ≤ limits[i]. */
export interface Program {
  rows: readonly Vec[];
  limits: readonly number[];
  goal: Vec;
}
export type Rule = 'dantzig' | 'steepest' | 'greatest' | 'bland' | 'random';
export const RULES: { id: Rule; name: string; says: string }[] = [
  { id: 'dantzig', name: 'Dantzig', says: 'take the edge with the largest rate in the units the walls are written in' },
  { id: 'steepest', name: 'Steepest', says: 'take the edge that points most nearly along the goal' },
  { id: 'greatest', name: 'Greatest gain', says: 'try every edge to its end and take the one that climbs highest' },
  { id: 'bland', name: 'First on the list', says: 'take the first edge that climbs, by the number of its wall (Bland)' },
  { id: 'random', name: 'Random', says: 'take any edge that climbs, by lot' },
];
export interface Climb {
  /** Corners visited, first to last. */
  path: number[][];
  /** For each corner the walls that meet there. */
  bases: number[][];
  end: 'top' | 'unbounded' | 'gave up';
}
/** Edges leaving a corner where exactly d chosen walls meet: along edge j all chosen walls but the j-th stay tight. */
function leaving(p: Program, basis: readonly number[]): number[][] | null {
  const a = basis.map((i) => p.rows[i]);
  const out: number[][] = [];
  for (let j = 0; j < basis.length; j++) {
    const e = solve(a, basis.map((_, i) => (i === j ? -1 : 0)));
    if (!e) return null;
    out.push(e);
  }
  return out;
}
/** The simplex method from a corner given by its walls. `most` caps the number of steps. */
export function climb(p: Program, start: readonly number[], rule: Rule, rnd: () => number = Math.random, most = 20000): Climb {
  let basis = start.slice();
  let at = solve(basis.map((i) => p.rows[i]), basis.map((i) => p.limits[i]));
  if (!at) return { path: [], bases: [], end: 'gave up' };
  const path = [at];
  const bases = [basis.slice()];
  const size = Math.max(1, ...p.limits.map(Math.abs));
  while (path.length <= most) {
    const edges = leaving(p, basis);
    if (!edges) return { path, bases, end: 'gave up' };
    const options = edges.flatMap((e, j) => {
      const rate = dot(p.goal, e);
      return rate > 1e-9 * norm(p.goal) * norm(e) ? [{ j, e, rate }] : [];
    });
    if (!options.length) return { path, bases, end: 'top' };
    const reach = (e: Vec) => {
      let best = Infinity;
      let wall = -1;
      for (let i = 0; i < p.rows.length; i++) {
        if (basis.includes(i)) continue;
        const speed = dot(p.rows[i], e);
        if (speed <= 1e-12 * norm(e) * norm(p.rows[i])) continue;
        const t = Math.max(0, (p.limits[i] - dot(p.rows[i], at!)) / speed);
        if (t < best - 1e-12 * size) [best, wall] = [t, i];
      }
      return { t: best, wall };
    };
    const score = { dantzig: (o: (typeof options)[0]) => o.rate, steepest: (o: (typeof options)[0]) => o.rate / norm(o.e), greatest: (o: (typeof options)[0]) => o.rate * reach(o.e).t, bland: (o: (typeof options)[0]) => -basis[o.j], random: () => rnd() }[rule];
    let pick = options[0];
    let best = -Infinity;
    for (const o of options) {
      const s = score(o);
      if (s > best * (best > 0 ? 1 + 1e-12 : 1)) [best, pick] = [s, o];
    }
    const { t, wall } = reach(pick.e);
    if (wall < 0) return { path, bases, end: 'unbounded' };
    basis = basis.slice();
    basis[pick.j] = wall;
    at = solve(basis.map((i) => p.rows[i]), basis.map((i) => p.limits[i])) ?? at.map((v, i) => v + t * pick.e[i]);
    path.push(at);
    bases.push(basis.slice());
  }
  return { path, bases, end: 'gave up' };
}

/**
 * The cube of Klee and Minty: each side leans a little on the one before, and each pair of walls is written in
 * larger units than the last, so that Dantzig's rule always takes the smallest climb. `lean` is between 0 and ½.
 */
export function kleeMinty(n: number, lean = 0.3): Program {
  const rows: number[][] = [];
  const limits: number[] = [];
  const row = (f: (j: number) => number) => Array.from({ length: n }, (_, j) => f(j));
  // The rate along an edge is 1 over the unit of the wall that is left, so later walls get larger units.
  const unit = (i: number) => (0.5 * lean) ** -i;
  for (let i = 0; i < n; i++) {
    const k = 1 / unit(i);
    rows.push(row((j) => (j === i ? -1 : j === i - 1 ? lean : 0) / k), row((j) => (j === i ? 1 : j === i - 1 ? lean : 0) / k));
    limits.push(0, 1 / k);
  }
  return { rows, limits, goal: row((j) => (j === n - 1 ? 1 : 0)) };
}
export const kleeMintyStart = (n: number) => Array.from({ length: n }, (_, i) => 2 * i);
/** Every wall moved by a random amount, in proportion to its own size. */
export function shake(p: Program, amount: number, normal: () => number): Program {
  const rows = p.rows.map((r) => {
    const k = Math.max(...r.map(Math.abs));
    return r.map((v) => v + amount * k * normal());
  });
  return { ...p, rows, limits: p.limits.map((b, i) => b + amount * Math.max(...p.rows[i].map(Math.abs)) * normal()) };
}
/** A corner of the program reached from the first walls, if they meet in an allowed corner. */
export function startsAt(p: Program, basis: readonly number[]): boolean {
  const x = solve(basis.map((i) => p.rows[i]), basis.map((i) => p.limits[i]));
  return !!x && p.rows.every((r, i) => dot(r, x) <= p.limits[i] + 1e-9 * (1 + Math.abs(p.limits[i])));
}
/** A random program with x ≥ 0 and m more walls at random slants that all leave the origin inside. The start is the origin. */
export function randomProgram(d: number, m: number, rnd: () => number): Program {
  const rows: number[][] = Array.from({ length: d }, (_, i) => Array.from({ length: d }, (_v, j) => (i === j ? -1 : 0)));
  const limits: number[] = rows.map(() => 0);
  for (let k = 0; k < m; k++) {
    rows.push(Array.from({ length: d }, () => 0.05 + rnd()));
    limits.push(0.5 + rnd());
  }
  return { rows, limits, goal: Array.from({ length: d }, () => 0.2 + rnd()) };
}

/** The point that balances goal·x against a logarithmic push from every wall, by Newton's method from a point inside. Null if it is lost. */
export function balance(p: Program, weight: number, from: Vec, rounds = 60): { at: number[]; steps: number } | null {
  let x = from.slice();
  const n = x.length;
  const slack = (y: Vec) => p.rows.map((r, i) => p.limits[i] - dot(r, y));
  if (slack(x).some((s) => s <= 0)) return null;
  const value = (y: Vec) => weight * dot(p.goal, y) + slack(y).reduce((s, v) => s + (v > 0 ? Math.log(v) : -Infinity), 0);
  for (let k = 0; k < rounds; k++) {
    const s = slack(x);
    const g = p.goal.map((c, j) => weight * c - p.rows.reduce((t, r, i) => t + r[j] / s[i], 0));
    const h = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_b, b) => p.rows.reduce((t, r, i) => t + (r[a] * r[b]) / (s[i] * s[i]), 0)));
    const step = solve(h, g, 1e-300);
    if (!step || step.some((v) => !Number.isFinite(v))) return null;
    const gain = dot(g, step);
    if (gain < 1e-14) return { at: x, steps: k };
    let t = gain > 0.25 ? 1 / (1 + Math.sqrt(gain)) : 1;
    const now = value(x);
    while (t > 1e-12 && !(value(x.map((v, i) => v + t * step[i])) >= now)) t /= 2;
    if (t <= 1e-12) return { at: x, steps: k };
    x = x.map((v, i) => v + t * step[i]);
  }
  return { at: x, steps: rounds };
}
/** The path of such points as the goal weighs more and more. It starts at the walls' balance and ends near the best corner. */
export function centralPath(p: Program, inside: Vec, factor = 1.6, precision = 1e-4): { path: number[][]; steps: number } | null {
  const first = balance(p, 0, inside);
  if (!first) return null;
  const path = [first.at];
  let steps = first.steps;
  let w = 0.05 / norm(p.goal);
  // The point at weight w falls short of the best by at most (number of walls) / w.
  const span = Math.max(1e-9, ...p.limits.map(Math.abs));
  for (let i = 0; i < 200; i++, w *= factor) {
    const next = balance(p, w, path[path.length - 1]);
    if (!next) break;
    steps += next.steps;
    path.push(next.at);
    if (p.rows.length / w < precision * span * norm(p.goal)) break;
  }
  return { path, steps };
}

export interface Ellipse {
  centre: number[];
  /** Points centre + z with z·shape⁻¹·z ≤ 1. */
  shape: number[][];
}
/** One step of the ellipsoid method in the plane: the smallest ellipse round the half kept by n·x ≤ n·centre. */
export function halve({ centre, shape }: Ellipse, n: Vec): Ellipse {
  const d = centre.length;
  const pn = shape.map((r) => dot(r, n));
  const l = Math.sqrt(Math.max(1e-300, dot(n, pn)));
  const b = pn.map((v) => v / l);
  const k = (d * d) / (d * d - 1);
  return { centre: centre.map((c, i) => c - b[i] / (d + 1)), shape: shape.map((r, i) => r.map((v, j) => k * (v - (2 / (d + 1)) * b[i] * b[j]))) };
}
export const ellipseArea = ({ shape: [[a, b], [c, d]] }: Ellipse) => Math.PI * Math.sqrt(Math.max(0, a * d - b * c));
/** What one step does to the area at least: a factor that depends only on the dimension. */
export const halvingFactor = (d: number) => (d / (d + 1)) * (d * d / (d * d - 1)) ** ((d - 1) / 2);
/** The smallest ellipse round some points (Khachiyan's method), a hair larger so that all are inside. */
export function roundEllipse(pts: readonly Vec[], tolerance = 1e-7): Ellipse | null {
  const n = pts.length;
  const d = pts[0]?.length ?? 0;
  if (n < d + 1) return null;
  let u = new Array<number>(n).fill(1 / n);
  const lift = pts.map((p) => [...p, 1]);
  for (let k = 0; k < 20000; k++) {
    const m = Array.from({ length: d + 1 }, (_, a) => Array.from({ length: d + 1 }, (_b, b) => lift.reduce((s, q, i) => s + u[i] * q[a] * q[b], 0)));
    const inv = Array.from({ length: d + 1 }, (_, j) => solve(m, Array.from({ length: d + 1 }, (_v, i) => (i === j ? 1 : 0)), 1e-14));
    if (inv.some((r) => !r)) return null;
    const w = lift.map((q) => dot(q, inv.map((r) => dot(r!, q))));
    // Move weight to the point farthest out, or away from the nearest one that still has some.
    let far = 0;
    let near = -1;
    w.forEach((v, i) => {
      if (v > w[far]) far = i;
      if (u[i] > 1e-12 && (near < 0 || v < w[near])) near = i;
    });
    const [over, under] = [w[far] / (d + 1) - 1, 1 - w[near] / (d + 1)];
    if (Math.max(over, under) < tolerance) break;
    const i = over > under ? far : near;
    let step = (w[i] - d - 1) / ((d + 1) * (w[i] - 1));
    if (i === near && over <= under) step = Math.max(step, -u[i] / (1 - u[i]));
    u = u.map((v, j) => (1 - step) * v + (j === i ? step : 0));
  }
  const centre = Array.from({ length: d }, (_, a) => pts.reduce((s, p, i) => s + u[i] * p[a], 0));
  const shape = Array.from({ length: d }, (_, a) => Array.from({ length: d }, (_b, b) => d * (pts.reduce((s, p, i) => s + u[i] * p[a] * p[b], 0) - centre[a] * centre[b])));
  return { centre, shape: shape.map((r) => r.map((v) => v * (1 + 1e-6))) };
}
/** Points round the border of an ellipse in the plane, scaled about its centre. */
export function ellipseLoop({ centre: [x, y], shape: [[a, b], [, d]] }: Ellipse, scaleBy = 1, n = 96): [number, number][] {
  // The Cholesky factor of the shape carries the unit circle to the ellipse.
  const l = Math.sqrt(Math.max(1e-300, a));
  const m = b / l;
  const k = Math.sqrt(Math.max(0, d - m * m));
  return Array.from({ length: n }, (_, i) => {
    const [c, s] = [scaleBy * Math.cos((2 * Math.PI * i) / n), scaleBy * Math.sin((2 * Math.PI * i) / n)];
    return [x + l * c, y + m * c + k * s];
  });
}
