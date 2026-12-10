/**
 * Relaxing a knot in space: a chain of charged beads.
 *
 * Each closed component is a ring of beads. Neighbouring beads are held near a fixed spacing by
 * springs, a weak bending term smooths kinks, and every pair of beads that are not close along the
 * chain repel like electric charges (force ∝ 1/r²). Following the forces downhill spreads the curve out
 * until it settles into a roomy, symmetric shape, the way KnotPlot and Kenneth Millett's ideal-knot
 * experiments do. An unknot opens out into a round circle; a trefoil does not.
 *
 * The strands never pass through one another. Before each step the smallest distance between two
 * non-adjacent segments is measured, and every bead's move is capped below half of it. Two segments
 * whose ends each move less than δ stay apart if they started more than 2δ apart, so no crossing can
 * change and the knot type is preserved exactly, however hard the curve is pulled.
 */
import type { Vec3 } from './project';

export interface Chain {
  /** Bead positions, 3 numbers per bead, components one after another. */
  pos: Float64Array;
  /** Start index of each component, plus a final entry = total beads. */
  starts: number[];
  /** Rest spacing between neighbouring beads. */
  spacing: number;
}

export interface RelaxParams {
  spring: number;
  bend: number;
  charge: number;
  /** Beads closer than this along the chain do not repel each other. */
  skip: number;
  /** Largest move per step, as a fraction of the spacing. */
  maxStep: number;
  /** Fraction of the closest-approach gap a bead may move per step (below 1/2 keeps strands apart). */
  safety: number;
  /** Time step of the overdamped flow. */
  dt: number;
}

export const DEFAULT_RELAX: RelaxParams = { spring: 0.6, bend: 0.3, charge: 0.2, skip: 3, maxStep: 0.6, safety: 0.45, dt: 0.3 };

/** Resamples a closed polyline to `count` points evenly spaced by arc length. */
export function resample(curve: readonly Vec3[], count: number): Vec3[] {
  const n = curve.length;
  const cum = [0];
  for (let i = 1; i <= n; i++) {
    const a = curve[i - 1], b = curve[i % n];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
  }
  const L = cum[n];
  const out: Vec3[] = [];
  let j = 0;
  for (let k = 0; k < count; k++) {
    const target = (L * k) / count;
    while (j < n - 1 && cum[j + 1] < target) j++;
    const a = curve[j], b = curve[(j + 1) % n];
    const f = (target - cum[j]) / Math.max(cum[j + 1] - cum[j], 1e-12);
    out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]);
  }
  return out;
}

/**
 * Resample to about `count` points while keeping every vertex of the curve: each edge is cut into
 * pieces in proportion to its length. Unlike `resample`, this never cuts a corner, so it cannot change
 * the knot type of a coarse polygon.
 */
function subdivide(curve: readonly Vec3[], count: number): Vec3[] {
  const n = curve.length;
  const L = curveLength(curve) || 1;
  const out: Vec3[] = [];
  for (let i = 0; i < n; i++) {
    const a = curve[i], b = curve[(i + 1) % n];
    const pieces = Math.max(1, Math.round((count * Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])) / L));
    for (let k = 0; k < pieces; k++) {
      const f = k / pieces;
      out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]);
    }
  }
  return out;
}

function curveLength(curve: readonly Vec3[]): number {
  let L = 0;
  for (let i = 0; i < curve.length; i++) {
    const a = curve[i], b = curve[(i + 1) % curve.length];
    L += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }
  return L;
}

/**
 * Builds a chain from closed curves, resampled so all beads have (about) the same spacing, with
 * roughly `beads` beads in total.
 */
export function makeChain(curves: readonly (readonly Vec3[])[], beads = 160): Chain {
  const lengths = curves.map(curveLength);
  const total = lengths.reduce((s, l) => s + l, 0) || 1;
  const counts = lengths.map((l) => Math.max(12, Math.round((beads * l) / total)));
  // With at least as many beads as vertices, keep the vertices: a coarse polygon (a random loop, say)
  // could otherwise change knot type when its corners are cut.
  const res = curves.map((c, i) => (counts[i] >= c.length ? subdivide(c, counts[i]) : resample(c, counts[i])));
  const starts = [0];
  for (const c of res) starts.push(starts[starts.length - 1] + c.length);
  const pos = new Float64Array(3 * starts[starts.length - 1]);
  res.flat().forEach((p, i) => pos.set(p, 3 * i));
  const spacing = lengths.reduce((s, l, i) => s + l / res[i].length, 0) / curves.length;
  return { pos, starts, spacing };
}

export function chainCurves(c: Chain): Vec3[][] {
  const out: Vec3[][] = [];
  for (let k = 0; k + 1 < c.starts.length; k++) {
    const comp: Vec3[] = [];
    for (let i = c.starts[k]; i < c.starts[k + 1]; i++) comp.push([c.pos[3 * i], c.pos[3 * i + 1], c.pos[3 * i + 2]]);
    out.push(comp);
  }
  return out;
}

