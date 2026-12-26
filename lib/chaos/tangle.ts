/** Poincaré's tangle: the curves into and out of a saddle, how far they miss, and the Sitnikov problem. */
import { findRoot } from '@/lib/mechanics/numerics';

export type Place = [number, number];

// ---------------------------------------------------------------------------
// The two curves of the kicked rotor's saddle
// ---------------------------------------------------------------------------

/** The kicked rotor with its angle measured from the upside-down rest state; angles are not wrapped. */
const step = (q: number, p: number, K: number): Place => {
  const next = p + K * Math.sin(q);
  return [q + next, next];
};
/** Growth factor at the saddle. */
export const saddleGrowth = (K: number): number => 1 + K / 2 + Math.sqrt(K + (K * K) / 4);

export interface Curve {
  points: Place[];
  length: number;
  /** True if the curve was cut off to save time. */
  cut: boolean;
}
/**
 * The curve that leaves the saddle at q = 0 upwards, followed until `folds` kicks after it first gets going.
 * New points are put in wherever neighbours come out more than `gap` apart.
 */
export function outwardCurve(K: number, folds: number, gap = 0.04, limit = 60000): Curve {
  const grow = saddleGrowth(K);
  // One "fundamental piece": from a small step along the curve to its own image.
  const small = 1e-4;
  const start = (s: number): Place => {
    const r = small * grow ** s;
    return [r, (r * (grow - 1)) / grow];
  };
  const lead = Math.max(1, Math.round(Math.log(Math.PI / small) / Math.log(grow)));
  const at = (s: number, kicks: number): Place => {
    let [q, p] = start(s);
    for (let i = 0; i < kicks; i++) [q, p] = step(q, p, K);
    return [q, p];
  };
  const points: Place[] = [[0, 0]];
  let length = 0;
  let cut = false;
  for (let kicks = 0; kicks <= lead + folds && !cut; kicks++) {
    const whole = Math.floor(kicks);
    let ds = 0.05;
    let s = 0;
    let last = at(0, whole);
    if (kicks === 0) points.push(last);
    while (s < 1) {
      const to = Math.min(1, s + ds);
      const next = at(to, whole);
      const d = Math.hypot(next[0] - last[0], next[1] - last[1]);
      if (d > gap && ds > 1e-9) {
        ds /= 2;
        continue;
      }
      length += d;
      points.push(next);
      last = next;
      s = to;
      if (d < gap / 3) ds *= 1.6;
      if (points.length >= limit) {
        cut = true;
        break;
      }
    }
  }
  return { points, length, cut };
}
/** The curve into the saddle at q = 2π is the mirror image of the curve out of the one at 0. */
export const inwardOf = (c: Curve, K: number): Curve => ({
  ...c,
  // Running time backwards swaps (q, p) with (−q, p + K sin q); shifted by a whole turn.
  points: c.points.map(([q, p]) => [2 * Math.PI - q, p + K * Math.sin(q)]),
});
/** The patch shut in by the two curves between the crossing half a turn on and the next one, as a closed ring of points. */
export function firstPatch(out: Curve, into: Curve): Place[] {
  const a = out.points;
  const b = into.points;
  const from = a.findIndex(([q]) => q >= Math.PI);
  if (from < 1) return [];
  // The two curves are mirror images, so both reach half a turn at the same point of their lists.
  for (let i = from + 1; i + 1 < a.length; i++)
    for (let j = from - 1; j > 0; j--) {
      const hit = meeting(a[i], a[i + 1], b[j], b[j - 1]);
      if (hit) return [...a.slice(from, i + 1), hit, ...b.slice(j, from)];
    }
  return [];
}
/** Where two short lines cross, if they do. */
function meeting(p: Place, q: Place, r: Place, s: Place): Place | null {
  const d = (q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0]);
  if (d === 0) return null;
  const u = ((r[0] - p[0]) * (s[1] - r[1]) - (r[1] - p[1]) * (s[0] - r[0])) / d;
  const v = ((r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0])) / d;
  return u >= 0 && u < 1 && v >= 0 && v < 1 ? [p[0] + u * (q[0] - p[0]), p[1] + u * (q[1] - p[1])] : null;
}
/** A closed ring after some kicks, with points put in wherever its sides grow longer than `gap`. */
export function kickRing(ring: readonly Place[], K: number, kicks: number, gap = 0.05, limit = 20000): Place[] {
  const go = ([q, p]: Place): Place => {
    for (let i = 0; i < kicks; i++) [q, p] = step(q, p, K);
    return [q, p];
  };
  const out: Place[] = [];
  const side = (a: Place, b: Place, A: Place, B: Place, deep: number) => {
    if (deep < 14 && out.length < limit && Math.hypot(A[0] - B[0], A[1] - B[1]) > gap) {
      const m: Place = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const M = go(m);
      side(a, m, A, M, deep + 1);
      side(m, b, M, B, deep + 1);
    } else out.push(B);
  };
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    side(a, b, go(a), go(b), 0);
  });
  return out;
}
/** Area and length of the edge of a closed ring. */
export function measureRing(ring: readonly Place[]): { area: number; edge: number } {
  let [area, edge] = [0, 0];
  ring.forEach(([x, y], i) => {
    const [u, v] = ring[(i + 1) % ring.length];
    area += (x * v - u * y) / 2;
    edge += Math.hypot(u - x, v - y);
  });
  return { area: Math.abs(area), edge };
}
/** Counts the places where two curves cross, with a grid so that long curves stay cheap. */
export function crossings(a: readonly Place[], b: readonly Place[], limit = 4000): Place[] {
  const size = 0.06;
  const grid = new Map<string, number[]>();
  const cells = (p: Place, q: Place) => {
    const out: string[] = [];
    for (let i = Math.floor(Math.min(p[0], q[0]) / size); i <= Math.floor(Math.max(p[0], q[0]) / size); i++)
      for (let j = Math.floor(Math.min(p[1], q[1]) / size); j <= Math.floor(Math.max(p[1], q[1]) / size); j++) out.push(`${i},${j}`);
    return out;
  };
  for (let i = 1; i < b.length; i++)
    for (const c of cells(b[i - 1], b[i])) {
      const list = grid.get(c);
      if (list) list.push(i);
      else grid.set(c, [i]);
    }
  const found: Place[] = [];
  for (let i = 1; i < a.length && found.length < limit; i++) {
    const seen = new Set<number>();
    for (const c of cells(a[i - 1], a[i]))
      for (const j of grid.get(c) ?? []) {
        if (seen.has(j)) continue;
        seen.add(j);
        const [p, q, r, s] = [a[i - 1], a[i], b[j - 1], b[j]];
        const d = (q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0]);
        if (d === 0) continue;
        const u = ((r[0] - p[0]) * (s[1] - r[1]) - (r[1] - p[1]) * (s[0] - r[0])) / d;
        const v = ((r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0])) / d;
        if (u >= 0 && u < 1 && v >= 0 && v < 1) found.push([p[0] + u * (q[0] - p[0]), p[1] + u * (q[1] - p[1])]);
      }
  }
  return found;
}

