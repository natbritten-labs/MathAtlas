/**
 * Curve shortening flow for the agate room: every point of a closed line moves towards the inside of its bend,
 * at a speed equal to the curvature there.
 *
 * The line is a ring of points x(u), and we solve x_t = x_uu / |x_u|². Its part across the line is the
 * curvature, as it should be. Its part along the line only slides points past each other and keeps them
 * evenly spread. Each step is implicit, and done once whole and once in halves, which together cancel the
 * first-order error in time.
 */

/** x0, y0, x1, y1 … round a closed line, without repeating the first point */
export type Line = Float64Array;

export interface Flow {
  /** Points in each line */
  count: number;
  /** The lines kept, one after another, as x, y pairs */
  lines: Float32Array;
  /** When each was there, as a share of the lifetime: 0 at the start, 1 when the line has vanished */
  times: Float32Array;
  lengths: Float32Array;
  areas: Float32Array;
  /** How often the line changes between bending left and bending right */
  bends: Uint16Array;
}

/** A line with area π lives for area / 2π = ½ */
export const LIFETIME = 0.5;
const LAST = 0.99995;

export function signedArea(p: ArrayLike<number>): number {
  let sum = 0;
  const n = p.length;
  for (let i = 0; i < n; i += 2) { const j = (i + 2) % n; sum += p[i] * p[j + 1] - p[j] * p[i + 1]; }
  return sum / 2;
}

export function lengthOf(p: ArrayLike<number>): number {
  let sum = 0;
  const n = p.length;
  for (let i = 0; i < n; i += 2) { const j = (i + 2) % n; sum += Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]); }
  return sum;
}

/** 4πA/L²: 1 for a circle, and less for anything else */
export const roundness = (area: number, length: number) => (4 * Math.PI * area) / (length * length);

/** Curvature at each point, from the circle through it and its neighbours. Positive where the line bends left. */
export function curvatures(p: ArrayLike<number>): Float64Array {
  const n = p.length / 2;
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const [a, c] = [2 * ((i + n - 1) % n), 2 * ((i + 1) % n)];
    const [ux, uy, vx, vy] = [p[2 * i] - p[a], p[2 * i + 1] - p[a + 1], p[c] - p[2 * i], p[c + 1] - p[2 * i + 1]];
    out[i] = (2 * (ux * vy - uy * vx)) / (Math.hypot(ux, uy) * Math.hypot(vx, vy) * Math.hypot(ux + vx, uy + vy) || 1);
  }
  return out;
}

/** Sign changes of the curvature, leaving out parts too straight to call */
export function countBends(p: ArrayLike<number>): number {
  const k = curvatures(p);
  const flat = 1e-4 * k.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  const signs = Array.from(k).filter((v) => Math.abs(v) > flat).map(Math.sign);
  return signs.filter((s, i) => s !== signs[(i + 1) % signs.length]).length;
}

/** `count` points evenly spaced along the same line */
export function spread(p: ArrayLike<number>, count: number): Line {
  const n = p.length / 2;
  const gap = lengthOf(p) / count;
  const out = new Float64Array(2 * count);
  let [i, done] = [0, 0];
  const edge = (k: number) => { const j = 2 * ((k + 1) % n); return Math.hypot(p[j] - p[2 * k], p[j + 1] - p[2 * k + 1]); };
  let long = edge(0);
  for (let m = 0; m < count; m++) {
    while (i < n - 1 && done + long < m * gap) { done += long; i++; long = edge(i); }
    const t = long > 0 ? (m * gap - done) / long : 0;
    const j = 2 * ((i + 1) % n);
    out[2 * m] = p[2 * i] + t * (p[j] - p[2 * i]);
    out[2 * m + 1] = p[2 * i + 1] + t * (p[j + 1] - p[2 * i + 1]);
  }
  return out;
}

/** Anticlockwise, with area π and the middle of its area at 0 */
export function settle(p: ArrayLike<number>): Line {
  const area = signedArea(p);
  const n = p.length;
  let [cx, cy] = [0, 0];
  for (let i = 0; i < n; i += 2) {
    const j = (i + 2) % n;
    const cross = p[i] * p[j + 1] - p[j] * p[i + 1];
    cx += ((p[i] + p[j]) * cross) / (6 * area);
    cy += ((p[i + 1] + p[j + 1]) * cross) / (6 * area);
  }
  const scale = Math.sqrt(Math.PI / Math.abs(area));
  const out = new Float64Array(n);
  for (let i = 0; i < n; i += 2) {
    const k = area > 0 ? i : n - 2 - i;
    out[i] = (p[k] - cx) * scale;
    out[i + 1] = (p[k + 1] - cy) * scale;
  }
  return out;
}

