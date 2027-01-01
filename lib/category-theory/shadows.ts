/**
 * One path in space with two given shadows.
 *
 * Two closed lines are drawn on two walls that meet in an upright corner. Both are scaled to the same top and
 * bottom. Each is cut at its highest and lowest point into two sides, and a side of one is walked together with a
 * side of the other so that both pens are always at the same height. Such a pair of walks exists for any two lines
 * with finitely many ups and downs (the mountain climbers’ problem), if a pen may now and then go back over its line.
 * At each moment the two pens then name one point of space, and only one: (along one wall, along the other, height).
 * In the words of category theory the pairs of points at equal heights are a pullback of the two drawings over height.
 */

/** A closed line on a wall. `x` runs along the wall, `y` is the height. */
export interface Line { x: number[]; y: number[] }
/** Two pens walked together: how far along each wall they are, their common height, and where on its own line each is */
export interface Walk { u: number[]; v: number[]; h: number[]; onA: number[]; onB: number[] }

/** Ups and downs smaller than this, where the whole height is 2, are ironed flat before the lines are walked */
export const IRON = 0.016;
const POINTS = 900;

export function readPoints(points: string): Line {
  const all = points.trim().split(/\s+/).map((p) => p.split(',').map(Number));
  return { x: all.map((p) => p[0]), y: all.map((p) => p[1]) };
}

/** A smooth closed curve through the points (a centripetal Catmull–Rom spline) */
export function spline({ x, y }: Line, each = 16): Line {
  const n = x.length, out: Line = { x: [], y: [] };
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => (i + k + n) % n);
    const gap = (p: number, q: number) => Math.max(1e-6, Math.hypot(x[q] - x[p], y[q] - y[p]) ** 0.5);
    const t1 = gap(a, b), t2 = gap(b, c), t3 = gap(c, d);
    for (const axis of ['x', 'y'] as const) {
      const [pa, pb, pc, pd] = [a, b, c, d].map((k) => (axis === 'x' ? x : y)[k]);
      const from = ((pb - pa) / t1 - (pc - pa) / (t1 + t2) + (pc - pb) / t2) * t2;
      const to = ((pc - pb) / t2 - (pd - pb) / (t2 + t3) + (pd - pc) / t3) * t2;
      for (let j = 0; j < each; j++) {
        const s = j / each, s2 = s * s, s3 = s2 * s;
        out[axis].push((2 * s3 - 3 * s2 + 1) * pb + (s3 - 2 * s2 + s) * from + (3 * s2 - 2 * s3) * pc + (s3 - s2) * to);
      }
    }
  }
  return out;
}

/** The same closed line with `count` points at equal distances */
function even({ x, y }: Line, count: number): Line {
  const n = x.length, far = [0];
  for (let i = 0; i < n; i++) far.push(far[i] + Math.hypot(x[(i + 1) % n] - x[i], y[(i + 1) % n] - y[i]));
  const out: Line = { x: [], y: [] };
  for (let k = 0, i = 0; k < count; k++) {
    const at = (far[n] * k) / count;
    while (i < n - 1 && far[i + 1] <= at) i++;
    const s = (at - far[i]) / (far[i + 1] - far[i] || 1), j = (i + 1) % n;
    out.x.push(x[i] + (x[j] - x[i]) * s);
    out.y.push(y[i] + (y[j] - y[i]) * s);
  }
  return out;
}

/** Any closed line made ready: evenly spaced points, slightly smoothed, from −1 to 1 in height, centred across */
export function prepare(line: Line, smoothing: number): Line {
  const { x, y } = even(line, POINTS), reach = Math.ceil(smoothing * 3);
  const soft = (v: number[]) => v.map((_, i) => {
    let sum = 0, all = 0;
    for (let k = -reach; k <= reach; k++) { const w = Math.exp(-0.5 * (k / smoothing) ** 2); sum += w * v[(i + k + POINTS) % POINTS]; all += w; }
    return sum / all;
  });
  const sx = soft(x), sy = soft(y);
  const low = Math.min(...sy), high = Math.max(...sy), left = Math.min(...sx), right = Math.max(...sx), k = 2 / (high - low || 1);
  return { x: sx.map((v) => (v - (left + right) / 2) * k), y: sy.map((v) => (v - low) * k - 1) };
}