// ---------------------------------------------------------------------------
// How far do they miss? A pendulum shaken gently by push·cos(beat·t + phase)
// ---------------------------------------------------------------------------

/** Melnikov's first-order answer for the gap in speed at the bottom of the swing, at the worst phase. */
export const melnikovGap = (push: number, beat: number): number => (Math.PI * push) / Math.cosh((Math.PI * beat) / 2);

const RUN = 16;
/** Follows the pendulum, angle measured from hanging, from the upside-down rest state at time −16 to time 0. */
function arrive(offset: number, push: number, beat: number, phase: number, path?: Place[]): Place {
  const n = Math.max(1600, Math.ceil(RUN * beat * 40));
  const h = RUN / n;
  const f = (t: number, q: number) => -Math.sin(q) + push * Math.cos(beat * t + phase);
  let t = -RUN;
  // The upright state wobbles a little with the shaking.
  const w = -push / (1 + beat * beat);
  let q = -Math.PI + w * Math.cos(beat * t + phase) + offset;
  let p = -w * beat * Math.sin(beat * t + phase) + offset;
  for (let i = 0; i < n; i++) {
    path?.push([q, p]);
    const k1 = f(t, q);
    const q2 = q + (h / 2) * p;
    const p2 = p + (h / 2) * k1;
    const k2 = f(t + h / 2, q2);
    const q3 = q + (h / 2) * p2;
    const p3 = p + (h / 2) * k2;
    const k3 = f(t + h / 2, q3);
    const q4 = q + h * p3;
    const p4 = p + h * k3;
    const k4 = f(t + h, q4);
    q += (h / 6) * (p + 2 * p2 + 2 * p3 + p4);
    p += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    t += h;
    if (q > 1) break;
  }
  path?.push([q, p]);
  return [q, p];
}
/** Speed at the bottom of the swing along the curve that leaves the upright state. */
function speedOut(push: number, beat: number, phase: number): number {
  const s = findRoot((k) => Math.max(-3, Math.min(1, arrive(Math.exp(k), push, beat, phase)[0])), -RUN - 1, -RUN + 4, 1e-13, 200);
  return arrive(Math.exp(s), push, beat, phase)[1];
}
/** Speed at the bottom along the curve that leads into the upright state: the same swing run backwards and seen in a mirror. */
const speedIn = (push: number, beat: number, phase: number): number => speedOut(push, beat, Math.PI - phase);
/** The measured gap: speed along the way out less speed along the way in. */
export const measuredGap = (push: number, beat: number, phase: number): number => speedOut(push, beat, phase) - speedIn(push, beat, phase);

