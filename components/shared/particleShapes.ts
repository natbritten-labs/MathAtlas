import type { AtlasId } from '@/lib/atlases';

/**
 * The shapes the homepage particles trace, one set per atlas. A shape maps
 * particle i of n to a point in roughly [-1, 1]², y pointing down; the
 * particle field scales it to the hero. Math traces classic parametric
 * curves, and each sister atlas draws pictures from its own field.
 */
export type ParticleShape = (i: number, n: number) => readonly [number, number];

const TAU = Math.PI * 2;

type Curve =
  | { type: 'lissajous'; a: number; b: number; delta: number }
  | { type: 'spiral'; rate: number }
  | { type: 'rose'; k: number }
  | { type: 'hypotrochoid'; R: number; r: number; d: number };

function curve(c: Curve): ParticleShape {
  return (i, n) => {
    const t = (i / n) * TAU * 3;
    switch (c.type) {
      case 'lissajous':
        return [Math.sin(c.a * t + c.delta), Math.sin(c.b * t)];
      case 'spiral': {
        const r = c.rate * t;
        const max = c.rate * Math.PI * 6;
        return [(r * Math.cos(t)) / max, (r * Math.sin(t)) / max];
      }
      case 'rose': {
        const r = Math.cos(c.k * t);
        return [r * Math.cos(t), r * Math.sin(t)];
      }
      case 'hypotrochoid': {
        const diff = c.R - c.r;
        const ratio = diff / c.r;
        const max = diff + c.d;
        return [
          (diff * Math.cos(t) + c.d * Math.cos(ratio * t)) / max,
          (diff * Math.sin(t) - c.d * Math.sin(ratio * t)) / max,
        ];
      }
    }
  };
}

/** A small disc of particles, for a nucleus or a sun. */
function disc(i: number, count: number, radius: number): readonly [number, number] {
  const r = radius * Math.sqrt(i / count);
  const angle = i * 2.39996; // golden angle
  return [r * Math.cos(angle), r * Math.sin(angle)];
}

function rotate(x: number, y: number, angle: number): readonly [number, number] {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [x * c - y * s, x * s + y * c];
}

/** Position of node k (heap order) in a binary tree six levels deep. */
function treeNode(k: number): readonly [number, number] {
  const depth = Math.floor(Math.log2(k + 1));
  const index = k + 1 - 2 ** depth;
  return [((index + 0.5) / 2 ** depth) * 2.2 - 1.1, -0.85 + depth * 0.34];
}
const TREE_NODES = 63;

const physics: ParticleShape[] = [
  // An atom: a nucleus and three electron orbits
  (i, n) => {
    const core = Math.round(n * 0.1);
    if (i < core) return disc(i, core, 0.1);
    const orbit = (i - core) % 3;
    const s = (Math.floor((i - core) / 3) / ((n - core) / 3)) * TAU;
    return rotate(Math.cos(s), 0.34 * Math.sin(s), (orbit * Math.PI) / 3);
  },
  // A wave packet
  (i, n) => {
    const x = -1.25 + 2.5 * (i / n);
    const envelope = Math.exp(-((x * 1.7) ** 2));
    const strand = i % 2 ? -0.45 : 1;
    return [x, 0.55 * strand * envelope * Math.cos(x * 15)];
  },
  // Kepler orbits sharing a focus, around a sun
  (i, n) => {
    const core = Math.round(n * 0.08);
    if (i < core) return disc(i, core, 0.07);
    const orbit = (i - core) % 3;
    const s = (Math.floor((i - core) / 3) / ((n - core) / 3)) * TAU;
    const [a, e, tilt] = ([[0.42, 0.3, 0.3], [0.72, 0.5, 1.6], [1, 0.62, 2.6]] as const)[orbit];
    const [x, y] = rotate(a * (Math.cos(s) - e), a * Math.sqrt(1 - e * e) * Math.sin(s) * 0.7, tilt);
    return [x - 0.2, y + 0.1];
  },
];

const computerScience: ParticleShape[] = [
  // A binary tree: the nodes, then the rest of the particles along its edges
  (i, n) => {
    if (i < TREE_NODES) return treeNode(i);
    const edges = TREE_NODES - 1;
    const perEdge = Math.ceil((n - TREE_NODES) / edges);
    const child = ((i - TREE_NODES) % edges) + 1;
    const f = (Math.floor((i - TREE_NODES) / edges) + 1) / (perEdge + 1);
    const [cx, cy] = treeNode(child);
    const [px, py] = treeNode((child - 1) >> 1);
    return [px + (cx - px) * f, py + (cy - py) * f];
  },
  // A sorted array, drawn as bars
  (i, n) => {
    const bars = 15;
    const bar = i % bars;
    const level = Math.floor(i / bars) / (Math.ceil(n / bars) - 1);
    return [-1.2 + bar * (2.4 / (bars - 1)), 0.85 - level * 1.7 * ((bar + 1) / bars)];
  },
];

const economics: ParticleShape[] = [
  // Supply and demand crossing at equilibrium
  (i, n) => {
    const x = -1.1 + 2.2 * (Math.floor(i / 2) / (n / 2));
    const slope = i % 2 ? -0.72 : 0.72;
    return [x, slope * x - 0.12 * x * x + 0.05];
  },
  // Growth along a trend, with a business cycle around it
  (i, n) => {
    const x = -1.25 + 2.5 * (Math.floor(i / 2) / (n / 2));
    return [x, -0.45 * x + (i % 2 ? 0 : 0.3 * Math.sin(x * 8))];
  },
];

const math: ParticleShape[] = [
  curve({ type: 'lissajous', a: 3, b: 2, delta: Math.PI / 2 }),
  curve({ type: 'lissajous', a: 5, b: 4, delta: Math.PI / 4 }),
  curve({ type: 'lissajous', a: 3, b: 4, delta: Math.PI / 3 }),
  curve({ type: 'spiral', rate: 0.15 }),
  curve({ type: 'spiral', rate: 0.08 }),
  curve({ type: 'rose', k: 5 }),
  curve({ type: 'rose', k: 7 }),
  curve({ type: 'rose', k: 3 }),
  curve({ type: 'hypotrochoid', R: 5, r: 3, d: 3.5 }),
  curve({ type: 'hypotrochoid', R: 7, r: 2, d: 2.5 }),
];

export const PARTICLE_SHAPES: Record<AtlasId, readonly ParticleShape[]> = {
  math,
  physics,
  'computer-science': computerScience,
  economics,
};

/** Horizontal stretch: the sister atlases' pictures are wider than they are tall. */
export const SHAPE_STRETCH: Record<AtlasId, number> = {
  math: 1,
  physics: 1.25,
  'computer-science': 1.3,
  economics: 1.3,
};
