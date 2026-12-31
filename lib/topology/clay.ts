/**
 * The skin of the porcelain as one triangle mesh, carried from the vessel to its simple form.
 *
 * The mesh is laid once. After that no triangle is added, removed or joined to another: each corner
 * has its own path, so a brushstroke keeps to its own patch of glaze.
 */
import { BALL, BESIDE, LOW, onLoop, type Arc, type Field, type Thrown } from './porcelain';

const STEP = 1e-3;

/** Slope of the field at a point, into g. Returns its value there. */
function slope(f: Field, x: number, y: number, z: number, g: Float64Array): number {
  const h = STEP;
  g[0] = (f(x + h, y, z) - f(x - h, y, z)) / (2 * h);
  g[1] = (f(x, y + h, z) - f(x, y - h, z)) / (2 * h);
  g[2] = (f(x, y, z + h) - f(x, y, z - h)) / (2 * h);
  return f(x, y, z);
}

/** Moves points onto the skin along the slope */
function settle(f: Field, p: Float64Array, rounds: number, from = 0) {
  const g = new Float64Array(3);
  for (let i = from; i < p.length; i += 3) {
    for (let k = 0; k < rounds; k++) {
      const v = slope(f, p[i], p[i + 1], p[i + 2], g);
      const s = g[0] * g[0] + g[1] * g[1] + g[2] * g[2];
      if (s < 1e-12) break;
      const d = Math.max(-0.05, Math.min(0.05, v / Math.sqrt(s))) / Math.sqrt(s);
      p[i] -= d * g[0]; p[i + 1] -= d * g[1]; p[i + 2] -= d * g[2];
      if (Math.abs(v) < 1e-7) break;
    }
  }
}

type Box = [number, number, number, number, number, number];

/** The twelve edges of a cell, by its corners: along x, then y, then z */
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
/** For each face, its corners in order round it */
const FACES = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]];
const edgeOf = (a: number, b: number) => EDGES.findIndex(([p, q]) => (p === a && q === b) || (p === b && q === a));
const FACE_EDGES = FACES.map((c) => c.map((v, i) => edgeOf(v, c[(i + 1) % 4])));

/**
 * A mesh of the skin inside a box, with a corner for each sheet of the skin that passes through a cell.
 * Two sheets that share a cell, as the two sides of a thin wall can, stay apart.
 */
export function meshOf(f: Field, box: Box, cell: number): { points: Float64Array; triangles: number[] } {
  const [nx, ny, nz] = [0, 1, 2].map((k) => Math.ceil((box[k + 3] - box[k]) / cell) + 1);
  const at = (i: number, j: number, k: number) => (k * ny + j) * nx + i;
  const v = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    v[at(i, j, k)] = f(box[0] + i * cell, box[1] + j * cell, box[2] + k * cell);
  }
  const cells = new Map<number, Int32Array>(); // the corner on each edge of a cell
  const points: number[] = [];
  const c = new Float64Array(8);
  const sheet = new Int32Array(12);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let inside = 0;
    for (let m = 0; m < 8; m++) {
      c[m] = v[at(i + (m & 1), j + ((m >> 1) & 1), k + (m >> 2))];
      if (c[m] < 0) inside++;
    }
    if (!inside || inside === 8) continue;
    // Edges that the same sheet crosses are linked across the faces
    for (let e = 0; e < 12; e++) sheet[e] = c[EDGES[e][0]] < 0 === c[EDGES[e][1]] < 0 ? -1 : e;
    const link = (a: number, b: number) => {
      const [from, to] = [sheet[a], sheet[b]];
      if (from !== to) for (let e = 0; e < 12; e++) if (sheet[e] === from) sheet[e] = to;
    };
    FACE_EDGES.forEach((edges, side) => {
      const cut = edges.filter((e) => sheet[e] >= 0);
      if (cut.length === 2) link(cut[0], cut[1]);
      // Clay at two opposite corners of a face only: keep the two pieces apart
      else if (cut.length === 4) for (let q = 0; q < 4; q++) if (c[FACES[side][q]] < 0) link(edges[q], edges[(q + 3) % 4]);
    });
    const ids = new Int32Array(12).fill(-1);
    for (let root = 0; root < 12; root++) {
      let [x, y, z, n] = [0, 0, 0, 0];
      for (let e = 0; e < 12; e++) {
        if (sheet[e] !== root) continue;
        const [a, b] = EDGES[e];
        const t = c[a] / (c[a] - c[b]);
        x += (a & 1) + t * ((b & 1) - (a & 1));
        y += ((a >> 1) & 1) + t * (((b >> 1) & 1) - ((a >> 1) & 1));
        z += (a >> 2) + t * ((b >> 2) - (a >> 2));
        n++;
        ids[e] = points.length / 3;
      }
      if (n) points.push(box[0] + (i + x / n) * cell, box[1] + (j + y / n) * cell, box[2] + (k + z / n) * cell);
    }
    cells.set(at(i, j, k), ids);
  }
  const triangles: number[] = [];
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (flip) [b, d] = [d, b];
    const gap = (p: number, q: number) => Math.hypot(points[3 * p] - points[3 * q], points[3 * p + 1] - points[3 * q + 1], points[3 * p + 2] - points[3 * q + 2]);
    if (gap(a, c) < gap(b, d)) triangles.push(a, b, c, a, c, d);
    else triangles.push(a, b, d, b, c, d);
  };
  const id = (i: number, j: number, k: number, e: number) => cells.get(at(i, j, k))![e];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = v[at(i, j, k)] < 0;
    if (s !== v[at(i + 1, j, k)] < 0) quad(id(i, j - 1, k - 1, 3), id(i, j, k - 1, 2), id(i, j, k, 0), id(i, j - 1, k, 1), !s);
    if (s !== v[at(i, j + 1, k)] < 0) quad(id(i - 1, j, k - 1, 7), id(i - 1, j, k, 5), id(i, j, k, 4), id(i, j, k - 1, 6), !s);
    if (s !== v[at(i, j, k + 1)] < 0) quad(id(i - 1, j - 1, k, 11), id(i, j - 1, k, 10), id(i, j, k, 8), id(i - 1, j, k, 9), !s);
  }
  return { points: Float64Array.from(points), triangles };
}