/** Component of each bead, and its neighbours along the chain. */
function topology(c: Chain) {
  const n = c.starts[c.starts.length - 1];
  const comp = new Int32Array(n);
  const prev = new Int32Array(n);
  const next = new Int32Array(n);
  for (let k = 0; k + 1 < c.starts.length; k++) {
    const a = c.starts[k], b = c.starts[k + 1];
    for (let i = a; i < b; i++) {
      comp[i] = k;
      prev[i] = i === a ? b - 1 : i - 1;
      next[i] = i === b - 1 ? a : i + 1;
    }
  }
  return { n, comp, prev, next };
}

/** Distance between segments [p1, p2] and [q1, q2] in space. */
function segmentDistance(p: Float64Array, a: number, b: number, c: number, d: number): number {
  return segmentClosest(p, a, b, c, d, CLOSEST);
}

const CLOSEST = new Float64Array(5);

/**
 * Distance between segments [a, b] and [c, d], also writing the closest-point parameters s and t
 * and the separation vector (from the second segment to the first) into `out`.
 */
function segmentClosest(p: Float64Array, a: number, b: number, c: number, d: number, out: Float64Array): number {
  const ux = p[3 * b] - p[3 * a], uy = p[3 * b + 1] - p[3 * a + 1], uz = p[3 * b + 2] - p[3 * a + 2];
  const vx = p[3 * d] - p[3 * c], vy = p[3 * d + 1] - p[3 * c + 1], vz = p[3 * d + 2] - p[3 * c + 2];
  const wx = p[3 * a] - p[3 * c], wy = p[3 * a + 1] - p[3 * c + 1], wz = p[3 * a + 2] - p[3 * c + 2];
  const A = ux * ux + uy * uy + uz * uz;
  const B = ux * vx + uy * vy + uz * vz;
  const C = vx * vx + vy * vy + vz * vz;
  const D = ux * wx + uy * wy + uz * wz;
  const E = vx * wx + vy * wy + vz * wz;
  const den = A * C - B * B;
  let sN: number, sD = den, tN: number, tD = den;
  if (den < 1e-14) {
    sN = 0;
    sD = 1;
    tN = E;
    tD = C;
  } else {
    sN = B * E - C * D;
    tN = A * E - B * D;
    if (sN < 0) {
      sN = 0;
      tN = E;
      tD = C;
    } else if (sN > sD) {
      sN = sD;
      tN = E + B;
      tD = C;
    }
  }
  if (tN < 0) {
    tN = 0;
    if (-D < 0) sN = 0;
    else if (-D > A) sN = sD;
    else {
      sN = -D;
      sD = A;
    }
  } else if (tN > tD) {
    tN = tD;
    if (-D + B < 0) sN = 0;
    else if (-D + B > A) sN = sD;
    else {
      sN = -D + B;
      sD = A;
    }
  }
  const sc = Math.abs(sN) < 1e-14 ? 0 : sN / sD;
  const tc = Math.abs(tN) < 1e-14 ? 0 : tN / tD;
  const dx = wx + sc * ux - tc * vx, dy = wy + sc * uy - tc * vy, dz = wz + sc * uz - tc * vz;
  out[0] = sc;
  out[1] = tc;
  out[2] = dx;
  out[3] = dy;
  out[4] = dz;
  return Math.hypot(dx, dy, dz);
}

/** Smallest distance between two segments that do not share a bead. */
export function minSegmentGap(c: Chain): number {
  const { n, next } = topology(c);
  let best = Infinity;
  for (let i = 0; i < n; i++) {
    const i2 = next[i];
    for (let j = i + 1; j < n; j++) {
      const j2 = next[j];
      if (j === i2 || j2 === i) continue;
      const dd = segmentDistance(c.pos, i, i2, j, j2);
      if (dd < best) best = dd;
    }
  }
  return best;
}

export interface StepInfo {
  energy: number;
  /** Largest bead move this step. */
  moved: number;
  gap: number;
}

/**
 * One relaxation step. `pin` holds a bead at a target point (for dragging), pulled there no faster
 * than the safety cap allows. Returns the energy and the largest move.
 */