/** One side of a line, from its highest point to its lowest */
interface Side { x: number[]; y: number[]; at: number[]; turns: number[] }

/**
 * Cut a side into stretches that only fall or only rise. Smaller ups and downs are levelled, each by less than IRON,
 * and the turning points that are left take turns: a low one, a high one, and so on.
 */
function makeSide(line: Line, from: number, to: number, step: 1 | -1): Side {
  const n = line.x.length, side: Side = { x: [], y: [], at: [], turns: [] };
  for (let i = from; ; i = (i + step + n) % n) {
    side.x.push(line.x[i]);
    side.y.push(line.y[i]);
    side.at.push(i);
    if (i === to) break;
  }
  const { y } = side, last = y.length - 1;
  // Only the two ends are at the very top and bottom
  for (let i = 1; i < last; i++) y[i] = Math.min(1 - 1e-6, Math.max(-1 + 1e-6, y[i]));
  y[0] = 1;
  y[last] = -1;
  // Turning points far enough apart in height, found by watching how far the line has come back from its last extreme
  let falling = true, best = 0;
  side.turns = [0];
  for (let i = 1; i <= last; i++) {
    if (falling ? y[i] <= y[best] : y[i] >= y[best]) best = i;
    else if (Math.abs(y[i] - y[best]) > IRON) { side.turns.push(best); falling = !falling; best = i; }
  }
  side.turns.push(last);
  for (let r = 0; r + 1 < side.turns.length; r++) {
    const [a, b] = [side.turns[r], side.turns[r + 1]], sign = r % 2 ? 1 : -1;
    for (let i = a + 1; i < b; i++) y[i] = sign * Math.min(sign * y[b], Math.max(sign * y[i], sign * y[i - 1]));
    // No stretch is quite level
    for (let i = a + 1; i < b; i++) y[i] += 1e-6 * (y[a] + (y[b] - y[a]) * ((i - a) / (b - a)) - y[i]);
  }
  return side;
}

/** Where on stretch `r` the side is at height `h`: a place between two of its points */
function whereAt(side: Side, r: number, h: number): number {
  const { y, turns } = side, falls = r % 2 === 0;
  let lo = turns[r], hi = turns[r + 1];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (falls ? y[mid] >= h : y[mid] <= h) lo = mid; else hi = mid;
  }
  const s = (h - y[lo]) / (y[hi] - y[lo] || 1);
  return lo + Math.min(1, Math.max(0, s));
}
const along = (v: number[], at: number) => { const i = Math.min(v.length - 2, Math.floor(at)); return v[i] + (v[i + 1] - v[i]) * (at - i); };

/**
 * Walk two sides together from top to bottom. Think of every pair (a stretch of one, a stretch of the other) as a room.
 * Inside a room the pairs at equal heights make one passage, with a door at its upper and its lower end, and
 * each door leads to exactly one other room. So there is nothing to choose, no passage is walked twice, and the only
 * ways out of the maze are the common top and the common bottom.
 */