/** Halves the edges that are long on the finished vessel, or along which it turns too much, as at a thin rim */
function refine(mesh: { points: Float64Array; triangles: number[] }, seen: Float64Array, normals: Float64Array, most: number, shortest: number, longest: number) {
  const points = Array.from(mesh.points);
  const halves = new Map<number, number>();
  const half = (a: number, b: number) => {
    const key = Math.min(a, b) * 2 ** 24 + Math.max(a, b);
    const known = halves.get(key);
    if (known !== undefined) return known;
    let [turn, long] = [0, 0];
    for (let k = 0; k < 3; k++) {
      long += (seen[3 * a + k] - seen[3 * b + k]) ** 2;
      turn += normals[3 * a + k] * normals[3 * b + k];
    }
    let id = -1;
    if (long > longest * longest || (turn < Math.cos(most) && long > shortest * shortest)) {
      id = points.length / 3;
      for (let k = 0; k < 3; k++) points.push((points[3 * a + k] + points[3 * b + k]) / 2);
    }
    halves.set(key, id);
    return id;
  };
  const triangles: number[] = [];
  const old = mesh.triangles;
  for (let i = 0; i < old.length; i += 3) {
    let [a, b, c] = [old[i], old[i + 1], old[i + 2]];
    let [ab, bc, ca] = [half(a, b), half(b, c), half(c, a)];
    // Turn the triangle until its halved edges come first
    for (let k = 0; k < 2 && (ab < 0 || (ca >= 0 && bc < 0)); k++) [a, b, c, ab, bc, ca] = [b, c, a, bc, ca, ab];
    if (ab < 0) triangles.push(a, b, c);
    else if (bc < 0) triangles.push(a, ab, c, ab, b, c);
    else if (ca < 0) triangles.push(a, ab, c, ab, bc, c, ab, b, bc);
    else triangles.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
  }
  return { points: Float64Array.from(points), triangles };
}

/** The box a filled vessel fits in, softened by b, with room to spare */
export function boxOf(one: Thrown, b = 0): Box {
  let wide = 0.5;
  for (let i = 0; i <= 40; i++) wide = Math.max(wide, one.outside((one.top * i) / 40));
  const box: Box = [-wide, -0.1, -wide, wide, Math.max(1, one.top), wide];
  for (const l of one.loops(b)) {
    box[1] = Math.min(box[1], l.y - l.b - l.tube);
    const reach = l.a + l.tube + Math.abs(l.lean ?? 0) * l.b;
    box[0] = Math.min(box[0], l.x - reach);
    box[3] = Math.max(box[3], l.x + reach);
    box[4] = Math.max(box[4], l.y + l.b + l.tube);
  }
  return box.map((v, i) => v + (i < 3 ? -0.08 : 0.08)) as Box;
}

/** Which corners each corner is joined to, one list after another */
function neighbours(count: number, triangles: number[]) {
  const first = new Uint32Array(count + 1);
  for (const a of triangles) first[a + 1]++;
  for (let i = 0; i < count; i++) first[i + 1] += first[i];
  const next = first.slice();
  const list = new Uint32Array(triangles.length);
  // Round a closed skin each corner starts exactly one edge of every triangle it is in
  for (let i = 0; i < triangles.length; i += 3) for (let k = 0; k < 3; k++) list[next[triangles[i + k]]++] = triangles[i + ((k + 1) % 3)];
  // How much each neighbour counts: all the same
  const share = new Float64Array(list.length);
  for (let i = 0; i < count; i++) share.fill(1 / (first[i + 1] - first[i]), first[i], first[i + 1]);
  return { first, list, share };
}

