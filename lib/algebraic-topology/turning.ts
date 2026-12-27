import { add, cross, dot, norm, scale, sub, unit, type Vec } from '@/lib/polytopes/vec';

/**
 * Loops on the projective plane, as paths on the ball that end where they began or at the opposite point.
 * A path is a list of points p₀, …, p_{m−1}; the next one after the last is `end`·p₀.
 */
export interface BallPath {
  points: number[][];
  end: 1 | -1;
}
/** Goes round the projective plane k times, a little off the straight line. */
export function rounds(k: number, m = 48 * k, wobble = 0.22): BallPath {
  const points = Array.from({ length: m }, (_, i) => {
    const t = (Math.PI * k * i) / m;
    const lift = wobble * (k % 2 ? Math.sin(3 * t) : 1 + 0.6 * Math.sin(t) + 0.4 * Math.sin(2 * t));
    return unit([Math.cos(t), lift, Math.sin(t)]);
  });
  return { points, end: k % 2 ? -1 : 1 };
}
const at = (p: BallPath, i: number): number[] => {
  const m = p.points.length;
  const turns = Math.floor(i / m);
  const q = p.points[i - turns * m];
  return p.end < 0 && turns % 2 ? scale(q, -1) : q;
};
export const pathLength = (p: BallPath): number => p.points.reduce((s, q, i) => s + Math.acos(Math.max(-1, Math.min(1, dot(q, at(p, i + 1))))), 0);
/** Pulls the loop tight a little, keeping a held point where it is. */
export function tighten(p: BallPath, rounds = 1, held = -1): BallPath {
  let points = p.points;
  for (let r = 0; r < rounds; r++) {
    const now = { points, end: p.end };
    points = points.map((q, i) => {
      if (i === held) return q;
      const mid = scale(add(at(now, i - 1 + now.points.length * 2), at(now, i + 1)), 0.5);
      const s = add(scale(q, 0.35), scale(mid, 0.65));
      return norm(s) > 1e-9 ? unit(s) : q;
    });
  }
  return { points, end: p.end };
}
/** Puts the points at equal distances again. */
export function evenly(p: BallPath): BallPath {
  const m = p.points.length;
  const ends = [0];
  for (let i = 0; i < m; i++) ends.push(ends[i] + norm(sub(at(p, i), at(p, i + 1))));
  const total = ends[m];
  if (total < 1e-6) return p;
  let j = 0;
  const points = Array.from({ length: m }, (_, i) => {
    const goal = (total * i) / m;
    while (ends[j + 1] < goal) j++;
    const t = (goal - ends[j]) / (ends[j + 1] - ends[j] || 1);
    return unit(add(scale(at(p, j), 1 - t), scale(at(p, j + 1), t)));
  });
  return { points, end: p.end };
}
/** Drags one point of the loop and its neighbours. */
export function tug(p: BallPath, i: number, to: Vec, reach = 5): BallPath {
  const m = p.points.length;
  const from = p.points[i];
  const shift = sub(to, from);
  return {
    end: p.end,
    points: p.points.map((q, j) => {
      const straight = j - i;
      const [d, sign] = [straight, straight - m, straight + m].map((x): [number, number] => [Math.abs(x), x === straight ? 1 : p.end]).sort((a, b) => a[0] - b[0])[0];
      const k = Math.exp(-((d / reach) ** 2));
      return k < 1e-3 ? q : unit(add(q, scale(shift, k * sign)));
    }),
  };
}

/** Turns of space as points of the unit sphere in four dimensions, (w, x, y, z). */
export type Quaternion = readonly [number, number, number, number];
export function turnBy(q: Quaternion, v: Vec): number[] {
  const u = [q[1], q[2], q[3]];
  const t = scale(cross(u, v), 2);
  return add(add(v.slice(), scale(t, q[0])), cross(u, t));
}
/**
 * The turn at a part t of the way along a belt, from no turn at the wall (t = 0).
 * One full twist: the belt ends at the opposite point of the four-dimensional sphere, so however it is laid (`slack`
 * swings it round) it stays a half circle. Two full twists: a whole circle, which `slack` shrinks to nothing.
 */
export function beltTurn(twists: 1 | 2, slack: number, t: number): Quaternion {
  if (twists === 1) {
    const a = Math.PI * t;
    const s = 2 * Math.PI * slack;
    return [Math.cos(a), Math.sin(a) * Math.sin(s), Math.sin(a) * Math.cos(s), 0];
  }
  const r = 1 - slack;
  const m = Math.sqrt(Math.max(0, 1 - r * r));
  const [c, s] = [Math.cos(2 * Math.PI * t) - 1, Math.sin(2 * Math.PI * t)];
  return [1 + r * c * r, r * c * m, r * s, 0];
}

/** Turning an arrow while it is carried round a closed path of points on the ball, without spinning it. */
export function holonomy(path: readonly Vec[]): number {
  if (path.length < 3) return 0;
  const n0 = unit(path[0]);
  const e = unit(cross(Math.abs(n0[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], n0));
  let v = e;
  for (let i = 0; i < path.length; i++) v = carry(path[i], path[(i + 1) % path.length], v);
  return Math.atan2(dot(v, cross(n0, e)), dot(v, e));
}
/** Carries a flat arrow from one point of the ball to a nearby one along the straightest way. */
export function carry(from: Vec, to: Vec, v: Vec): number[] {
  const axis = cross(from, to);
  const c = dot(from, to);
  if (c < -0.9999) return v.slice();
  return add(add(scale(v, c), cross(axis, v)), scale(axis, dot(axis, v) / (1 + c)));
}
