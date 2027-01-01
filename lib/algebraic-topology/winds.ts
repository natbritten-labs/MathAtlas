import { add, cross, dot, norm, scale, sub, unit, type Vec } from '@/lib/polytopes/vec';
import { mulberry32 } from '@/lib/statistics/random';
import { sphereField } from '@/lib/topology/vector-fields';
import { carry } from './turning';

/**
 * Winds along the ground of three worlds: a ball, a ring and a ring with two holes. A wind is a formula, so it can be
 * asked for anywhere, and it always runs flat along the ground. It is a steady stream round the world, plus whirls that
 * come and go, and then the strokes of a hand, which turn the wind under them.
 */
export type World = 'ball' | 'ring' | 'two';
/** What the still spots of each world have to add up to */
export const SHAPE_NUMBER: Record<World, number> = { ball: 2, ring: 0, two: -2 };
/** The ring: from its middle to the middle of the tube, and the radius of the tube */
export const RING = { wide: 1, tube: 0.42 };
/** Two rings grown together: how far each lies from the middle, its two radii, and how softly they join */
export const TWO = { apart: 0.76, wide: 0.58, tube: 0.27, soft: 0.16 };

interface Whirl { at: Vec; width: number; /** how hard it turns, anticlockwise from above */ turn: number; /** how hard it streams out */ spread: number }
export interface Stroke { at: Vec; width: number; /** the wind it leaves behind */ along: Vec; /** from 0 to 1 */ hold: number }
export interface Winds {
  world: World;
  /** The stream round the world, and how much it differs from band to band */
  spin: number;
  bands: number;
  /** On the ball only: how far the two places that the stream circles are pulled together, from 0 (opposite) towards 1 */
  lean: number;
  /** On the ball only: a wind with a single still spot, at the top */
  single: number;
  whirls: Whirl[];
  strokes: Stroke[];
}

/** How far a place is above the ground. Close to the ground this is a true distance. */
export function above(world: World, x: number, y: number, z: number): number {
  if (world === 'ball') return Math.hypot(x, y, z) - 1;
  if (world === 'ring') return Math.hypot(Math.hypot(x, y) - RING.wide, z) - RING.tube;
  const one = (s: number) => Math.hypot(Math.hypot(x - s * TWO.apart, y) - TWO.wide, z) - TWO.tube;
  const [a, b] = [one(1), one(-1)];
  const h = Math.max(0, Math.min(1, 0.5 + (0.5 * (b - a)) / TWO.soft));
  return b + (a - b) * h - TWO.soft * h * (1 - h);
}
/** Straight up from the ground */
export function upAt(world: World, p: Vec): number[] {
  if (world === 'ball') return unit(p);
  if (world === 'ring') {
    const k = 1 - RING.wide / Math.hypot(p[0], p[1]);
    return unit([p[0] * k, p[1] * k, p[2]]);
  }
  const e = 1e-5;
  return unit([0, 1, 2].map((i) => {
    const [a, b] = [p.slice(), p.slice()];
    a[i] += e;
    b[i] -= e;
    return above(world, a[0], a[1], a[2]) - above(world, b[0], b[1], b[2]);
  }));
}
/** The place on the ground under (or over) a nearby place */
export function ground(world: World, p: Vec): number[] {
  if (world === 'ball') return unit(p);
  let q = p.slice();
  for (let i = 0; i < 6; i++) {
    const high = above(world, q[0], q[1], q[2]);
    if (Math.abs(high) < 1e-9) break;
    q = sub(q, scale(upAt(world, q), high));
  }
  return q;
}

/** The wind at a place on the ground, whose upward direction is `n`. Writes it to `out`. */
export function blow(w: Winds, x: number, y: number, z: number, n: Vec, out: Float64Array | number[]): void {
  let [u, v, s] = [0, 0, 0];
  if (w.world === 'ball') {
    // A turn of the ball plus a push along y, without the part that points up. It circles two places and keeps to
    // circles, on each of which `lane` is constant. The bands change only the speed, and never to nothing.
    const lane = (z * Math.sqrt(1 - w.lean * w.lean)) / (1 + w.lean * x);
    const k = w.spin * (1 + w.bands * Math.sin(6 * lane + 0.6));
    u = -y * k;
    v = (x + w.lean) * k;
    if (w.single) {
      const one = sphereField([x, y, z], { rotate: 0, flow: 0, dipole: w.single, tilt: 0 });
      u += one[0];
      v += one[1];
      s += one[2];
    }
  } else if (w.world === 'ring') {
    const k = w.spin * (1 + (w.bands * z) / RING.tube);
    u = -y * k;
    v = x * k;
  } else {
    // The same way round both holes. Between them the two streams meet head on.
    for (const side of [1, -1]) {
      const d = x - side * TWO.apart;
      const k = (w.spin * TWO.wide) / (d * d + y * y + 0.02);
      u -= y * k;
      v += d * k;
    }
  }
  for (const { at, width, turn, spread } of w.whirls) {
    const [a, b, c] = [x - at[0], y - at[1], z - at[2]];
    const far = (a * a + b * b + c * c) / (width * width);
    if (far > 14) continue;
    // Along and across the slope of a hill of the shape exp(−r²)
    const g = (-2 / (width * width)) * Math.exp(-far);
    const [ga, gb, gc] = [a * g, b * g, c * g];
    u += spread * ga + turn * (n[1] * gc - n[2] * gb);
    v += spread * gb + turn * (n[2] * ga - n[0] * gc);
    s += spread * gc + turn * (n[0] * gb - n[1] * ga);
  }
  for (const { at, width, along, hold } of w.strokes) {
    const far = ((x - at[0]) ** 2 + (y - at[1]) ** 2 + (z - at[2]) ** 2) / (width * width);
    if (far > 14) continue;
    const k = hold * Math.exp(-far);
    u += (along[0] - u) * k;
    v += (along[1] - v) * k;
    s += (along[2] - s) * k;
  }
  // No up and no down
  const up = u * n[0] + v * n[1] + s * n[2];
  out[0] = u - up * n[0];
  out[1] = v - up * n[1];
  out[2] = s - up * n[2];
}
export function windAt(w: Winds, p: Vec): number[] {
  const out = [0, 0, 0];
  blow(w, p[0], p[1], p[2], upAt(w.world, p), out);
  return out;
}

