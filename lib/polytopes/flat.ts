/** Convexity in the plane: polygons, hulls step by step, sums, polar partners, lamps, flips and symmetrising. */
export type P2 = readonly [number, number];

export const area = (p: readonly P2[]): number => p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0) / 2;
export const perimeter = (p: readonly P2[]): number => p.reduce((s, [x, y], i) => s + Math.hypot(p[(i + 1) % p.length][0] - x, p[(i + 1) % p.length][1] - y), 0);
/** Twice the area of a triangle: positive when a, b, c turn left. */
export const turn = (a: P2, b: P2, c: P2): number => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
export function centroid(p: readonly P2[]): P2 {
  const a = area(p);
  if (Math.abs(a) < 1e-12) return [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
  let [x, y] = [0, 0];
  p.forEach((q, i) => {
    const r = p[(i + 1) % p.length];
    const c = q[0] * r[1] - r[0] * q[1];
    x += (q[0] + r[0]) * c;
    y += (q[1] + r[1]) * c;
  });
  return [x / (6 * a), y / (6 * a)];
}
export const inside = (p: readonly P2[], [x, y]: P2): boolean => {
  let odd = false;
  p.forEach(([ax, ay], i) => {
    const [bx, by] = p[(i + 1) % p.length];
    if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) odd = !odd;
  });
  return odd;
};

export type HullMethod = 'wrap' | 'scan' | 'quick';
/** One picture of a hull at work: the chain so far, the point being asked about, and how many turns have been tested. */
export interface HullFrame {
  chain: number[];
  /** Further pieces already settled, for the method that divides. */
  asking: number | null;
  tests: number;
  /** Points known to be inside. */
  out: number[];
  text: string;
}
/** Every step of finding a hull in one of three ways. The last frame's chain is the hull, anticlockwise. */
export function hullSteps(pts: readonly P2[], method: HullMethod): HullFrame[] {
  const frames: HullFrame[] = [];
  const n = pts.length;
  if (n < 3) return [{ chain: pts.map((_, i) => i), asking: null, tests: 0, out: [], text: 'Fewer than three points.' }];
  let tests = 0;
  const left = (a: number, b: number, c: number) => {
    tests++;
    return turn(pts[a], pts[b], pts[c]);
  };
  const order = pts.map((_, i) => i).sort((a, b) => pts[a][0] - pts[b][0] || pts[a][1] - pts[b][1]);
  if (method === 'wrap') {
    const chain = [order[0]];
    for (;;) {
      const at = chain[chain.length - 1];
      let next = at === 0 ? 1 : 0;
      for (let i = 0; i < n; i++) {
        if (i === at || i === next) continue;
        const t = left(at, next, i);
        if (t < 0 || (t === 0 && Math.hypot(pts[i][0] - pts[at][0], pts[i][1] - pts[at][1]) > Math.hypot(pts[next][0] - pts[at][0], pts[next][1] - pts[at][1]))) next = i;
      }
      if (next === chain[0] || chain.length > n) break;
      chain.push(next);
      frames.push({ chain: chain.slice(), asking: next, tests, out: [], text: 'The string swings until it meets the next point.' });
    }
    frames.push({ chain, asking: null, tests, out: [], text: 'Back at the start: the string is tight.' });
    return frames;
  }
  if (method === 'scan') {
    const half = (list: number[], done: number[]) => {
      const chain: number[] = [];
      for (const i of list) {
        while (chain.length > 1 && left(chain[chain.length - 2], chain[chain.length - 1], i) <= 0) {
          chain.pop();
          frames.push({ chain: [...done, ...chain, i], asking: i, tests, out: [], text: 'A right turn would make a dent, so the middle point goes.' });
        }
        chain.push(i);
        frames.push({ chain: [...done, ...chain], asking: i, tests, out: [], text: 'A left turn: keep it and move on.' });
      }
      return chain.slice(0, -1);
    };
    const low = half(order, []);
    const chain = [...low, ...half(order.slice().reverse(), low)];
    frames.push({ chain, asking: null, tests, out: [], text: 'Once along the bottom, once back along the top, and it is closed.' });
    return frames;
  }
  // Divide: the point farthest from a line is a corner, and all in the triangle it makes can be forgotten.
  const [first, last] = [order[0], order[n - 1]];
  let chain = [first, last];
  const out: number[] = [];
  const split = (a: number, b: number, list: number[]) => {
    let far = -1;
    let best = 1e-14;
    const beyond = list.filter((i) => {
      const t = -left(a, b, i);
      if (t > best) [best, far] = [t, i];
      return t > 1e-14;
    });
    if (far < 0) return;
    chain = chain.flatMap((v) => (v === a ? [a, far] : [v]));
    const rest = beyond.filter((i) => i !== far);
    const gone = rest.filter((i) => turn(pts[a], pts[far], pts[i]) >= 0 && turn(pts[far], pts[b], pts[i]) >= 0);
    out.push(...gone);
    frames.push({ chain: chain.slice(), asking: far, tests, out: out.slice(), text: `The farthest point beyond a side is a corner. ${gone.length} ${gone.length === 1 ? 'point' : 'points'} in the new triangle can be forgotten.` });
    const keep = rest.filter((i) => !gone.includes(i));
    split(a, far, keep);
    split(far, b, keep);
  };
  const others = order.slice(1, -1);
  split(first, last, others);
  split(last, first, others);
  frames.push({ chain, asking: null, tests, out: others.filter((i) => !chain.includes(i)), text: 'Nothing is left outside.' });
  return frames;
}
/** The corners of the convex hull, anticlockwise, without points in the middle of a side. */
export function hull2(pts: readonly P2[]): P2[] {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (s.length < 3) return s;
  const half = (list: P2[]) => {
    const c: P2[] = [];
    for (const p of list) {
      while (c.length > 1 && turn(c[c.length - 2], c[c.length - 1], p) <= 1e-12) c.pop();
      c.push(p);
    }
    return c.slice(0, -1);
  };
  return [...half(s), ...half(s.slice().reverse())];
}

