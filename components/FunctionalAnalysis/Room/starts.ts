import { seededRng } from '@/lib/crypto/random';
import { joined, sampled, type Grid, type Heights } from '@/lib/functional-analysis/veil';

export type Start = 'crumple' | 'wave' | 'dome';
type Shape = (x: number, y: number) => number;

/** Large soft hills, as of a cloth that has been thrown up by the air */
const crumpled = (seed: number): Shape => {
  const random = seededRng(seed);
  const hills = Array.from({ length: 7 }, (_, n) => {
    const way = (n / 7 + 0.1 * random()) * Math.PI, often = 1.9 + 2.3 * random();
    return { x: Math.cos(way) * often, y: Math.sin(way) * often, from: random() * 6.28, high: 0.34 / Math.sqrt(often), bend: 0.5 + 0.5 * random() };
  });
  return (x, y) => 0.62 + hills.reduce((s, f) => s + f.high * Math.sin(f.x * x + f.y * y + f.from + f.bend * Math.sin(1.1 * x - 0.9 * y + f.from)), 0);
};
const waving = (way: number, often: number, from: number, high: number): Shape => (x, y) =>
  high * (0.62 + 0.38 * Math.sin(often * (Math.cos(way) * x + Math.sin(way) * y) + from));
const domed = (cx: number, cy: number, high: number, wide: number): Shape => (x, y) => high * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (wide * wide));

/**
 * A sheet to start from: the shape, brought down to the rim at the edge, and joined to the sheet at
 * rest wherever that is higher. So it is never below the things, and is an allowed sheet.
 */
export function startFrom(g: Grid, rest: Heights, free: Shape, shape: Shape): Heights {
  const [wide, deep] = [-g.x0, -g.y0];
  const inner = (x: number, y: number) => Math.max(0, 1 - (x / wide) ** 2 - (y / deep) ** 2);
  const out = sampled(g, (x, y) => free(x, y) + Math.pow(inner(x, y), 0.85) * Math.max(0, shape(x, y)));
  const near = sampled(g, inner);
  for (let k = 0; k < out.length; k++) out[k] = near[k] ? joined(out[k], rest[k], 0.16 * Math.min(1, near[k] / 0.25)) : rest[k];
  return out;
}
export const SHAPES: Record<Start, () => Shape> = {
  crumple: () => crumpled(1 + Math.floor(Math.random() * 1e6)),
  wave: () => waving(0.25, 3.1, 1.2, 1.5),
  dome: () => domed(0, 0, 1.6, 1.7),
};
/** The crumple of the opening, always the same */
export const CRUSHED = crumpled(7);
/** Two sheets that differ as much as they can, for the one halfway between */
export const PAIR: [Shape, Shape] = [domed(-1.15, 0, 1.65, 1.05), domed(1.15, 0.05, 1.65, 1.05)];
/** Many at once: no two alike, and each higher than the one before, so that they come down one after another. The silk itself is the last. */
export const MANY: Shape[] = [
  domed(-1.25, 0.1, 1.00, 0.95), domed(1.45, 0.1, 1.10, 0.9), waving(0.15, 2.9, 2.6, 1.05), domed(-0.75, -0.1, 1.45, 1.1), waving(0.4, 2.3, 0.1, 1.35), domed(0.85, 0, 1.60, 1.2), domed(-0.05, 0, 1.62, 2.1),
];
/** Where the silk itself starts when it goes with the many */
export const AMONG: Shape = waving(-0.3, 2.3, 4.2, 0.95);
