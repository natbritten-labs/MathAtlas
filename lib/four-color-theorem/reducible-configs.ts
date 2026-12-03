/**
 * Reducible configurations for the Four Color Theorem lesson.
 *
 * A configuration is a small cluster of inner vertices together with the ring
 * of vertices surrounding it. The demo colors the ring and then extends that
 * coloring to the inner vertices. The extension is always computed by search,
 * never written by hand, so it cannot disagree with the edges of the graph.
 */

interface ConfigVertex {
  x: number;
  y: number;
  isRing: boolean;
  label: string;
}

interface ConfigEdge {
  from: number;
  to: number;
}

export interface Configuration {
  name: string;
  description: string;
  vertices: ConfigVertex[];
  edges: ConfigEdge[];
  /** One color (0-3) per ring vertex, in the order the ring vertices are listed. */
  ringColors: number[];
}

export interface ColorStep {
  vertexIndex: number;
  color: number;
}

export const NUM_COLORS = 4;

/** Indices of the ring vertices, in listed order (which runs around the ring). */
export function ringIndices(config: Configuration): number[] {
  return config.vertices.flatMap((v, i) => (v.isRing ? [i] : []));
}

/** Indices of the inner vertices, in listed order. */
export function innerIndices(config: Configuration): number[] {
  return config.vertices.flatMap((v, i) => (v.isRing ? [] : [i]));
}

function adjacency(config: Configuration): number[][] {
  const adj: number[][] = config.vertices.map(() => []);
  for (const { from, to } of config.edges) {
    adj[from].push(to);
    adj[to].push(from);
  }
  return adj;
}

/**
 * Extend a ring coloring to the inner vertices.
 *
 * Returns one step per inner vertex, or null when this ring coloring has no
 * direct extension (a real reducibility proof then recolors the ring with
 * Kempe chain swaps first). Returns null too if the ring coloring is itself
 * improper.
 */
export function extendRingColoring(
  config: Configuration,
  ringColors: readonly number[] = config.ringColors,
): ColorStep[] | null {
  const adj = adjacency(config);
  const ring = ringIndices(config);
  const inner = innerIndices(config);
  if (ringColors.length !== ring.length) return null;

  const colors: number[] = config.vertices.map(() => -1);
  ring.forEach((v, i) => {
    colors[v] = ringColors[i];
  });
  for (const v of ring) {
    if (adj[v].some((u) => colors[u] === colors[v])) return null;
  }

  const steps: ColorStep[] = [];
  const assign = (k: number): boolean => {
    if (k === inner.length) return true;
    const v = inner[k];
    for (let c = 0; c < NUM_COLORS; c++) {
      if (adj[v].some((u) => colors[u] === c)) continue;
      colors[v] = c;
      steps.push({ vertexIndex: v, color: c });
      if (assign(k + 1)) return true;
      steps.pop();
      colors[v] = -1;
    }
    return false;
  };

  return assign(0) ? steps : null;
}

/**
 * Proper colorings of a ring of the given size, one per pattern: colorings
 * that differ only by renaming the four colors are counted once.
 */
export function ringColoringPatterns(ringSize: number): number[][] {
  const patterns: number[][] = [];
  const current: number[] = [];
  const build = (used: number) => {
    const i = current.length;
    if (i === ringSize) {
      if (ringSize < 3 || current[0] !== current[ringSize - 1]) patterns.push([...current]);
      return;
    }
    // Colors appear in order of first use, so each pattern is built once.
    for (let c = 0; c <= Math.min(used, NUM_COLORS - 1); c++) {
      if (i > 0 && current[i - 1] === c) continue;
      current.push(c);
      build(Math.max(used, c + 1));
      current.pop();
    }
  };
  build(0);
  return patterns;
}

/** How many ring coloring patterns extend directly to the inner vertices. */
export function countDirectExtensions(config: Configuration): { extend: number; total: number } {
  const patterns = ringColoringPatterns(ringIndices(config).length);
  const extend = patterns.filter((p) => extendRingColoring(config, p) !== null).length;
  return { extend, total: patterns.length };
}

/** Edges joining consecutive ring vertices, closing the ring into a cycle. */
function ringCycle(ring: number[]): ConfigEdge[] {
  return ring.map((from, i) => ({ from, to: ring[(i + 1) % ring.length] }));
}