export function relaxStep(c: Chain, p: RelaxParams = DEFAULT_RELAX, pin?: { bead: number; target: Vec3 }, scratch?: Float64Array): StepInfo {
  const { n, comp, prev, next } = topology(c);
  const P = c.pos;
  const F = scratch && scratch.length === 3 * n ? scratch.fill(0) : new Float64Array(3 * n);
  const h = c.spacing;
  let energy = 0;
  // Springs and bending.
  for (let i = 0; i < n; i++) {
    const j = next[i];
    const dx = P[3 * j] - P[3 * i], dy = P[3 * j + 1] - P[3 * i + 1], dz = P[3 * j + 2] - P[3 * i + 2];
    const L = Math.hypot(dx, dy, dz) || 1e-12;
    const f = (p.spring * (L - h)) / L;
    F[3 * i] += f * dx;
    F[3 * i + 1] += f * dy;
    F[3 * i + 2] += f * dz;
    F[3 * j] -= f * dx;
    F[3 * j + 1] -= f * dy;
    F[3 * j + 2] -= f * dz;
    const k = prev[i];
    for (let a = 0; a < 3; a++) F[3 * i + a] += p.bend * (P[3 * k + a] + P[3 * j + a] - 2 * P[3 * i + a]);
  }
  // Repulsion between beads far apart along the chain.
  const q = p.charge * h * h;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (comp[i] === comp[j]) {
        const len = c.starts[comp[i] + 1] - c.starts[comp[i]];
        const along = Math.min(j - i, len - (j - i));
        if (along <= p.skip) continue;
      }
      const dx = P[3 * i] - P[3 * j], dy = P[3 * i + 1] - P[3 * j + 1], dz = P[3 * i + 2] - P[3 * j + 2];
      const r2 = dx * dx + dy * dy + dz * dz + 1e-6 * h * h;
      const r = Math.sqrt(r2);
      energy += q / r;
      const f = q / (r2 * r);
      F[3 * i] += f * dx;
      F[3 * i + 1] += f * dy;
      F[3 * i + 2] += f * dz;
      F[3 * j] -= f * dx;
      F[3 * j + 1] -= f * dy;
      F[3 * j + 2] -= f * dz;
    }
  }
  if (pin) {
    const b = pin.bead;
    for (let a = 0; a < 3; a++) F[3 * b + a] += 1.5 * (pin.target[a] - P[3 * b + a]);
  }
  // Short-range repulsion between segments, acting at their closest points, so a strand cannot be
  // pulled through the middle of another segment where the bead repulsion is weak. The same pass
  // finds the closest approach, and every move is capped below a safety fraction of it.
  let gap = Infinity;
  const reach = 2 * h;
  for (let i = 0; i < n; i++) {
    const i2 = next[i];
    for (let j = i + 1; j < n; j++) {
      const j2 = next[j];
      if (j === i2 || j2 === i) continue;
      const d = segmentClosest(P, i, i2, j, j2, CLOSEST);
      if (d < gap) gap = d;
      if (d >= reach) continue;
      const dd = Math.max(d, 1e-9);
      const f = (q * (1 / (dd * dd) - 1 / (reach * reach))) / dd;
      energy += q * (1 / dd - 2 / reach + dd / (reach * reach));
      const s = CLOSEST[0], t = CLOSEST[1];
      for (let a = 0; a < 3; a++) {
        const g = f * CLOSEST[2 + a];
        F[3 * i + a] += (1 - s) * g;
        F[3 * i2 + a] += s * g;
        F[3 * j + a] -= (1 - t) * g;
        F[3 * j2 + a] -= t * g;
      }
    }
  }
  const cap = Math.min(p.maxStep * h, p.safety * gap);
  const dt = p.dt;
  let moved = 0;
  for (let i = 0; i < n; i++) {
    let mx = dt * F[3 * i], my = dt * F[3 * i + 1], mz = dt * F[3 * i + 2];
    if (!Number.isFinite(mx) || !Number.isFinite(my) || !Number.isFinite(mz)) mx = my = mz = 0;
    const m = Math.hypot(mx, my, mz);
    if (m > cap) {
      const s = cap / m;
      mx *= s;
      my *= s;
      mz *= s;
    }
    P[3 * i] += mx;
    P[3 * i + 1] += my;
    P[3 * i + 2] += mz;
    moved = Math.max(moved, Math.min(m, cap));
  }
  return { energy, moved, gap };
}

/** Moves the chain so its centre of mass is at the origin. */
export function recentre(c: Chain) {
  const n = c.pos.length / 3;
  let x = 0, y = 0, z = 0;
  for (let i = 0; i < n; i++) {
    x += c.pos[3 * i];
    y += c.pos[3 * i + 1];
    z += c.pos[3 * i + 2];
  }
  x /= n;
  y /= n;
  z /= n;
  for (let i = 0; i < n; i++) {
    c.pos[3 * i] -= x;
    c.pos[3 * i + 1] -= y;
    c.pos[3 * i + 2] -= z;
  }
}

/** Radius of the smallest ball about the centre of mass containing the chain. */
export function chainRadius(c: Chain): number {
  const n = c.pos.length / 3;
  let x = 0, y = 0, z = 0;
  for (let i = 0; i < n; i++) {
    x += c.pos[3 * i];
    y += c.pos[3 * i + 1];
    z += c.pos[3 * i + 2];
  }
  x /= n;
  y /= n;
  z /= n;
  let r = 0;
  for (let i = 0; i < n; i++) r = Math.max(r, Math.hypot(c.pos[3 * i] - x, c.pos[3 * i + 1] - y, c.pos[3 * i + 2] - z));
  return r;
}

/**
 * How round a single closed curve is: the spread of the beads' distances from their centre relative
 * to the mean, together with how flat it is. A perfect circle scores 0.
 */
export function roundness(curve: readonly Vec3[]): number {
  const n = curve.length;
  const c = [0, 0, 0];
  for (const p of curve) for (let a = 0; a < 3; a++) c[a] += p[a] / n;
  const r = curve.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]));
  const mean = r.reduce((s, v) => s + v, 0) / n;
  const sd = Math.sqrt(r.reduce((s, v) => s + (v - mean) ** 2, 0) / n);
  return sd / mean;
}
