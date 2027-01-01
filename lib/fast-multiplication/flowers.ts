/**
 * Where the stars of a burst fly. This is the one part of the fireworks that is chosen for its looks and not given by the mathematics.
 *
 * Strassen's first product, (A₁₁ + A₂₂)(B₁₁ + B₂₂), is the odd one out, so it goes in the middle with the other six round it. Every
 * burst is turned against the one before by the angle at which seven hexagons fit together into a larger one, atan(√3 / 5), and is
 * a little smaller than would make them touch, so that the gaps between the sevens stay open at every size. The ordinary eight form
 * a ring whose small bursts overlap. Alternate stars of a ring fly towards the viewer and away, which gives the flower its depth.
 */
import type { RuleId } from './bursts';

export interface Shape {
  /** One unit vector, or nearly, for each product: x right, y up, z towards the viewer */
  ways: [number, number, number][];
  /** How large a burst is against the one before, and how far it is turned */
  shrink: number;
  turn: number;
  /** The last sparks fly this much further than the bursts before them would suggest */
  flare: number;
}

const ring = (many: number, radius: number, from: number, deep: number): Shape['ways'] =>
  Array.from({ length: many }, (_, i) => {
    const a = from + (i / many) * 2 * Math.PI;
    return [radius * Math.cos(a), radius * Math.sin(a), deep * (i % 2 ? -1 : 1)];
  });

export const SHAPES: Record<RuleId, Shape> = {
  ordinary: { ways: ring(8, 1, Math.PI / 8, 0.2), shrink: 0.47, turn: Math.PI / 8, flare: 1.15 },
  strassen: { ways: [[0, 0, 0], ...ring(6, 1, Math.PI / 6, 0.42)], shrink: 0.35, turn: Math.atan(Math.sqrt(3) / 5), flare: 1.45 },
  laderman: { ways: [[0, 0, 0], ...ring(8, 0.52, 0, 0.3), ...ring(14, 1, Math.PI / 14, 0.3)], shrink: 0.27, turn: Math.PI / 14, flare: 1.7 },
};

/** How much time passes between two bursts, and how fast a star is slowed by the air, in seconds */
export const PACE = { step: 1.3, slow: 0.42, unrest: 0.34 };
/** Sinking, in heights of the picture: while the flower opens, and once the last sparks fall */
export const SINK = { early: 0.003, late: 0.0135, ease: 3.2 };
/** The open flower goes on growing: by how much in the end, and how slowly, in seconds */
export const GROW = { most: 0.17, slow: 4.5 };

/** A number from 0 to 1 that belongs to a star. The shaders work out the same one, so that a tap finds what is drawn. */
export function lot(star: number, salt: number): number {
  let x = (Math.imul(star, 1664525) + Math.imul(salt, 1013904223) + 12345) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0x3c6ef35f) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

export interface Shell {
  shape: Shape;
  depth: number;
  /** Radius of the whole flower */
  size: number;
  /** How the whole flower is turned in its own plane */
  spin: number;
  salt: number;
}

/** The distance from the middle that every burst adds: together they make the size of the flower */
export const reach = ({ shape, depth, size }: Pick<Shell, 'shape' | 'depth' | 'size'>, level: number): number => {
  let all = 0;
  for (let j = 0; j < depth; j++) all += shape.shrink ** j;
  // The bursts point in different directions, so their lengths together are more than the size of the flower
  return ((1.42 * size) / Math.max(all, 1.35)) * shape.shrink ** (level - 1) * (level === depth && depth > 2 ? shape.flare : 1);
};

/** Where a last spark is, seen from the middle of the flower before the view is turned, `now` seconds after the first burst */
export function sparkAt(shell: Shell, route: readonly number[], now: number): [number, number, number] {
  const { shape, spin, salt } = shell;
  let [x, y, z, start, star] = [0, 0, 0, 0, 0];
  route.forEach((product, j) => {
    star = star * shape.ways.length + product;
    const far = reach(shell, j + 1) * (1 + 0.1 * (lot(star, salt + 7) - 0.5)) * (1 - Math.exp(-Math.max(0, now - start) / PACE.slow));
    const angle = spin + (j + 1) * shape.turn;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    const way = shape.ways[product];
    x += far * (c * way[0] - s * way[1]);
    y += far * (s * way[0] + c * way[1]);
    z += far * way[2];
    start += PACE.step * (1 + PACE.unrest * (lot(star, salt) - 0.5));
  });
  const grown = 1 + GROW.most * (1 - Math.exp(-Math.max(0, now - shell.depth * PACE.step) / GROW.slow));
  return [x * grown, y * grown, z * grown];
}

/** How far a spark has sunk. Sparks of one flower do not all fall equally fast. */
export function sunk(depth: number, now: number, own: number): number {
  const fall = (t: number, speed: number) => speed * (t - SINK.ease * (1 - Math.exp(-t / SINK.ease)));
  return fall(Math.max(0, now), SINK.early) + fall(Math.max(0, now - depth * PACE.step), SINK.late) * (0.7 + 0.6 * own);
}