/** Walks once round a place, in a circle, and watches how far the wind has turned, in full turns. */
export function walkRound(w: Winds, centre: Vec, radius: number, steps = 96): { at: number[]; wind: number[]; turned: number }[] {
  const n = upAt(w.world, centre);
  const e = unit(cross(Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], n));
  const g = cross(n, e);
  const walk: { at: number[]; wind: number[]; turned: number }[] = [];
  let [before, turned] = [0, 0];
  for (let i = 0; i <= steps; i++) {
    const a = (2 * Math.PI * i) / steps;
    const at = ground(w.world, add(centre, add(scale(e, radius * Math.cos(a)), scale(g, radius * Math.sin(a)))));
    const wind = windAt(w, at);
    // A direction to measure from, brought along from the centre without spinning it
    const from = carry(n, upAt(w.world, at), e);
    const angle = Math.atan2(dot(wind, cross(upAt(w.world, at), from)), dot(wind, from)) / (2 * Math.PI);
    if (i) turned += angle - before - Math.round(angle - before);
    before = angle;
    walk.push({ at, wind, turned });
  }
  return walk;
}

/** The stream on the ball circles two places that can both be seen at once */
const LEAN = 0.72;
/** The wildest weather that `weather` makes */
export const WILDEST = 4;
const CROWD: Record<World, { count: number; width: number }> = { ball: { count: 30, width: 0.31 }, ring: { count: 24, width: 0.29 }, two: { count: 18, width: 0.25 } };
interface Seat { at: number[]; width: number; way: number; spread: number; period: number; phase: number; drift: number }
const seats = new Map<World, Seat[]>();
/** Places for the whirls, well apart from each other, the same on every visit */
function seatsOf(world: World): Seat[] {
  const known = seats.get(world);
  if (known) return known;
  const rng = mulberry32({ ball: 41, ring: 87, two: 23 }[world]);
  const { count, width } = CROWD[world];
  const all: Seat[] = [];
  while (all.length < count) {
    let best = { at: [1, 0, 0], room: -1 };
    for (let i = 0; i < 24; i++) {
      const at = ground(world, [(rng() - 0.5) * (world === 'two' ? 3.3 : 2.9), (rng() - 0.5) * (world === 'two' ? 1.9 : 2.9), (rng() - 0.5) * (world === 'ball' ? 2.9 : 0.9)]);
      if (Math.abs(above(world, at[0], at[1], at[2])) > 1e-3) continue;
      const room = Math.min(9, ...all.map((s) => norm(sub(s.at, at))));
      if (room > best.room) best = { at, room };
    }
    // Most whirls turn one way in the north and the other way in the south
    const way = (best.at[2] < 0 ? -1 : 1) * (rng() < 0.28 ? -1 : 1);
    all.push({ at: best.at, width: width * (0.75 + 0.6 * rng()), way, spread: (rng() - 0.6) * 0.5, period: 26 + 26 * rng(), phase: rng() * 2 * Math.PI, drift: (rng() - 0.5) * 0.02 });
  }
  seats.set(world, all);
  return all;
}
const ease = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
/** The weather of a world `t` seconds on: 0 is a steady stream, 4 is full of whirls, and in between it changes smoothly. */
export function weather(world: World, wild: number, t: number): Winds {
  const some = Math.max(0, Math.min(1, wild / WILDEST));
  const all = seatsOf(world);
  const whirls = all.flatMap((s, i): Whirl[] => {
    const here = ease(some * (all.length + 3) - i) * (0.25 + 0.75 * ease(0.5 + 0.85 * Math.sin((2 * Math.PI * t) / s.period + s.phase)));
    if (!here) return [];
    const a = s.drift * t;
    const at = world === 'two'
      ? ground(world, add(s.at, [0.07 * Math.sin(4 * a + s.phase), 0.07 * Math.cos(3 * a + s.phase), 0.05 * Math.sin(5 * a)]))
      : [s.at[0] * Math.cos(a) - s.at[1] * Math.sin(a), s.at[0] * Math.sin(a) + s.at[1] * Math.cos(a), s.at[2]];
    const hard = here * s.width * (0.055 + 0.035 * some);
    return [{ at, width: s.width, turn: -s.way * hard, spread: s.spread * hard }];
  });
  return { world, spin: 0.055 - 0.027 * some, bands: 0.55, lean: world === 'ball' ? LEAN : 0, single: 0, whirls, strokes: [] };
}
