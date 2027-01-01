import { smooth } from '@/components/shared/room/stage';
import { TIMES } from './words';

/**
 * What the eye looks at, how much of it has to fit in (half its width and height), from which side and how steeply.
 * Then the blur, its largest size, how deep the sharp part is, and how far below the middle of the picture all this lies.
 */
export interface View { x: number; y: number; z: number; wide: number; high: number; azim: number; elev: number; blur: number; most: number; deep: number; low: number }

export function views(small: boolean, near: { x: number; z: number }) {
  const eye = (x: number, y: number, z: number, wide: number, high: number, azim: number, elev: number, blur: number, most: number, deep = 0, low = small ? 0 : 0.055): View => ({ x, y, z, wide, high, azim, elev, blur, most, deep, low });
  return {
    grain: eye(near.x, 0.003, near.z, 0.016, 0.010, -0.9, 0.34, 0.16, 0.022),
    drift: eye(near.x, 0.002, near.z, 0.040, 0.026, -0.62, 0.46, 0.14, 0.018),
    line: eye(near.x * 0.9, 0, near.z * 0.9, 0.17, 0.11, -0.3, 0.60, 0.08, 0.010, 0, small ? 0.08 : 0.24),
    whole: eye(0, 0, 0, small ? 0.70 : 0.98, 0.71, 0.02, 0.86, 0.03, 0.006, 0.7, small ? 0 : 0.085),
    glass: eye(0, 0.04, 0, small ? 0.74 : 1.06, 0.68, 0.08, 0.72, 0.03, 0.006, 0.8),
    above: eye(0, 0, 0, small ? 0.70 : 1.0, 0.77, -0.08, 0.96, 0.03, 0.006, 0.7, small ? -0.035 : 0.095),
    // Low and near, along the rows
    left: small ? eye(-0.7, 0, -2.4, 1.15, 1.5, 0.42, 0.44, 0.03, 0.006, 0.6, 0.12) : eye(-2.35, 0, 0.0, 1.45, 0.90, 0.46, 0.36, 0.03, 0.006, 0.7, 0.20),
    across: small ? eye(0.5, 0, -5.6, 1.9, 2.4, -0.30, 0.46, 0.02, 0.005, 1.5, 0.12) : eye(0.2, 0, -3.3, 2.5, 1.55, -0.34, 0.37, 0.02, 0.005, 1.6, 0.20),
    all: small ? eye(0, 0, -4.9, 3.4, 5.85, 0, 0.98, 0.01, 0.002, 4, 0.062) : eye(0, 0, -2.2, 5.0, 3.16, 0, 0.50, 0.01, 0.002, 5, 0.04),
    rest: eye(0, 0, 0, small ? 0.69 : 0.98, 0.64, 0.05, small ? 0.72 : 0.64, 0.04, 0.008, 0.72, small ? 0 : 0.045),
  };
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export function between(a: View, b: View, t: number): View {
  const out = {} as View;
  for (const k of Object.keys(a) as (keyof View)[]) out[k] = mix(a[k], b[k], t);
  // Distances change by a steady factor, so that a long way back feels even
  for (const k of ['wide', 'high'] as const) out[k] = Math.exp(mix(Math.log(a[k]), Math.log(b[k]), t));
  // What we look at comes to the middle at the pace of the larger view
  const pull = (out.wide - a.wide) / (b.wide - a.wide || 1);
  if (Math.abs(Math.log(b.wide / a.wide)) > 0.5) for (const k of ['x', 'y', 'z'] as const) out[k] = mix(a[k], b[k], pull);
  return out;
}

/** Where the eye is during the opening */
export function film(t: number, v: ReturnType<typeof views>): View {
  const T = TIMES;
  // A number after the view means that the eye goes through it without a stop
  const path: [number, View, 1?][] = [
    [0, v.grain], [3.2, v.drift], [5.8, v.line], [8.6, v.whole], [T.same - 1.4, v.whole], [T.same + 0.5, v.glass], [T.pair - 1.1, v.glass], [T.pair + 1.2, v.above],
    [T.all - 0.9, v.above], [T.all + 1.3, v.left, 1], [T.all + 3.5, v.across, 1], [T.all + 6.0, v.all], [T.name + 3.5, v.all], [T.rest - 0.1, v.rest],
  ];
  const i = path.findIndex(([at], k) => k > 0 && at > t);
  if (i < 0) return path[path.length - 1][1];
  const [from, a, goA] = path[i - 1], [to, b, goB] = path[i];
  const s = (t - from) / (to - from);
  if (!goA && !goB) return between(a, b, smooth(s));
  // A curve whose pace does not jump at the views on the way
  const out = {} as View, long = to - from;
  for (const k of Object.keys(a) as (keyof View)[]) {
    const on = (x: number) => (k === 'wide' || k === 'high' ? Math.log(x) : x);
    const pace = (j: number) => (path[j][2] ? (on(path[j + 1][1][k]) - on(path[j - 1][1][k])) / (path[j + 1][0] - path[j - 1][0]) : 0) * long;
    const [p, q, m, n] = [on(a[k]), on(b[k]), pace(i - 1), pace(i)];
    const at = p + s * s * (3 - 2 * s) * (q - p) + s * (1 - s) ** 2 * m - s * s * (1 - s) * n;
    out[k] = k === 'wide' || k === 'high' ? Math.exp(at) : at;
  }
  return out;
}