/** The part of a polygon where a·x ≤ b. Right for convex polygons. */
export function clip(p: readonly P2[], a: P2, b: number): P2[] {
  const out: P2[] = [];
  p.forEach((q, i) => {
    const r = p[(i + 1) % p.length];
    const [dq, dr] = [a[0] * q[0] + a[1] * q[1] - b, a[0] * r[0] + a[1] * r[1] - b];
    if (dq <= 0) out.push(q);
    if (dq < 0 !== dr < 0 && dq !== 0 && dr !== 0) {
      const t = dq / (dq - dr);
      out.push([q[0] + t * (r[0] - q[0]), q[1] + t * (r[1] - q[1])]);
    }
  });
  return out;
}
/** What two convex polygons (anticlockwise) have in common. */
export function common(a: readonly P2[], b: readonly P2[]): P2[] {
  let out: P2[] = a.slice();
  for (let i = 0; i < b.length && out.length; i++) {
    const [p, q] = [b[i], b[(i + 1) % b.length]];
    const n: P2 = [q[1] - p[1], p[0] - q[0]];
    out = clip(out, n, n[0] * p[0] + n[1] * p[1]);
  }
  return out;
}

/** The nearest pair of points of two convex polygons; `gap` is 0 when they meet. */
export function nearest(a: readonly P2[], b: readonly P2[]): { gap: number; from: P2; to: P2 } {
  const shared = common(a, b);
  if (shared.length) {
    const c = centroid(shared);
    return { gap: 0, from: c, to: c };
  }
  let best = { gap: Infinity, from: a[0], to: b[0] };
  const test = (p: P2, q: P2, r: P2, swap: boolean) => {
    const [dx, dy] = [r[0] - q[0], r[1] - q[1]];
    const t = Math.max(0, Math.min(1, ((p[0] - q[0]) * dx + (p[1] - q[1]) * dy) / (dx * dx + dy * dy || 1)));
    const s: P2 = [q[0] + t * dx, q[1] + t * dy];
    const gap = Math.hypot(p[0] - s[0], p[1] - s[1]);
    if (gap < best.gap) best = { gap, from: swap ? s : p, to: swap ? p : s };
  };
  a.forEach((p) => b.forEach((q, i) => test(p, q, b[(i + 1) % b.length], false)));
  b.forEach((p) => a.forEach((q, i) => test(p, q, a[(i + 1) % a.length], true)));
  return best;
}