/**
 * Shares for which every corner of the mesh p already is the middle of its neighbours (mean value weights).
 * Smoothing with them irons out bends without shifting corners, and the painting on them, against each other.
 */
function keepPlace(web: ReturnType<typeof neighbours>, p: Float64Array, triangles: number[]) {
  const { first, list, share } = web;
  share.fill(0);
  const add = (i: number, j: number, w: number) => { let e = first[i]; while (list[e] !== j) e++; share[e] += w; };
  for (let t = 0; t < triangles.length; t += 3) for (let k = 0; k < 3; k++) {
    const [a, b, c] = [triangles[t + k], triangles[t + ((k + 1) % 3)], triangles[t + ((k + 2) % 3)]];
    const u = [0, 1, 2].map((j) => p[3 * b + j] - p[3 * a + j]);
    const v = [0, 1, 2].map((j) => p[3 * c + j] - p[3 * a + j]);
    const [lu, lv] = [Math.hypot(...u) || 1e-9, Math.hypot(...v) || 1e-9];
    const cos = Math.max(-0.99, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / lu / lv));
    const half = Math.sqrt((1 - cos) / (1 + cos));
    add(a, b, half / lu);
    add(a, c, half / lv);
  }
  for (let i = 0; i + 1 < first.length; i++) {
    let sum = 0;
    for (let e = first[i]; e < first[i + 1]; e++) sum += share[e];
    for (let e = first[i]; e < first[i + 1]; e++) share[e] /= sum;
  }
  return web;
}

/** Draws every corner a little towards the middle of its neighbours, along the skin */
function smoothOut(f: Field, p: Float64Array, web: ReturnType<typeof neighbours>, pull: number, rounds: number) {
  const { first, list, share } = web;
  const g = new Float64Array(3);
  for (let round = 0; round < rounds; round++) {
    const was = p.slice();
    for (let i = 0, o = 0; o < p.length; i++, o += 3) {
      const move = [0, 0, 0];
      for (let e = first[i]; e < first[i + 1]; e++) for (let k = 0; k < 3; k++) move[k] += pull * share[e] * (was[3 * list[e] + k] - was[o + k]);
      slope(f, was[o], was[o + 1], was[o + 2], g);
      const off = (move[0] * g[0] + move[1] * g[1] + move[2] * g[2]) / (g[0] * g[0] + g[1] * g[1] + g[2] * g[2] || 1);
      for (let k = 0; k < 3; k++) p[o + k] = was[o + k] + move[k] - off * g[k];
    }
    settle(f, p, 1);
  }
}

/** Outward normals of a mesh, averaged over the triangles at each corner */
function normalsOf(p: Float64Array, triangles: ArrayLike<number>) {
  const n = new Float64Array(p.length);
  for (let i = 0; i < triangles.length; i += 3) {
    const [a, b, c] = [3 * triangles[i], 3 * triangles[i + 1], 3 * triangles[i + 2]];
    const [ux, uy, uz, vx, vy, vz] = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2], p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]];
    const [x, y, z] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    for (const o of [a, b, c]) { n[o] += x; n[o + 1] += y; n[o + 2] += z; }
  }
  for (let o = 0; o < n.length; o += 3) {
    const l = Math.hypot(n[o], n[o + 1], n[o + 2]) || 1;
    n[o] /= l; n[o + 1] /= l; n[o + 2] /= l;
  }
  return n;
}

const lerp = (list: Float64Array, u: number) => {
  const i = Math.min(list.length - 2, Math.floor(u));
  return list[i] + (list[i + 1] - list[i]) * (u - i);
};
const ramp = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };

// ---- part 1: the outline

/** Where each corner of the filled vessel is along its outline, and how far off it, which a handle can be */
function onArc(arc: Arc, p: Float64Array) {
  const n = arc.r.length - 1;
  const along = new Float64Array(p.length / 3);
  const off = new Float64Array(p.length / 3);
  for (let i = 0; i < along.length; i++) {
    const [r, y] = [Math.hypot(p[3 * i], p[3 * i + 2]), p[3 * i + 1]];
    let best = 0;
    let far = Infinity;
    for (let j = 0; j <= n; j += 8) {
      const d = (arc.r[j] - r) ** 2 + (arc.y[j] - y) ** 2;
      if (d < far) { far = d; best = j; }
    }
    for (let j = Math.max(0, best - 8), end = Math.min(n, best + 8); j <= end; j++) {
      const d = (arc.r[j] - r) ** 2 + (arc.y[j] - y) ** 2;
      if (d < far) { far = d; best = j; }
    }
    const [a, b] = [Math.max(0, best - 1), Math.min(n, best + 1)];
    const [dr, dy] = [arc.r[b] - arc.r[a], arc.y[b] - arc.y[a]];
    along[i] = a + (b - a) * Math.max(0, Math.min(1, ((r - arc.r[a]) * dr + (y - arc.y[a]) * dy) / (dr * dr + dy * dy)));
    off[i] = (r - lerp(arc.r, along[i])) * lerp(arc.nr, along[i]) + (y - lerp(arc.y, along[i])) * lerp(arc.ny, along[i]);
  }
  return { along, off };
}
type Place = ReturnType<typeof onArc>;