export const CONFIGURATIONS: Configuration[] = [
  {
    name: 'Degree-4 Vertex',
    description:
      'A vertex of degree 4 surrounded by its ring of 4 neighbors. If the ring uses at most 3 of the 4 colors, the leftover color works for the center. If all 4 colors appear, a Kempe chain argument saves us: either the chain between two opposite ring vertices fails to connect them (swap it), or it separates the other two ring vertices (swap their chain instead). Either way a color is freed for the center.',
    vertices: [
      { x: 250, y: 180, isRing: false, label: 'v' },
      { x: 250, y: 60, isRing: true, label: 'r1' },
      { x: 370, y: 180, isRing: true, label: 'r2' },
      { x: 250, y: 300, isRing: true, label: 'r3' },
      { x: 130, y: 180, isRing: true, label: 'r4' },
    ],
    edges: [
      { from: 0, to: 1 },
      { from: 0, to: 2 },
      { from: 0, to: 3 },
      { from: 0, to: 4 },
      ...ringCycle([1, 2, 3, 4]),
    ],
    ringColors: [0, 1, 2, 1],
  },
  {
    name: 'Diamond Pair',
    description:
      'A pair of adjacent inner vertices inside a ring of four. Many ring colorings, like the one shown, extend directly to the interior; proving a configuration reducible means handling every ring coloring, using Kempe chain swaps when a direct extension fails.',
    vertices: [
      { x: 250, y: 140, isRing: false, label: 'u' },
      { x: 250, y: 230, isRing: false, label: 'w' },
      { x: 250, y: 50, isRing: true, label: 'r1' },
      { x: 380, y: 185, isRing: true, label: 'r2' },
      { x: 250, y: 300, isRing: true, label: 'r3' },
      { x: 120, y: 185, isRing: true, label: 'r4' },
    ],
    edges: [
      { from: 0, to: 1 },
      { from: 0, to: 2 },
      { from: 0, to: 3 },
      { from: 0, to: 5 },
      { from: 1, to: 3 },
      { from: 1, to: 4 },
      { from: 1, to: 5 },
      ...ringCycle([2, 3, 4, 5]),
    ],
    ringColors: [0, 1, 2, 3],
  },
  {
    name: 'Birkhoff Diamond',
    description:
      'Four vertices of degree 5 forming two triangles that share an edge, inside a ring of six. George Birkhoff proved it reducible in 1913. Only about half of the ring colorings extend directly, like the one shown. Every other ring coloring can be turned into one of those by Kempe chain swaps outside the ring, so the diamond can never appear in a smallest counterexample.',
    vertices: [
      { x: 190, y: 180, isRing: false, label: 'a' },
      { x: 250, y: 130, isRing: false, label: 'b' },
      { x: 310, y: 180, isRing: false, label: 'c' },
      { x: 250, y: 230, isRing: false, label: 'd' },
      { x: 170, y: 65, isRing: true, label: 'r1' },
      { x: 330, y: 65, isRing: true, label: 'r2' },
      { x: 410, y: 180, isRing: true, label: 'r3' },
      { x: 330, y: 290, isRing: true, label: 'r4' },
      { x: 170, y: 290, isRing: true, label: 'r5' },
      { x: 90, y: 180, isRing: true, label: 'r6' },
    ],
    edges: [
      { from: 0, to: 1 },
      { from: 1, to: 2 },
      { from: 2, to: 3 },
      { from: 3, to: 0 },
      { from: 1, to: 3 },
      { from: 0, to: 4 },
      { from: 1, to: 4 },
      { from: 1, to: 5 },
      { from: 2, to: 5 },
      { from: 2, to: 6 },
      { from: 2, to: 7 },
      { from: 3, to: 7 },
      { from: 3, to: 8 },
      { from: 0, to: 8 },
      { from: 0, to: 9 },
      ...ringCycle([4, 5, 6, 7, 8, 9]),
    ],
    ringColors: [0, 1, 2, 3, 0, 1],
  },
  {
    name: 'Degree-6 Vertex with Three Degree-5 Neighbors',
    description:
      'A vertex of degree 6 with three consecutive neighbors of degree 5, inside a ring of seven. Fewer than half of the ring colorings extend directly, like the one shown. The rest need Kempe chain swaps first, sometimes several rounds of them. Checking every case by hand is already tedious at this size, which is why larger configurations were left to a computer.',
    vertices: [
      { x: 250, y: 215, isRing: false, label: 'h' },
      { x: 185, y: 165, isRing: false, label: 'x' },
      { x: 250, y: 120, isRing: false, label: 'y' },
      { x: 315, y: 165, isRing: false, label: 'z' },
      { x: 150, y: 270, isRing: true, label: 'r1' },
      { x: 90, y: 165, isRing: true, label: 'r2' },
      { x: 175, y: 60, isRing: true, label: 'r3' },
      { x: 325, y: 60, isRing: true, label: 'r4' },
      { x: 410, y: 165, isRing: true, label: 'r5' },
      { x: 350, y: 270, isRing: true, label: 'r6' },
      { x: 250, y: 295, isRing: true, label: 'r7' },
    ],
    edges: [
      { from: 0, to: 1 },
      { from: 0, to: 2 },
      { from: 0, to: 3 },
      { from: 1, to: 2 },
      { from: 2, to: 3 },
      { from: 0, to: 4 },
      { from: 1, to: 4 },
      { from: 1, to: 5 },
      { from: 1, to: 6 },
      { from: 2, to: 6 },
      { from: 2, to: 7 },
      { from: 3, to: 7 },
      { from: 3, to: 8 },
      { from: 3, to: 9 },
      { from: 0, to: 9 },
      { from: 0, to: 10 },
      ...ringCycle([4, 5, 6, 7, 8, 9, 10]),
    ],
    ringColors: [0, 1, 0, 2, 1, 3, 2],
  },
];