function walk(a: Side, b: Side): { at: [number, number][]; h: number[] } {
  let r = 0, q = 0, down = true, now = 1;
  const rooms = (a.turns.length - 1) * (b.turns.length - 1);
  const at: [number, number][] = [[0, 0]], h = [1];
  const end = (side: Side, run: number, low: boolean) => side.turns[(run % 2 === 0) === low ? run + 1 : run];
  for (let count = 0; count <= rooms; count++) {
    const ia = end(a, r, down), ib = end(b, q, down), ya = a.y[ia], yb = b.y[ib];
    // At a tie the first pen counts as the one that turns
    const first = down ? ya >= yb : ya <= yb, until = first ? ya : yb;
    const heights: number[] = [];
    for (const [side, run] of [[a, r], [b, q]] as const) {
      for (let i = side.turns[run] + 1; i < side.turns[run + 1]; i++) { const y = side.y[i]; if (down ? y < now && y > until : y > now && y < until) heights.push(y); }
    }
    heights.sort((m, n) => (down ? n - m : m - n));
    heights.push(until);
    for (const y of heights) {
      if (y === h[h.length - 1]) continue;
      at.push([y === ya && y === until && first ? ia : whereAt(a, r, y), y === yb && y === until && !first ? ib : whereAt(b, q, y)]);
      h.push(y);
    }
    now = until;
    if (down && ia === a.y.length - 1 && ib === b.y.length - 1 && ya === yb) { at[at.length - 1] = [ia, ib]; return { at, h }; }
    if (first) r += ia === a.turns[r] ? -1 : 1; else q += ib === b.turns[q] ? -1 : 1;
    down = !down;
  }
  throw new Error('The two pens did not meet at the bottom');
}

const topOf = (line: Line) => line.y.indexOf(Math.max(...line.y));
const bottomOf = (line: Line) => line.y.indexOf(Math.min(...line.y));
/** Both sides of a line, top to bottom. They meet again at its lowest point. */
export function sidesOf(line: Line): [Side, Side] {
  const top = topOf(line), bottom = bottomOf(line);
  return [makeSide(line, top, bottom, 1), makeSide(line, top, bottom, -1)];
}

/**
 * Both whole lines walked together, once round. There are two ways to pair their sides: `crossed` takes the other.
 * The result is closed: it ends where it starts, at the top.
 */
export function trace(a: Line, b: Line, crossed = false): Walk {
  const A = sidesOf(a), B = sidesOf(b), out: Walk = { u: [], v: [], h: [], onA: [], onB: [] };
  for (const i of [0, 1]) {
    const sa = A[i], sb = B[crossed ? 1 - i : i], { at, h } = walk(sa, sb);
    const order = at.map((_, k) => k);
    if (i) order.reverse();
    for (const k of i ? order.slice(1, -1) : order) {
      const [p, q] = at[k];
      out.u.push(along(sa.x, p));
      out.v.push(along(sb.x, q));
      out.h.push(h[k]);
      out.onA.push(sa.at[Math.round(p)]);
      out.onB.push(sb.at[Math.round(q)]);
    }
  }
  return out;
}

/** The path in space that a walk names, with equally spaced points: `each` down one side and as many up the other */
export function pathInSpace({ u, v, h }: Walk, each: number): { x: Float32Array; y: Float32Array; z: Float32Array; length: number } {
  const n = h.length, bottom = h.indexOf(-1), out = { x: new Float32Array(2 * each), y: new Float32Array(2 * each), z: new Float32Array(2 * each), length: 0 };
  for (const [from, to, start] of [[0, bottom, 0], [bottom, n, each]]) {
    const far = [0];
    for (let i = from; i < to; i++) { const j = (i + 1) % n; far.push(far[i - from] + Math.hypot(u[j] - u[i], v[j] - v[i], h[j] - h[i])); }
    const whole = far[to - from];
    out.length += whole;
    for (let k = 0, i = 0; k < each; k++) {
      const at = (whole * k) / each;
      while (i < to - from - 1 && far[i + 1] <= at) i++;
      const s = (at - far[i]) / (far[i + 1] - far[i] || 1), p = from + i, q = (p + 1) % n;
      out.x[start + k] = u[p] + (u[q] - u[p]) * s;
      out.z[start + k] = v[p] + (v[q] - v[p]) * s;
      out.y[start + k] = h[p] + (h[q] - h[p]) * s;
    }
  }
  return out;
}