// ---------------------------------------------------------------------------
// Sitnikov's problem (1960): a speck on the axis of two circling suns
// ---------------------------------------------------------------------------

/** Distance of each sun from the centre at time t, for suns one unit apart on average that circle once in 2π. */
export function sunDistance(t: number, e: number): number {
  let E = t;
  const m = t - 2 * Math.PI * Math.floor(t / (2 * Math.PI));
  E = m + e * Math.sin(m);
  for (let i = 0; i < 6; i++) E -= (E - e * Math.sin(E) - m) / (1 - e * Math.cos(E));
  return 0.5 * (1 - e * Math.cos(E));
}
const pull = (t: number, z: number, e: number): number => {
  const r = sunDistance(t, e);
  return -z / Math.sqrt(z * z + r * r) ** 3;
};
/** Follows the speck from the plane at speed v until it comes back. Null if it is still away after `limit` time. */
export function comeBack(t0: number, v: number, e: number, limit: number, path?: Place[]): { t: number; v: number } | null {
  let t = t0;
  let z = 0;
  let u = Math.abs(v);
  while (t - t0 < limit) {
    path?.push([t, z]);
    const h = Math.min(0.5, 0.03 * (1 + 2.2 * Math.abs(z)));
    const next = rk(t, z, u, h, e);
    if (next[0] <= 0 && t > t0) {
      // Land on the plane by shortening the step.
      let k = (h * z) / (z - next[0]);
      for (let i = 0; i < 12; i++) {
        const at = rk(t, z, u, k, e);
        const d = at[0] / at[1];
        k -= d;
        if (Math.abs(d) < 1e-14) break;
      }
      const at = rk(t, z, u, k, e);
      path?.push([t + k, 0]);
      return { t: t + k, v: Math.abs(at[1]) };
    }
    [z, u] = next;
    t += h;
    if (z > 400) return null;
  }
  return null;
}
function rk(t: number, z: number, u: number, h: number, e: number): Place {
  const k1 = pull(t, z, e);
  const z2 = z + (h / 2) * u;
  const u2 = u + (h / 2) * k1;
  const k2 = pull(t + h / 2, z2, e);
  const z3 = z + (h / 2) * u2;
  const u3 = u + (h / 2) * k2;
  const k3 = pull(t + h / 2, z3, e);
  const z4 = z + h * u3;
  const u4 = u + h * k3;
  const k4 = pull(t + h, z4, e);
  return [z + (h / 6) * (u + 2 * u2 + 2 * u3 + u4), u + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4)];
}
const YEAR = 2 * Math.PI;
/** Whole years spent away on each trip, for a start at time t0 and speed v. −1 marks a trip that never ended in the time allowed. */
export function trips(v: number, e: number, t0: number, count: number, longest = 60): number[] {
  const out: number[] = [];
  let at = { t: t0, v };
  for (let i = 0; i < count; i++) {
    const back = comeBack(at.t, at.v, e, longest * YEAR);
    if (!back) {
      out.push(-1);
      break;
    }
    out.push(Math.floor((back.t - at.t) / YEAR));
    at = back;
  }
  return out;
}
export interface Script {
  v: number;
  /** How many of the asked-for trips were matched. */
  met: number;
  /** Width of the last window of starting speeds that gives them all. */
  room: number;
}
/** Looks for a starting speed whose trips last the asked numbers of whole years, narrowing the window one trip at a time. */
export function writeScript(wanted: readonly number[], e: number, t0 = 0.7): Script {
  const longest = Math.max(...wanted) + 2;
  let windows: Place[] = [[0.6, 2.6]];
  let best: Script = { v: 1.6, met: 0, room: 2 };
  for (let k = 0; k < wanted.length; k++) {
    // Length of trip k: too short, right, or too long; null where an earlier trip has gone wrong.
    const compare = (v: number): number | null => {
      const got = trips(v, e, t0, k + 1, longest);
      for (let j = 0; j < k; j++) if (got[j] !== wanted[j]) return null;
      return got[k] === undefined ? null : got[k] === -1 ? 1 : Math.sign(got[k] - wanted[k]);
    };
    const next: Place[] = [];
    for (const [a, b] of windows) {
      const n = k === 0 ? 80 : 50;
      let last: { v: number; c: number | null } = { v: a, c: compare(a) };
      let from: number | null = last.c === 0 ? a : null;
      const edge = (good: number, bad: number) => {
        for (let i = 0; i < 24; i++) {
          const m = (good + bad) / 2;
          if (compare(m) === 0) good = m;
          else bad = m;
        }
        return good;
      };
      for (let i = 1; i <= n; i++) {
        const v = a + ((b - a) * i) / n;
        const c = compare(v);
        if (c === 0 && from === null) from = edge(v, last.v);
        else if (c !== 0 && from !== null) {
          next.push([from, edge(last.v, v)]);
          from = null;
        } else if (c !== null && last.c !== null && c * last.c < 0) {
          // The right length lies somewhere between these two samples.
          let [lo, hi] = [last.v, v];
          for (let j = 0; j < 40; j++) {
            const m = (lo + hi) / 2;
            const at = compare(m);
            if (at === 0) {
              next.push([edge(m, last.v), edge(m, v)]);
              break;
            }
            if (at === null) break;
            if (at === last.c) lo = m;
            else hi = m;
          }
        }
        last = { v, c };
      }
      if (from !== null) next.push([from, b]);
      if (next.length >= 5) break;
    }
    if (!next.length) break;
    next.sort((p, q) => q[1] - q[0] - (p[1] - p[0]));
    windows = next.slice(0, 5);
    const [a, b] = windows[0];
    if (b - a < 1e-14) break;
    best = { v: (a + b) / 2, met: k + 1, room: b - a };
  }
  return best;
}