/** The first place where the line meets itself, or null. A grid keeps this quick. */
export function crossing(p: ArrayLike<number>): [number, number] | null {
  const n = p.length / 2;
  const size = (lengthOf(p) / n) * 2 || 1;
  const cells = new Map<string, number[]>();
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const [ax, ay, bx, by] = [p[2 * i], p[2 * i + 1], p[2 * j], p[2 * j + 1]];
    const span = (a: number, b: number) => [Math.floor(Math.min(a, b) / size), Math.floor(Math.max(a, b) / size)];
    const [[x0, x1], [y0, y1]] = [span(ax, bx), span(ay, by)];
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
      const key = `${x},${y}`;
      const here = cells.get(key) ?? [];
      for (const k of here) {
        const l = (k + 1) % n;
        if (k === j || l === i || k === i) continue;
        const [cx, cy, dx, dy] = [p[2 * k], p[2 * k + 1], p[2 * l], p[2 * l + 1]];
        const det = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx);
        if (det === 0) continue;
        const s = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / det;
        const t = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / det;
        if (s >= 0 && s <= 1 && t >= 0 && t <= 1) return [ax + s * (bx - ax), ay + s * (by - ay)];
      }
      here.push(i);
      cells.set(key, here);
    }
  }
  return null;
}

/** One implicit step for a ring of points: a cyclic tridiagonal system, solved for both coordinates together */
function createStepper(n: number) {
  const [c, x, y, z, w] = Array.from({ length: 5 }, () => new Float64Array(n));
  return (p: Float64Array, weigh: Float64Array, dt: number, out: Float64Array) => {
    for (let i = 0; i < n; i++) {
      const [a, b] = [2 * ((i + n - 1) % n), 2 * ((i + 1) % n)];
      w[i] = (4 * dt) / ((weigh[b] - weigh[a]) ** 2 + (weigh[b + 1] - weigh[a + 1]) ** 2);
    }
    // Sherman–Morrison: take the two corner entries out, solve twice, and put them back
    const g = -(1 + 2 * w[0]);
    for (let i = 0; i < n; i++) {
      const low = i ? -w[i] : 0;
      const mid = 1 + 2 * w[i] - (i === 0 ? g : i === n - 1 ? (w[0] * w[n - 1]) / g : 0);
      const m = 1 / (mid - (i ? low * c[i - 1] : 0));
      c[i] = -w[i] * m;
      x[i] = (p[2 * i] - (i ? low * x[i - 1] : 0)) * m;
      y[i] = (p[2 * i + 1] - (i ? low * y[i - 1] : 0)) * m;
      z[i] = ((i === 0 ? g : i === n - 1 ? -w[n - 1] : 0) - (i ? low * z[i - 1] : 0)) * m;
    }
    for (let i = n - 2; i >= 0; i--) { x[i] -= c[i] * x[i + 1]; y[i] -= c[i] * y[i + 1]; z[i] -= c[i] * z[i + 1]; }
    const k = -w[0] / g;
    const f = 1 / (1 + z[0] + k * z[n - 1]);
    const [fx, fy] = [(x[0] + k * x[n - 1]) * f, (y[0] + k * y[n - 1]) * f];
    for (let i = 0; i < n; i++) { out[2 * i] = x[i] - fx * z[i]; out[2 * i + 1] = y[i] - fy * z[i]; }
  };
}

/** Advances a line by `dt` in place */
export function createFlow(count: number) {
  const step = createStepper(count);
  const [whole, half, two] = Array.from({ length: 3 }, () => new Float64Array(2 * count));
  return (p: Line, dt: number) => {
    step(p, p, dt, whole);
    step(p, p, dt / 2, half);
    step(half, half, dt / 2, two);
    for (let i = 0; i < p.length; i++) p[i] = 2 * two[i] - whole[i];
  };
}

/** The whole life of a line with area π, kept at moments close enough together to draw it smoothly */
export function flowLine(start: Line, apart = 0.008): Flow {
  const p = Float64Array.from(start);
  const count = p.length / 2;
  const advance = createFlow(count);
  const kept: { line: Float32Array; time: number; length: number; area: number; bends: number }[] = [];
  const keep = (time: number) => kept.push({ line: Float32Array.from(p), time: time / LIFETIME, length: lengthOf(p), area: signedArea(p), bends: countBends(p) });
  keep(0);
  let t = 0;
  let from = Float64Array.from(p);
  while (t < LAST * LIFETIME) {
    const sharp = curvatures(p).reduce((m, k) => Math.max(m, Math.abs(k)), 0);
    const left = LIFETIME - t;
    const dt = Math.min(0.06 / Math.min(sharp, 50) ** 2, left * 0.02, 0.0006, LAST * LIFETIME - t + 1e-9);
    advance(p, dt);
    t += dt;
    let moved = 0;
    for (let i = 0; i < p.length; i += 2) moved = Math.max(moved, Math.hypot(p[i] - from[i], p[i + 1] - from[i + 1]));
    if (moved > apart * Math.max(0.35, Math.sqrt(left / LIFETIME)) || t >= LAST * LIFETIME) { keep(t); from = Float64Array.from(p); }
  }
  const lines = new Float32Array(kept.length * 2 * count);
  kept.forEach((k, i) => lines.set(k.line, i * 2 * count));
  return {
    count, lines, times: Float32Array.from(kept, (k) => k.time), lengths: Float32Array.from(kept, (k) => k.length),
    areas: Float32Array.from(kept, (k) => k.area), bends: Uint16Array.from(kept, (k) => k.bends),
  };
}