/** Puts the corners p of the filled vessel on the outline `arc`. What stands clear of the body, as a handle does, stays. */
function spin(arc: Arc, p: Float64Array, at: Place, out: Float64Array) {
  for (let i = 0; i < at.along.length; i++) {
    const o = 3 * i;
    const keep = 1 - ramp((at.off[i] - 0.01) / 0.12);
    const r = Math.hypot(p[o], p[o + 2]);
    const [c, s] = r > 1e-9 ? [p[o] / r, p[o + 2] / r] : [1, 0];
    const u = at.along[i];
    const to = lerp(arc.r, u) + at.off[i] * lerp(arc.nr, u);
    out[o] = p[o] + keep * (to * c - p[o]);
    out[o + 1] = p[o + 1] + keep * (lerp(arc.y, u) + at.off[i] * lerp(arc.ny, u) - p[o + 1]);
    out[o + 2] = p[o + 2] + keep * (to * s - p[o + 2]);
  }
}

// ---- part 2: the flat shape seen from the front

/**
 * The flat shape {f(x, y, 0) ≤ 0}, cut into one piece round each hole by straight cuts from a point
 * inside it. In each piece every ray from the hole's middle crosses the clay once.
 */
interface Plan {
  f: Field;
  middle: [number, number];
  /** Where the cuts end, at the outside */
  ends: [number, number][];
  holes: [number, number][];
  /** For each hole and each of TURNS directions: where the clay begins and ends */
  from: Float64Array[];
  to: Float64Array[];
}
const TURNS = 540;
const TURN = 2 * Math.PI;
const CUTS: Record<number, number[]> = { 1: [], 2: [90, 270], 3: [90, 210, 330] };