/** The sum of two convex polygons: every point of one added to every point of the other. Sides merge in order of direction. */
export function sum(a: readonly P2[], b: readonly P2[]): P2[] {
  const low = (p: readonly P2[]) => p.reduce((m, q, i) => (q[1] < p[m][1] || (q[1] === p[m][1] && q[0] < p[m][0]) ? i : m), 0);
  const [i0, j0] = [low(a), low(b)];
  const out: P2[] = [];
  let [i, j] = [0, 0];
  while (i < a.length || j < b.length) {
    const [p, q] = [a[(i0 + i) % a.length], b[(j0 + j) % b.length]];
    out.push([p[0] + q[0], p[1] + q[1]]);
    const [pn, qn] = [a[(i0 + i + 1) % a.length], b[(j0 + j + 1) % b.length]];
    const z = (pn[0] - p[0]) * (qn[1] - q[1]) - (pn[1] - p[1]) * (qn[0] - q[0]);
    if (j >= b.length || (i < a.length && z > 0)) i++;
    else if (i >= a.length || z < 0) j++;
    else {
      i++;
      j++;
    }
  }
  return out;
}
export const stretch = (p: readonly P2[], k: number): P2[] => p.map(([x, y]) => [k * x, k * y]);
export const shift = (p: readonly P2[], [x, y]: P2): P2[] => p.map((q) => [q[0] + x, q[1] + y]);
export const rotate = (p: readonly P2[], angle: number): P2[] => p.map(([x, y]) => [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle)]);
export const regular = (n: number, r = 1, start = 0): P2[] => Array.from({ length: n }, (_, i) => [r * Math.cos(start + (2 * Math.PI * i) / n), r * Math.sin(start + (2 * Math.PI * i) / n)]);
/** The mixed area of two convex polygons: how area(A + tB) grows in the middle, area(A) + 2t·mixed + t²·area(B). */
export const mixedArea = (a: readonly P2[], b: readonly P2[]): number => (area(sum(a, b)) - area(a) - area(b)) / 2;

/** The polar partner of a convex polygon round the origin: a side for each corner, a corner for each side. Null if the origin is not inside. */
export function polar(p: readonly P2[]): P2[] | null {
  const out: P2[] = [];
  for (let i = 0; i < p.length; i++) {
    const [a, b] = [p[i], p[(i + 1) % p.length]];
    const n: P2 = [b[1] - a[1], a[0] - b[0]];
    const d = n[0] * a[0] + n[1] * a[1];
    if (d < 1e-9) return null;
    out.push([n[0] / d, n[1] / d]);
  }
  return out;
}

