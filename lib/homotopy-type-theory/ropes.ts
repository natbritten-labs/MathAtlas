/** A place on the floor, seen from above */
export type Place = [number, number];
/** A column: where it stands, and how thick it is */
export interface Column { at: Place; r: number }

/** The ring that every rope starts from is at the origin */
export const RING: Place = [0, 0];
/** Half the thickness of a silk rope, and of the golden one */
export const THIN = 0.07, THICK = 0.095;
/** The golden column, then the plain ones */
export const COLUMNS: Column[] = [
  { at: [4.9, 0], r: 0.52 },
  { at: [-6.9, 1.3], r: 0.34 },
  { at: [5.95, 3.9], r: 0.34 },
  { at: [-4.2, 5.5], r: 0.34 },
];
export const GOLD = COLUMNS[0];

const apart = (a: Place, b: Place) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export function lengthOf(path: Place[]): number {
  let sum = 0;
  for (let i = 1; i < path.length; i++) sum += apart(path[i - 1], path[i]);
  return sum;
}

/** The first part of a path, up to a length. This is the whole of drawing a rope home: it never leaves its own track. */
export function firstPart(path: Place[], length: number): Place[] {
  const part: Place[] = [path[0]];
  let left = length;
  for (let i = 1; i < path.length && left > 0; i++) {
    const [a, b] = [path[i - 1], path[i]], step = apart(a, b);
    if (step > left) { const t = left / step; part.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); break; }
    part.push(b);
    left -= step;
  }
  return part;
}

/** The same path, as `n` places the same distance apart along it */
export function evenly(path: Place[], n: number): Place[] {
  const step = lengthOf(path) / (n - 1), out: Place[] = [path[0]];
  let gone = 0, k = 1;
  for (let i = 1; i < n - 1; i++) {
    const want = i * step;
    while (k < path.length - 1 && gone + apart(path[k - 1], path[k]) < want) { gone += apart(path[k - 1], path[k]); k++; }
    const d = apart(path[k - 1], path[k]), t = d > 0 ? Math.min(1, (want - gone) / d) : 0;
    out.push([path[k - 1][0] + (path[k][0] - path[k - 1][0]) * t, path[k - 1][1] + (path[k][1] - path[k - 1][1]) * t]);
  }
  out.push(path[path.length - 1]);
  return out;
}

/** The angle a path goes through as seen from a column, in radians, anticlockwise from above */
export function sweep(path: Place[], [cx, cy]: Place): number {
  let sum = 0;
  for (let i = 1; i < path.length; i++) {
    const [ax, ay, bx, by] = [path[i - 1][0] - cx, path[i - 1][1] - cy, path[i][0] - cx, path[i][1] - cy];
    sum += Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
  }
  return sum;
}
/** How many times a closed path goes round a column */
export const turnsOf = (loop: Place[], column: Place) => Math.round(sweep(loop, column) / (2 * Math.PI)) + 0;

/**
 * The shortest rope from the ring to a place, for a given way round the column. `far` is how far that place is from
 * the column's axis, and `angle` how far round it is from the ring, where more than one turn is a different way.
 */
export function tautLength(d: number, r: number, far: number, angle: number): number {
  const free = Math.acos(r / d) + Math.acos(Math.min(1, r / far)), a = Math.abs(angle);
  if (a <= free) return Math.sqrt(Math.max(0, d * d + far * far - 2 * d * far * Math.cos(a)));
  return Math.sqrt(d * d - r * r) + Math.sqrt(Math.max(0, far * far - r * r)) + r * (a - free);
}
/** The shortest loop that goes round the column n times: two straight pieces and an arc, or nothing at all */
export const loopLength = (d: number, r: number, n: number) => tautLength(d, r, d, 2 * Math.PI * n);

/** The same shortest rope as places, from the ring round a column whose clearance is r */
export function tautPath(column: Place, r: number, far: number, angle: number, n: number): Place[] {
  const d = apart(RING, column), from = Math.atan2(RING[1] - column[1], RING[0] - column[0]);
  const s = angle < 0 ? -1 : 1, a = Math.abs(angle), [p, q] = [Math.acos(r / d), Math.acos(Math.min(1, r / far))];
  const at = (rho: number, turn: number): Place => [column[0] + rho * Math.cos(from + s * turn), column[1] + rho * Math.sin(from + s * turn)];
  if (a <= p + q) return evenly([at(d, 0), at(far, a)], n);
  const arcs = Math.max(2, Math.ceil((a - p - q) / 0.02));
  return evenly([at(d, 0), ...Array.from({ length: arcs + 1 }, (_, i) => at(r, p + ((a - p - q) * i) / arcs)), at(far, a)], n);
}

/** Moves a place straight out of any column it is in. `room` is half the thickness of the rope. */
export function keepOut(p: Place, columns: Column[], room: number) {
  for (const { at, r } of columns) {
    const dx = p[0] - at[0], dy = p[1] - at[1], need = r + room, far2 = dx * dx + dy * dy;
    if (far2 < need * need && far2 > 1e-12) { const k = need / Math.sqrt(far2); p[0] = at[0] + dx * k; p[1] = at[1] + dy * k; }
  }
}

/**
 * Holds both ends of a rope and pulls it in. Every part of it moves towards the straight line between its neighbours,
 * near ones and far ones in turn, and nothing may enter a column. No step is as long as a column is wide, so the rope
 * cannot jump over one. Each call takes `by` from its length, as far as it will go, and says whether it is tight.
 */
export function createPull(start: Place[], columns: Column[], room: number) {
  const n = start.length, points = start.map((p): Place => [p[0], p[1]]);
  const step = 0.25 * (Math.min(...columns.map((c) => c.r)) + room);
  let shift = 0, idle = 0;
  const put = (from: Place[]) => from.forEach((p, i) => { points[i][0] = p[0]; points[i][1] = p[1]; });
  /** Straightens the rope over stretches of 2k places. Undone if that made it longer. */
  const straighten = (k: number, length: number): number => {
    const old = points.map((p): Place => [p[0], p[1]]);
    shift = (shift + 7) % k;
    for (let i = k + shift; i < n - k; i += k) {
      let dx = 0.25 * (old[i - k][0] + old[i + k][0]) - 0.5 * old[i][0], dy = 0.25 * (old[i - k][1] + old[i + k][1]) - 0.5 * old[i][1];
      const far = Math.hypot(dx, dy), most = Math.min(1, step / Math.max(far, 1e-9));
      dx *= most; dy *= most;
      for (let j = 1 - k; j < k; j++) { const w = 1 - Math.abs(j) / k; points[i + j][0] += dx * w; points[i + j][1] += dy * w; }
    }
    for (let i = 1; i < n - 1; i++) keepOut(points[i], columns, room);
    const now = lengthOf(points);
    if (now <= length) return now;
    put(old);
    return length;
  };
  return {
    points,
    pull(by: number, rounds = 24): boolean {
      const before = lengthOf(points);
      let now = before;
      for (let i = 0; i < rounds && now > before - by; i++) for (let k = Math.max(1, n >> 3); k >= 1 && now > before - by; k >>= 1) now = straighten(k, now);
      put(evenly(points, n));
      for (let i = 1; i < n - 1; i++) keepOut(points[i], columns, room);
      if (before - now < Math.min(0.02 * by, 1e-3)) idle++; else idle = 0;
      return idle > 3 || now < 0.02;
    },
  };
}
