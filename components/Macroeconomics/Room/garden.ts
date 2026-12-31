import type { Pond } from '@/lib/macroeconomics/ponds';

/** The plan of the garden, in units of about 45% of the screen's height. Shapes are capsules whose ends can differ in size. */
export interface Capsule { a: [number, number]; b: [number, number]; ra: number; rb: number }

export interface Plan {
  tall: boolean;
  /** The part of the garden that has to be in the picture: half its width, and its bottom and top */
  half: number;
  low: number;
  high: number;
  ponds: [Capsule[], Capsule[], Capsule[]];
  /** The middle lines of the channels: great to small, great to third, small to third */
  channels: { path: [number, number][]; r: number }[];
  /** Where the boards with the names of the ponds stand, and which way they point */
  names: [number, number][];
  points: ('up' | 'left')[];
  bridge: { at: [number, number]; long: number; wide: number; turn: number };
  lantern: [number, number];
  /** The place in the channel, the way across it, and half its width */
  gate: { at: [number, number]; across: [number, number]; half: number };
  fish: number;
}

const WIDE: Plan = {
  tall: false, half: 1.6, low: -0.70, high: 0.50,
  ponds: [
    [{ a: [-1.12, 0.02], b: [-0.84, -0.14], ra: 0.40, rb: 0.385 }, { a: [-1.26, -0.20], b: [-1.0, -0.28], ra: 0.26, rb: 0.27 }],
    [{ a: [-0.08, 0.10], b: [0.10, 0.05], ra: 0.180, rb: 0.190 }],
    [{ a: [0.90, -0.13], b: [1.16, 0.0], ra: 0.335, rb: 0.33 }, { a: [1.0, 0.05], b: [1.24, -0.16], ra: 0.27, rb: 0.24 }],
  ],
  channels: [
    { path: [[-0.62, 0.0], [-0.46, 0.05], [-0.36, 0.075], [-0.25, 0.085], [-0.12, 0.08]], r: 0.046 },
    { path: [[-0.72, -0.36], [-0.52, -0.462], [-0.25, -0.522], [0.05, -0.535], [0.32, -0.51], [0.56, -0.42], [0.78, -0.27]], r: 0.050 },
    { path: [[0.14, 0.04], [0.29, 0.0], [0.42, -0.03], [0.55, -0.06], [0.72, -0.08]], r: 0.042 },
  ],
  names: [[-1.37, -0.585], [0.02, -0.285], [1.25, -0.585]],
  points: ['up', 'up', 'up'],
  bridge: { at: [0.05, -0.533], long: 0.155, wide: 0.042, turn: 1.50 },
  lantern: [0.425, -0.225],
  gate: { at: [-0.345, 0.077], across: [-0.12, 0.993], half: 0.05 },
  fish: 0.070,
};

const TALL: Plan = {
  tall: true, half: 1, low: -1.24, high: 1.10,
  ponds: [
    [{ a: [-0.47, 0.70], b: [0.45, 0.72], ra: 0.46, rb: 0.44 }, { a: [-0.2, 0.62], b: [0.3, 0.64], ra: 0.44, rb: 0.42 }],
    [{ a: [-0.56, -0.20], b: [-0.28, -0.215], ra: 0.20, rb: 0.205 }],
    [{ a: [-0.55, -0.87], b: [0.36, -0.86], ra: 0.295, rb: 0.31 }],
  ],
  channels: [
    { path: [[-0.46, 0.42], [-0.44, 0.24], [-0.43, 0.10], [-0.43, -0.02], [-0.42, -0.15]], r: 0.056 },
    { path: [[0.50, 0.46], [0.62, 0.24], [0.68, 0.0], [0.67, -0.25], [0.58, -0.50], [0.40, -0.74]], r: 0.066 },
    { path: [[-0.40, -0.28], [-0.38, -0.42], [-0.37, -0.52], [-0.36, -0.62], [-0.34, -0.78]], r: 0.054 },
  ],
  names: [[0.13, 0.115], [0.235, -0.215], [0.715, -1.105]],
  points: ['up', 'left', 'left'],
  bridge: { at: [0.68, -0.05], long: 0.17, wide: 0.05, turn: 0.06 },
  lantern: [0.36, -0.455],
  gate: { at: [-0.43, 0.09], across: [1, 0.02], half: 0.062 },
  fish: 0.094,
};

export const planFor = (tall: boolean) => (tall ? TALL : WIDE);

/** How rounded the places are where shapes meet */
export const BLEND = 0.055;

const capsule = (x: number, y: number, { a, b, ra, rb }: Capsule) => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) - ra - (rb - ra) * t;
};
const blend = (a: number, b: number) => {
  const h = Math.max(0, BLEND - Math.abs(a - b)) / BLEND;
  return Math.min(a, b) - (h * h * BLEND) / 4;
};

const links = (plan: Plan, k: number): Capsule[] => {
  const { path, r } = plan.channels[k];
  return path.slice(1).map((b, i) => ({ a: path[i], b, ra: r, rb: r }));
};
/** Every shape that holds water */
export const waters = (plan: Plan): Capsule[] => [...plan.ponds.flat(), ...plan.channels.flatMap((_, k) => links(plan, k))];

/** The distance from a place to the shore of a set of shapes, negative in the water */
export const depthIn = (shapes: Capsule[], x: number, y: number) => shapes.reduce((d, s) => blend(d, capsule(x, y, s)), 1e3);

/** The way from one pond to another: the points of the channel, in order */
export function route(plan: Plan, from: Pond, to: Pond): [number, number][] {
  const k = from + to === 1 ? 0 : from + to === 2 ? 1 : 2;
  const { path } = plan.channels[k];
  return from < to ? path : [...path].reverse();
}