/** What a lamp at a point inside a polygon lights: the region visible from it. */
export function lit(room: readonly P2[], lamp: P2): P2[] {
  const angles = room.flatMap(([x, y]) => {
    const a = Math.atan2(y - lamp[1], x - lamp[0]);
    return [a - 1e-5, a, a + 1e-5];
  }).sort((a, b) => a - b);
  return angles.map((a) => {
    const [dx, dy] = [Math.cos(a), Math.sin(a)];
    let t = Infinity;
    room.forEach(([px, py], i) => {
      const [qx, qy] = room[(i + 1) % room.length];
      const [ex, ey] = [qx - px, qy - py];
      const z = dx * ey - dy * ex;
      if (Math.abs(z) < 1e-14) return;
      const [wx, wy] = [px - lamp[0], py - lamp[1]];
      const s = (wx * ey - wy * ex) / z;
      const u = (wx * dy - wy * dx) / z;
      if (s > 1e-9 && u >= -1e-9 && u <= 1 + 1e-9 && s < t) t = s;
    });
    return Number.isFinite(t) ? [lamp[0] + t * dx, lamp[1] + t * dy] : lamp;
  });
}
/** All the places from which one lamp would light the whole room: the room cut down by the line of every wall. Empty if there are none. */
export function kernel(room: readonly P2[]): P2[] {
  const p = area(room) < 0 ? room.slice().reverse() : room;
  const big = Math.max(...p.flat().map(Math.abs)) * 2 + 1;
  let out: P2[] = [[-big, -big], [big, -big], [big, big], [-big, big]];
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length];
    const n: P2 = [b[1] - a[1], a[0] - b[0]];
    if (Math.hypot(...n) > 1e-12) out = clip(out, n, n[0] * a[0] + n[1] * a[1]);
  });
  return Math.abs(area(out)) > 1e-9 ? out : [];
}
const between = (a: P2, b: P2, c: P2, d: P2) => {
  const [p, q, r, s] = [turn(a, b, c), turn(a, b, d), turn(c, d, a), turn(c, d, b)];
  return p * q < 0 && r * s < 0;
};
/** Whether a closed line crosses itself. */
export function crossesItself(p: readonly P2[]): boolean {
  for (let i = 0; i < p.length; i++) for (let j = i + 2; j < p.length; j++) {
    if (i === 0 && j === p.length - 1) continue;
    if (between(p[i], p[(i + 1) % p.length], p[j], p[(j + 1) % p.length])) return true;
  }
  return false;
}
/** A drawn line made into a room: evenly spaced corners, anticlockwise, fewer where it is nearly straight. Null if it is too small or crosses itself. */
export function tidy(line: readonly P2[], corners = 40): P2[] | null {
  if (line.length < 3) return null;
  const total = perimeter(line);
  if (total < 1e-6) return null;
  const pts: P2[] = [];
  let need = 0;
  let walked = 0;
  line.forEach((a, i) => {
    const b = line[(i + 1) % line.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (need <= walked + l && pts.length < corners && l > 0) {
      const t = (need - walked) / l;
      pts.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
      need += total / corners;
    }
    walked += l;
  });
  let out = pts;
  for (let pass = 0; pass < 3; pass++) out = out.filter((p, i) => out.length < 5 || Math.abs(turn(out[(i + out.length - 1) % out.length], p, out[(i + 1) % out.length])) > 1e-4 * total * total || i % 2 === pass % 2);
  if (Math.abs(area(out)) < 0.002 * total * total || crossesItself(out)) return null;
  return area(out) < 0 ? out.slice().reverse() : out;
}
/** Dents of a polygon: runs of corners between two neighbouring corners of the hull. */
export function pockets(p: readonly P2[]): { from: number; to: number }[] {
  const corners = new Set(hull2(p).map(([x, y]) => `${x},${y}`));
  const on = p.flatMap(([x, y], i) => (corners.has(`${x},${y}`) ? [i] : []));
  const n = p.length;
  return on.flatMap((a, k) => {
    const b = on[(k + 1) % on.length];
    const between: number[] = [];
    for (let i = (a + 1) % n; i !== b; i = (i + 1) % n) between.push(i);
    const l = Math.hypot(p[b][0] - p[a][0], p[b][1] - p[a][1]);
    return between.some((i) => Math.abs(turn(p[a], p[b], p[i])) > 1e-9 * (l * l + 1)) ? [{ from: a, to: b }] : [];
  });
}
/** Turn a dent inside out: reflect its corners in the line across its mouth. `t` from 0 to 1 swings it over, seen from above. */
export function flip(p: readonly P2[], { from, to }: { from: number; to: number }, t = 1): P2[] {
  const [a, b] = [p[from], p[to]];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n: P2 = [(b[1] - a[1]) / l, (a[0] - b[0]) / l];
  const out = p.slice();
  for (let i = (from + 1) % p.length; i !== to; i = (i + 1) % p.length) {
    const d = (p[i][0] - a[0]) * n[0] + (p[i][1] - a[1]) * n[1];
    const move = d * (Math.cos(Math.PI * t) - 1);
    out[i] = [p[i][0] + move * n[0], p[i][1] + move * n[1]];
  }
  return out;
}

/**
 * Steiner's symmetrising: slide every chord in one direction until its middle lies on a line through the
 * origin. The area is the same; a dented shape is allowed, and its chords' pieces are pushed together.
 */
export function symmetrise(p: readonly P2[], angle: number, most = 240): P2[] {
  const q = rotate(p, -angle);
  const xs = [...new Set(q.map(([x]) => x))].sort((a, b) => a - b);
  const span = xs[xs.length - 1] - xs[0];
  if (!(span > 0)) return p.slice();
  const lengthAt = (x: number) => {
    const ys: number[] = [];
    q.forEach(([ax, ay], i) => {
      const [bx, by] = q[(i + 1) % q.length];
      if (ax > x !== bx > x) ys.push(ay + ((x - ax) / (bx - ax)) * (by - ay));
    });
    ys.sort((a, b) => a - b);
    let s = 0;
    for (let i = 0; i + 1 < ys.length; i += 2) s += ys[i + 1] - ys[i];
    return s;
  };
  const top: P2[] = [];
  const e = span * 1e-9;
  const push = (x: number, l: number) => {
    const last = top[top.length - 1];
    if (!last || Math.abs(last[0] - x) > span * 1e-7 || Math.abs(last[1] - l / 2) > span * 1e-7) top.push([x, l / 2]);
  };
  xs.forEach((x, i) => {
    if (i) push(x, lengthAt(x - e));
    if (i < xs.length - 1) push(x, lengthAt(x + e));
  });
  let out: P2[] = [...top.map(([x, h]): P2 => [x, -h]), ...top.slice().reverse()].filter((v, i, l) => {
    const w = l[(i + 1) % l.length];
    return Math.hypot(v[0] - w[0], v[1] - w[1]) > span * 1e-7;
  });
  if (out.length > most) {
    // Drop the corners that matter least, then put the area back exactly.
    const before = area(out);
    while (out.length > most) {
      const cost = out.map((v, i) => Math.abs(turn(out[(i + out.length - 1) % out.length], v, out[(i + 1) % out.length])));
      const limit = cost.slice().sort((a, b) => a - b)[Math.max(1, Math.floor((out.length - most) / 2))];
      let skip = false;
      out = out.filter((_, i) => {
        if (skip || cost[i] > limit) {
          skip = false;
          return true;
        }
        skip = true;
        return false;
      });
    }
    out = stretch(out, Math.sqrt(before / area(out)));
  }
  return rotate(out, angle);
}
/** How far a shape is from round: 1 for a circle, more for anything else. Perimeter² over 4π times the area. */
export const roundness = (p: readonly P2[]): number => perimeter(p) ** 2 / (4 * Math.PI * Math.abs(area(p)));

/** Shortest path for a point among convex obstacles, through their corners. Null if there is none. */
export function route(start: P2, end: P2, obstacles: readonly (readonly P2[])[], room: readonly [number, number, number, number]): P2[] | null {
  const strictly = (o: readonly P2[], p: P2, slack: number) => o.every((a, i) => turn(a, o[(i + 1) % o.length], p) > slack);
  const free = (p: P2) => p[0] >= room[0] && p[0] <= room[1] && p[1] >= room[2] && p[1] <= room[3] && !obstacles.some((o) => strictly(o, p, 1e-7));
  if (!free(start) || !free(end)) return null;
  const blocked = (p: P2, q: P2) => obstacles.some((o) => {
    // Clip the segment to the obstacle; it is blocked if a real stretch lies strictly inside.
    let [lo, hi] = [0, 1];
    for (let i = 0; i < o.length; i++) {
      const [a, b] = [o[i], o[(i + 1) % o.length]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [dp, dq] = [turn(a, b, p) / l - 1e-7, turn(a, b, q) / l - 1e-7];
      if (dp <= 0 && dq <= 0) return false;
      if (dp <= 0) lo = Math.max(lo, dp / (dp - dq));
      else if (dq <= 0) hi = Math.min(hi, dp / (dp - dq));
    }
    return hi - lo > 1e-9;
  });
  const nodes = [start, end, ...obstacles.flatMap((o) => o).filter(free)];
  const far = nodes.map((_, i) => (i ? Infinity : 0));
  const back = nodes.map(() => -1);
  const done = nodes.map(() => false);
  for (;;) {
    let u = -1;
    far.forEach((d, i) => {
      if (!done[i] && d < Infinity && (u < 0 || d < far[u])) u = i;
    });
    if (u < 0) return null;
    if (u === 1) break;
    done[u] = true;
    nodes.forEach((p, v) => {
      if (done[v]) return;
      const d = far[u] + Math.hypot(p[0] - nodes[u][0], p[1] - nodes[u][1]);
      if (d < far[v] - 1e-12 && !blocked(nodes[u], p)) [far[v], back[v]] = [d, u];
    });
  }
  const path: P2[] = [];
  for (let i = 1; i >= 0; i = back[i]) path.unshift(nodes[i]);
  return path;
}