/** First zero of f along a ray, from distance `start`, going up by small steps */
function crossing(f: Field, x: number, y: number, c: number, s: number, start: number) {
  const sign = f(x + start * c, y + start * s, 0) < 0;
  let r = start;
  while (r < 3 && f(x + (r + 0.025) * c, y + (r + 0.025) * s, 0) < 0 === sign) r += 0.025;
  let [lo, hi] = [r, r + 0.025];
  for (let k = 0; k < 20; k++) { const mid = (lo + hi) / 2; if (f(x + mid * c, y + mid * s, 0) < 0 === sign) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

/**
 * The place in each hole of the filled vessel from which its clay is best seen: from there no ray
 * leaves the clay and comes back to it, and none only grazes it.
 */
function lookouts(one: Thrown): [number, number][] {
  const f = one.solid(0);
  const n = 240;
  return one.loops(0).map((l) => {
    let best: [number, number] = [0, 0];
    let least = Infinity;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const [u, w] = [0.26 * i, 0.26 * j];
      const [x, y] = [l.x + u * l.a + (l.lean ?? 0) * w * l.b, l.y + w * l.b];
      if (u * u + w * w > 0.4 || f(x, y, 0) < 0.02) continue;
      let worst = 0;
      let last = [1, 1];
      for (let k = 0; k <= n; k++) {
        const [c, s] = [Math.cos((TURN * k) / n), Math.sin((TURN * k) / n)];
        const from = crossing(f, x, y, c, s, 0);
        const ends = [from, crossing(f, x, y, c, s, from + 1e-3)];
        if (k) worst = Math.max(worst, ...ends.map((e, q) => Math.abs(Math.log(e / last[q]))));
        last = ends;
      }
      if (worst < least) { least = worst; best = [u, w]; }
    }
    return best;
  });
}

function planOf(one: Thrown, b: number, look: [number, number][]): Plan {
  const f = one.solid(b);
  const loops = one.loops(b);
  const holes = loops.map((l, i): [number, number] => {
    const [u, w] = [look[i][0] * (1 - b), look[i][1] * (1 - b)];
    return [l.x + u * l.a + (l.lean ?? 0) * w * l.b, l.y + w * l.b];
  });
  const n = holes.length;
  const middle: [number, number] = n === 3 ? [0, holes.reduce((s, h) => s + h[1], 0) / 3] : [0, loops[0].y];
  const ends = CUTS[n].map((degrees): [number, number] => {
    const [c, s] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
    const r = crossing(f, middle[0], middle[1], c, s, 0);
    return [middle[0] + r * c, middle[1] + r * s];
  });
  const plan: Plan = { f, middle, ends, holes, from: [], to: [] };
  holes.forEach(([x, y]) => {
    const [from, to] = [new Float64Array(TURNS + 1), new Float64Array(TURNS + 1)];
    for (let k = 0; k <= TURNS; k++) {
      const [c, s] = [Math.cos((2 * Math.PI * k) / TURNS), Math.sin((2 * Math.PI * k) / TURNS)];
      from[k] = crossing(f, x, y, c, s, 0);
      to[k] = crossing(f, x, y, c, s, from[k] + 1e-3);
    }
    plan.from.push(from);
    plan.to.push(to);
  });
  return plan;
}

/** A better guess for where the ray from (x, y) crosses the edge of the clay. Near the edge the height changes fast, so it matters. */
function sharpen(f: Field, x: number, y: number, angle: number, guess: number) {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  let r = guess;
  for (let k = 0; k < 3; k++) {
    const v = f(x + r * c, y + r * s, 0);
    const rise = (f(x + (r + STEP) * c, y + (r + STEP) * s, 0) - v) / STEP;
    r -= Math.max(-0.01, Math.min(0.01, v / rise));
  }
  return r;
}
/** The two ends of the clay along a ray, given roughly where between them a point is */
function ends(plan: Plan, i: number, angle: number, cut: number, out: (from: number, to: number) => number): [number, number] {
  const [x, y] = plan.holes[i];
  const k = (turn(angle) / TURN) * TURNS;
  let from = lerp(plan.from[i], k);
  let to = cut >= 0 ? cut : lerp(plan.to[i], k);
  const u = out(from, to);
  if (u < 0.1) from = sharpen(plan.f, x, y, angle, from);
  if (u > 0.9 && cut < 0) to = sharpen(plan.f, x, y, angle, to);
  return [from, to];
}

const turn = (a: number) => a - TURN * Math.floor(a / TURN);

/** The two cuts beside a hole, going round it to the left: past the first, the middle, and the second */
function corners(plan: Plan, i: number) {
  const n = plan.holes.length;
  const [x, y] = plan.holes[i];
  const angle = ([px, py]: [number, number]) => Math.atan2(py - y, px - x);
  // Of all cuts, the two beside this hole are the ones on either side of it as seen from the middle
  const mine = Math.atan2(y - plan.middle[1], x - plan.middle[0]);
  const order = plan.ends.map((e, k) => ({ k, a: turn(Math.atan2(e[1] - plan.middle[1], e[0] - plan.middle[0]) - mine) })).sort((p, q) => p.a - q.a);
  const [left, right] = [order[0].k, order[n - 1].k];
  const start = angle(plan.ends[left]);
  return { left, right, start, mid: turn(angle(plan.middle) - start), end: turn(angle(plan.ends[right]) - start) };
}

/** Distance from (x, y) in direction angle to the straight line through p and q */
function toLine(x: number, y: number, angle: number, p: [number, number], q: [number, number]) {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const [ex, ey] = [q[0] - p[0], q[1] - p[1]];
  const d = c * ey - s * ex;
  return { far: ((p[0] - x) * ey - (p[1] - y) * ex) / d, part: ((p[0] - x) * s - (p[1] - y) * c) / d };
}

/** Where a point of the flat shape is: which hole it belongs to, how far round it, and how far out from it (0 to 1) */
function address(plan: Plan, x: number, y: number): [number, number, number] {
  const n = plan.holes.length;
  let i = 0;
  if (n > 1) {
    const mine = Math.atan2(y - plan.middle[1], x - plan.middle[0]);
    for (let k = 0; k < n; k++) {
      const { left, right } = corners(plan, k);
      const [a, b] = [plan.ends[right], plan.ends[left]].map((e) => Math.atan2(e[1] - plan.middle[1], e[0] - plan.middle[0]));
      if (turn(mine - a) <= turn(b - a)) { i = k; break; }
    }
  }
  const [hx, hy] = plan.holes[i];
  const angle = Math.atan2(y - hy, x - hx);
  const r = Math.hypot(x - hx, y - hy);
  let cut = -1;
  let round = angle;
  if (n > 1) {
    const c = corners(plan, i);
    const a = turn(angle - c.start);
    if (a < c.mid) { const l = toLine(hx, hy, angle, plan.ends[c.left], plan.middle); cut = l.far; round = l.part; }
    else if (a < c.end) { const l = toLine(hx, hy, angle, plan.middle, plan.ends[c.right]); cut = l.far; round = 1 + l.part; }
    else round = 2 + (a - c.end) / (TURN - c.end);
  }
  const [from, to] = ends(plan, i, angle, cut, (p, q) => (r - p) / (q - p));
  return [i, round, (r - from) / (to - from)];
}

/** The other way: the point at an address */
function locate(plan: Plan, sides: ReturnType<typeof corners>[], i: number, round: number, out: number): [number, number] {
  const [hx, hy] = plan.holes[i];
  let angle = round;
  let to = -1; // where a cut ends the ray
  if (plan.holes.length > 1) {
    const c = sides[i];
    if (round < 2) {
      const [p, q] = round < 1 ? [plan.ends[c.left], plan.middle] : [plan.middle, plan.ends[c.right]];
      const t = round < 1 ? round : round - 1;
      const [x, y] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      angle = Math.atan2(y - hy, x - hx);
      to = Math.hypot(x - hx, y - hy);
    } else angle = c.start + c.end + (round - 2) * (TURN - c.end);
  }
  const [from, end] = ends(plan, i, angle, to, () => out);
  const r = from + out * (end - from);
  return [hx + r * Math.cos(angle), hy + r * Math.sin(angle)];
}

/**
 * On the simple form a thin handle should not take up as much of the ring as a wide body. For each
 * address this adds where it ends up: a place that goes partly by angle and partly by the vessel's share of skin.
 */
function spreadOut(at: [number, number, number][], vessel: Float64Array, triangles: number[]) {
  const BINS = 180;
  const many = Math.max(...at.map((a) => a[0])) + 1;
  const [lo, hi] = many > 1 ? [2, 3] : [-Math.PI, Math.PI];
  const bin = (round: number) => ((round - lo) / (hi - lo)) * BINS;
  const sums = Array.from({ length: many }, (_, hole) => {
    const skin = new Float64Array(BINS);
    for (let i = 0; i < triangles.length; i += 3) {
      const [a, b, c] = [3 * triangles[i], 3 * triangles[i + 1], 3 * triangles[i + 2]];
      const [h, round] = at[triangles[i]];
      if (h !== hole || round < lo) continue;
      const [ux, uy, uz, vx, vy, vz] = [0, 1, 2].map((k) => vessel[b + k] - vessel[a + k]).concat([0, 1, 2].map((k) => vessel[c + k] - vessel[a + k]));
      skin[Math.min(BINS - 1, Math.floor(bin(round)))] += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
    }
    // Smoothed, so that no stroke is stretched suddenly
    let now = skin;
    for (let r = 0; r < 60; r++) now = now.map((v, i) => (now[many > 1 ? Math.max(0, i - 1) : (i + BINS - 1) % BINS] + 2 * v + now[many > 1 ? Math.min(BINS - 1, i + 1) : (i + 1) % BINS]) / 4);
    const all = now.reduce((s, v) => s + v, 0);
    const sum = new Float64Array(BINS + 1);
    for (let i = 0; i < BINS; i++) sum[i + 1] = sum[i] + 0.4 * (now[i] / all) + 0.6 / BINS;
    return sum;
  });
  return at.map(([hole, round, out]): [number, number, number, number] =>
    [hole, round, out, round < lo ? round : lo + (hi - lo) * lerp(sums[hole], Math.max(0, Math.min(BINS, bin(round))))]);
}

/** Half the thickness of the clay at (x, y), front to back */
function heightOf(f: Field, x: number, y: number, guess: number) {
  if (f(x, y, 0) >= 0) return 0;
  let [lo, hi] = [0, Math.max(0.05, guess * 1.3)];
  while (f(x, y, hi) < 0) { lo = hi; hi *= 1.4; }
  for (let k = 0; k < 13; k++) { const mid = (lo + hi) / 2; if (f(x, y, mid) < 0) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

/** Shares of the softening: first the hollow fills, then the filled clay flows */
const FILL = 0.45;
/** How far the hollow is pressed in, and how far the filled clay has softened, at time t */
export const hollowAt = (t: number) => 1 - ramp(t / FILL);
export const softAt = (t: number) => ramp((t - FILL) / (1 - FILL));

/**
 * Lays the mesh on a vessel and carries it to the simple form, keeping `keys` moments on the way.
 * `start` is where the corners are on the finished vessel.
 */
export function carry(one: Thrown, cell: number, keys: number) {
  const filled = one.solid(0);
  const n = one.vessel.handles.length;
  const slump = one.arc(0);
  const finished = one.arc(1);
  let mesh = meshOf(filled, boxOf(one), cell);
  settle(filled, mesh.points, 4);
  smoothOut(filled, mesh.points, neighbours(mesh.points.length / 3, mesh.triangles), 0.5, 4);
  // Lay more corners where the finished vessel is large or turns sharply, as at its rim
  for (let round = 0; round < 4; round++) {
    const seen = mesh.points.slice();
    if (!one.bare) spin(finished, mesh.points, onArc(slump, mesh.points), seen);
    mesh = refine(mesh, seen, normalsOf(seen, mesh.triangles), 0.36, 0.25 * cell, 1.7 * cell);
    settle(filled, mesh.points, 3);
  }
  const p = mesh.points;
  const count = p.length / 3;
  const at = onArc(slump, p);
  const start = p.slice();
  if (!one.bare) spin(finished, p, at, start);

  // Without a handle the clay is turned all the way: a ball, on which each patch keeps its share of the skin
  const share = new Float64Array(slump.r.length);
  for (let i = 1; i < share.length; i++) share[i] = share[i - 1] + (finished.r[i] + finished.r[i - 1]) * Math.hypot(finished.r[i] - finished.r[i - 1], finished.y[i] - finished.y[i - 1]);
  const look = lookouts(one);
  const plan = n ? planOf(one, 0, look) : null;
  const places0 = plan && spreadOut(Array.from({ length: count }, (_, i) => address(plan, p[3 * i], p[3 * i + 1])), start, mesh.triangles);

  // Across the cuts between holes the paths have a slight bend, which this irons out
  const web = n > 1 ? keepPlace(neighbours(count, mesh.triangles), p, mesh.triangles) : null;

  const places = new Float32Array(4 * count * keys);
  const normals = new Float32Array(4 * count * keys);
  const g = new Float64Array(3);
  const now = p.slice();
  /** How far down each moment had to be moved to stand on the table */
  const drop = new Float32Array(keys);
  const height = Float64Array.from({ length: count }, (_, i) => Math.abs(p[3 * i + 2]));
  for (let key = 0; key < keys; key++) {
    const t = key / (keys - 1);
    const a = hollowAt(t);
    const b = one.bare ? ramp(t) : softAt(t);
    const clay = one.solid(b);
    let arc: Arc | null = null;
    if (one.bare) arc = null;
    if (b <= 0) { if (!one.bare) spin((arc = one.arc(a)), p, at, now); }
    else if (!plan) {
      arc = one.arc(0);
      // The outline goes from the slumped body to half a circle, seen from the ball's middle
      for (let i = 0; i < arc.r.length; i++) {
        const [r, y] = [arc.r[i], arc.y[i] - one.top / 2];
        const angle = (1 - b) * Math.atan2(y, r) + b * Math.asin(Math.max(-1, Math.min(1, (2 * share[i]) / share[share.length - 1] - 1)));
        const far = (1 - b) * Math.hypot(r, y) + b * BALL;
        arc.r[i] = far * Math.cos(angle);
        arc.y[i] = far * Math.sin(angle);
        arc.thick[i] = 0.4;
      }
      for (let i = 1; i < arc.r.length - 1; i++) {
        const [dr, dy] = [arc.r[i + 1] - arc.r[i - 1], arc.y[i + 1] - arc.y[i - 1]];
        const l = Math.hypot(dr, dy) || 1;
        arc.nr[i] = dy / l; arc.ny[i] = -dr / l;
      }
      spin(arc, p, at, now);
    } else {
      const next = planOf(one, b, look);
      const sides = next.holes.length > 1 ? next.holes.map((_, i) => corners(next, i)) : [];
      for (let i = 0; i < count; i++) {
        const [hole, round, out, goal] = places0![i];
        const [x, y] = locate(next, sides, hole, round + b * (goal - round), out);
        height[i] = heightOf(clay, x, y, height[i]);
        now[3 * i] = x; now[3 * i + 1] = y; now[3 * i + 2] = Math.sign(p[3 * i + 2]) * height[i];
      }
      settle(clay, now, 2);
      if (web) smoothOut(clay, now, web, 0.6 * ramp(8 * b), 5);
    }
    const facing = arc && n ? normalsOf(now, mesh.triangles) : null;
    const shift = one.centre(b);
    let low = Infinity;
    for (let i = 0, o = 4 * count * key; i < count; i++, o += 4) {
      const [x, y, z] = [now[3 * i], now[3 * i + 1], now[3 * i + 2]];
      let [nx, ny, nz, open, thick] = [0, 1, 0, 1, 0.4];
      if (n) {
        // On the filled clay: how far the skin really is, compared with how far it would be in the open
        const [px, py, pz] = arc ? [p[3 * i], p[3 * i + 1], p[3 * i + 2]] : [x, y, z];
        slope(clay, px, py, pz, g);
        const s = Math.hypot(g[0], g[1], g[2]) || 1;
        nx = g[0] / s; ny = g[1] / s; nz = g[2] / s;
        open = 0;
        for (const [far, part] of [[0.05, 0.35], [0.15, 0.35], [0.36, 0.3]]) {
          open += part * Math.max(0, Math.min(1, clay(px + nx * far, py + ny * far, pz + nz * far) / far));
        }
        for (let far = 0.08, before = 0; far <= 0.4; far += 0.08) {
          const v = clay(px - nx * far, py - ny * far, pz - nz * far);
          if (v > 0) { thick = far - (0.08 * v) / (v - before || 1); break; }
          before = v;
        }
      }
      if (arc) {
        const u = at.along[i];
        const near = 1 - Math.max(0, Math.min(1, (at.off[i] - 0.002) / 0.03));
        if (near === 1) {
          // Right on the turned part the direction is known exactly
          const r = Math.hypot(x, z) || 1;
          const [nr, nh] = [lerp(arc.nr, u), lerp(arc.ny, u)];
          const l = Math.hypot(nr, nh) || 1;
          nx = (nr * x) / r / l; ny = nh / l; nz = (nr * z) / r / l;
        } else { nx = facing![3 * i]; ny = facing![3 * i + 1]; nz = facing![3 * i + 2]; }
        const inside = u > LOW + BESIDE + 4 ? 1 : 0;
        open = near * lerp(arc.open, u) * (inside ? 1 : open) + (1 - near) * open;
        thick = near * Math.min(0.4, lerp(arc.thick, u)) + (1 - near) * thick;
      }
      low = Math.min(low, y);
      places[o] = x - shift; places[o + 1] = y; places[o + 2] = z; places[o + 3] = open;
      normals[o] = nx; normals[o + 1] = ny; normals[o + 2] = nz; normals[o + 3] = thick;
    }
    // It stands on the table
    drop[key] = low;
    for (let o = 4 * count * key + 1, end = 4 * count * (key + 1); o < end; o += 4) places[o] -= low;
  }
  return { count, keys, triangles: Uint32Array.from(mesh.triangles), places, normals, start, along: at.along, off: at.off, drop, outline: { r: finished.r, y: finished.y, crest: finished.crest } };
}
export type Skin = ReturnType<typeof carry>;

// ---- threads

/**
 * A closed thread round the clay of handle `i`, at an angle round its loop, a little clear of the skin.
 * Seen from the circle inside the clay it goes once round, so it passes through the hole.
 */
export function snare(one: Thrown, b: number, i: number, angle: number, clear: number, n: number): Float64Array {
  const f = one.solid(b);
  const loop = one.loops(b)[i];
  const [cx, cy] = onLoop(loop, angle);
  const [px, py] = onLoop(loop, angle + 1e-3);
  const long = Math.hypot(px - cx, py - cy);
  // Outward across the loop, in its plane
  const [ox, oy] = [(py - cy) / long, -(px - cx) / long];
  const out = new Float64Array(3 * n);
  for (let k = 0; k < n; k++) {
    const [c, s] = [Math.cos((TURN * k) / n), Math.sin((TURN * k) / n)];
    let r = 0;
    while (f(cx + (r + 0.02) * c * ox, cy + (r + 0.02) * c * oy, (r + 0.02) * s) < 0) r += 0.02;
    let [lo, hi] = [r, r + 0.02];
    for (let q = 0; q < 14; q++) { const mid = (lo + hi) / 2; if (f(cx + mid * c * ox, cy + mid * c * oy, mid * s) < 0) lo = mid; else hi = mid; }
    r = lo + clear;
    out.set([cx + r * c * ox, cy + r * c * oy, r * s], 3 * k);
  }
  return out;
}

/**
 * A closed thread that lies on the front of the simple ring, round a point of handle `i` at `angle`.
 * As `size` goes from 1 to 0 it shrinks to that point without leaving the skin.
 */
export function lasso(one: Thrown, i: number, angle: number, size: number, clear: number, n: number): Float64Array {
  const f = one.solid(1);
  const loop = one.loops(1)[i];
  const g = new Float64Array(3);
  const out = new Float64Array(3 * n);
  for (let k = 0; k < n; k++) {
    const a = (TURN * k) / n;
    const r = size * (1 + 0.08 * Math.sin(2 * a + 1) + 0.06 * Math.sin(3 * a));
    const [lx, ly] = onLoop(loop, angle + 0.62 * r * Math.cos(a));
    const far = 1 + (0.68 * loop.tube * r * Math.sin(a)) / loop.a;
    const [px, py] = [loop.x + (lx - loop.x) * far, loop.y + (ly - loop.y) * far];
    const h = heightOf(f, px, py, 0.3);
    slope(f, px, py, h, g);
    const s = Math.hypot(g[0], g[1], g[2]) || 1;
    out.set([px + (clear * g[0]) / s, py + (clear * g[1]) / s, h + (clear * g[2]) / s], 3 * k);
  }
  return out;
}
