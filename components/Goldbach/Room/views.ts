import { smooth } from '@/components/shared/room/stage';

/**
 * A place to look from. The comet looks much the same at every size, a narrow head opening into a tail, so lengths are
 * in units of `s`, and a journey from one size to another is even when the logarithm of s changes evenly.
 */
export interface View {
  s: number;
  /** The point looked at: along the comet, and how far it is on the viewer’s side of it */
  x: number; z: number;
  far: number;
  /** 0 looks across the tail, −90° along it towards larger numbers, 90° back towards the head */
  yaw: number;
  /** Height of the eye above the lake */
  eye: number;
  /** Where the horizon is, from −1 at the foot of the picture to 1 at the top */
  horizon: number;
  /** How far the grains stray to either side of the curve of the tail, which means nothing. Thin shows the bands best, 1 is best to fly through. */
  body: number;
  /** 1 keeps the eye on the curve of the tail */
  ride: number;
}
type Names = 'wide' | 'near' | 'head' | 'fly' | 'gone' | 'back' | 'across' | 'edge' | 'middle';

const BROAD: Record<Names, View> = {
  near: { s: 104, x: 0.50, z: 0, far: 1.40, yaw: 0.40, eye: 0.040, horizon: -0.54, body: 0.36, ride: 0 },
  wide: { s: 100, x: 0.50, z: 0, far: 1.27, yaw: 0.47, eye: 0.045, horizon: -0.54, body: 0.36, ride: 0 },
  head: { s: 0.35, x: 0.93, z: 0, far: 1.12, yaw: 0.10, eye: 0.15, horizon: -0.16, body: 1, ride: 0 },
  fly: { s: 1.7, x: 1.0, z: 0.0, far: 0.62, yaw: -1.46, eye: 0.11, horizon: -0.40, body: 0.75, ride: 1 },
  gone: { s: 118, x: 0.95, z: 0.012, far: 0.50, yaw: -1.55, eye: 0.115, horizon: -0.40, body: 0.75, ride: 1 },
  back: { s: 100, x: 0.56, z: 0, far: 0.74, yaw: 0.50, eye: 0.10, horizon: -0.54, body: 0.5, ride: 0 },
  across: { s: 100, x: 0.62, z: 0, far: 0.98, yaw: 0.36, eye: 0.08, horizon: -0.56, body: 0.4, ride: 0 },
  edge: { s: 3.4, x: 0.62, z: 0, far: 0.86, yaw: 0.34, eye: 0.055, horizon: -0.28, body: 0.5, ride: 0 },
  middle: { s: 9, x: 0.95, z: 0, far: 0.76, yaw: 0.25, eye: 0.065, horizon: -0.34, body: 0.4, ride: 0 },
};
/** On a phone the tail comes towards the viewer, and so runs up the picture */
const TALL: Record<Names, View> = {
  near: { s: 63, x: 0.47, z: 0, far: 1.56, yaw: 0.64, eye: 0.05, horizon: -0.34, body: 0.34, ride: 0 },
  wide: { s: 63, x: 0.47, z: 0, far: 1.42, yaw: 0.76, eye: 0.06, horizon: -0.34, body: 0.34, ride: 0 },
  head: { s: 0.35, x: 0.80, z: 0, far: 2.05, yaw: 0.06, eye: 0.21, horizon: -0.10, body: 1, ride: 0 },
  fly: { ...BROAD.fly, yaw: -1.55, horizon: -0.3 },
  gone: { ...BROAD.gone, s: 74, horizon: -0.3 },
  back: { s: 63, x: 0.56, z: 0, far: 0.90, yaw: 0.66, eye: 0.10, horizon: -0.36, body: 0.35, ride: 0 },
  across: { s: 63, x: 0.60, z: 0, far: 1.05, yaw: 0.50, eye: 0.08, horizon: -0.36, body: 0.2, ride: 0 },
  edge: { s: 3.4, x: 0.55, z: 0, far: 1.0, yaw: 0.62, eye: 0.055, horizon: -0.2, body: 0.5, ride: 0 },
  middle: { s: 9, x: 0.92, z: 0, far: 1.15, yaw: 0.45, eye: 0.075, horizon: -0.26, body: 0.4, ride: 0 },
};
export const viewsFor = (tall: boolean) => (tall ? TALL : BROAD);

function between(a: View, b: View, t: number): View {
  const m = (p: number, q: number) => p + (q - p) * t;
  return { s: Math.exp(m(Math.log(a.s), Math.log(b.s))), x: m(a.x, b.x), z: m(a.z, b.z), far: m(a.far, b.far), yaw: m(a.yaw, b.yaw), eye: m(a.eye, b.eye), horizon: m(a.horizon, b.horizon), body: m(a.body, b.body), ride: m(a.ride, b.ride) };
}

/** Views and when they are reached. It eases in and out of each. */
export function along(keys: [number, View][], time: number): View {
  const i = keys.findIndex(([t]) => t > time);
  if (i === 0) return keys[0][1];
  if (i < 0) return keys[keys.length - 1][1];
  const [[t0, a], [t1, b]] = [keys[i - 1], keys[i]];
  return between(a, b, smooth((time - t0) / (t1 - t0)));
}

/** The whole comet at 1, single grains at its head at 0, and the tail from close by in between */
export function rail(views: Record<Names, View>, u: number): View {
  if (u > 0.82) return between({ ...views.middle, s: views.wide.s * 0.72 }, views.wide, smooth((u - 0.82) / 0.18));
  if (u < 0.2) return between(views.head, { ...views.middle, s: 1.2 }, smooth(u / 0.2));
  return between({ ...views.middle, s: 1.2 }, { ...views.middle, s: views.wide.s * 0.72 }, (u - 0.2) / 0.62);
}
/**
 * The closest place on the rail from which a grain this far along and this high stands inside the picture, below the words.
 * The closest one also keeps the most of the lake behind it, where its two primes are. `half` is half the picture's width at a distance of 1.
 */
export function railFor(views: Record<Names, View>, x: number, y: number, slope: number, half: number): number {
  for (let u = 0; u < 0.82; u += 0.004) {
    const v = rail(views, u);
    if (x / v.s < v.x + 0.6 * v.far * half && y / v.s < v.eye + (0.25 - v.horizon) * v.far * slope) return u;
  }
  return 1;
}
