/**
 * Kempe chains and the gap in Kempe's 1879 four-colour argument, run on Errera's graph.
 *
 * Errera's graph (Alfred Errera, 1921) is a planar triangulation on 17 vertices and 45 edges.
 * Edge list from SageMath's `graphs.ErreraGraph()` (src/sage/graphs/generators/smallgraphs.py,
 * retrieved 13 December 2026, GPL), which cites the Wikipedia article "Errera graph"; the tests
 * recompute its vertex and edge counts, degrees and triangulation property.
 *
 * Kempe's step for a vertex v of degree 5: colour G − v with four colours and suppose v's
 * neighbours v₁ … v₅ (in order around v) use all four, coloured A, B, C, D, B. If the A–C chain
 * from v₁ reaches v₃, it walls off v₂ from v₄, so swapping B and D on v₂'s chain recolours v₂
 * without touching v₄. If the A–D chain from v₁ reaches v₄, likewise swapping B and C on v₅'s
 * chain recolours v₅ without touching v₃. Kempe made both swaps and concluded that B was free
 * for v. Heawood (1890) showed that the two swaps can interfere. The colouring of G − v used
 * here was found by a computer search for this page; the tests confirm that both chains reach
 * across and that the two swaps together leave two neighbouring vertices the same colour.
 */

export const ERRERA_N = 17;

const ERRERA_ADJ: Record<number, number[]> = {
  0: [1, 7, 14, 15, 16],
  1: [2, 9, 14, 15],
  2: [3, 8, 9, 10, 14],
  3: [4, 9, 10, 11],
  4: [5, 10, 11, 12],
  5: [6, 11, 12, 13],
  6: [7, 8, 12, 13, 16],
  7: [13, 15, 16],
  8: [10, 12, 14, 16],
  9: [11, 13, 15],
  10: [12],
  11: [13],
  13: [15],
  14: [16],
};

export const ERRERA_EDGES: [number, number][] = Object.entries(ERRERA_ADJ).flatMap(([a, bs]) => bs.map((b) => [Number(a), b] as [number, number]));

export const NEIGHBOURS: number[][] = (() => {
  const nb: number[][] = Array.from({ length: ERRERA_N }, () => []);
  for (const [a, b] of ERRERA_EDGES) {
    nb[a].push(b);
    nb[b].push(a);
  }
  return nb;
})();

/** The vertex Kempe's argument removes, and its neighbours in order around it (v₁ … v₅). */
export const KEMPE_V = 0;
export const KEMPE_RING = [1, 14, 16, 7, 15] as const;

/** Colours 0 … 3 stand for A, B, C, D. −1 marks the uncoloured vertex v. */
export const COLOUR_NAMES = ['A', 'B', 'C', 'D'];

/** A proper 4-colouring of G − v with the ring coloured A, B, C, D, B, found by search. */
export const KEMPE_COLOURING: readonly number[] = [-1, 0, 2, 1, 2, 3, 0, 3, 3, 3, 0, 0, 1, 2, 1, 1, 2];

/**
 * Drawing: v at the centre, then three rings of five (distances 1, 2 and 3 from v) and the last
 * vertex, 4, outside. Each vertex gets a ring index and an angle in degrees; the rings line up
 * because the graph has a five-fold symmetry.
 */
const RING_OF: number[] = [0, 1, 2, 3, 4, 3, 2, 1, 2, 2, 3, 3, 3, 2, 1, 1, 1];
const ANGLE_OF: number[] = [0, 0, 36, 0, 36, 216, 180, 216, 108, 324, 72, 288, 144, 252, 72, 288, 144];
const RADII = [0, 52, 98, 140, 172];
/** Rotate the picture so the outside vertex sits at the top. */
const ROTATE = -90 - 36;

const LAYOUT_CENTRE: [number, number] = [200, 190];

function polar(r: number, deg: number): [number, number] {
  const t = ((deg + ROTATE) * Math.PI) / 180;
  return [LAYOUT_CENTRE[0] + r * Math.cos(t), LAYOUT_CENTRE[1] + r * Math.sin(t)];
}

export const POSITIONS: [number, number][] = RING_OF.map((ring, v) => polar(RADII[ring], ANGLE_OF[v]));

/**
 * Each edge as a polyline. Edges inside the rings are straight; edges from the outside vertex
 * spiral inward around the picture, each turning through a different angle, so no two cross.
 */
export function edgePath(a: number, b: number): [number, number][] {
  const outer = RING_OF[a] === 4 ? a : RING_OF[b] === 4 ? b : -1;
  if (outer < 0) return [POSITIONS[a], POSITIONS[b]];
  const other = outer === a ? b : a;
  let turn = ANGLE_OF[other] - ANGLE_OF[outer];
  turn = ((turn % 360) + 540) % 360 - 180; // into (−180, 180]
  if (turn === -180) turn = 180;
  const steps = 24;
  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push(polar(RADII[4] + (RADII[3] - RADII[4]) * t, ANGLE_OF[outer] + turn * t));
  }
  return pts;
}

/** The Kempe chain through `start`: everything reachable from it using only colours c1 and c2. */
export function kempeChain(colours: readonly number[], start: number, c1: number, c2: number): Set<number> {
  const chain = new Set<number>();
  if (colours[start] !== c1 && colours[start] !== c2) return chain;
  chain.add(start);
  const stack = [start];
  while (stack.length) {
    const u = stack.pop()!;
    for (const w of NEIGHBOURS[u]) {
      if (!chain.has(w) && (colours[w] === c1 || colours[w] === c2)) {
        chain.add(w);
        stack.push(w);
      }
    }
  }
  return chain;
}

/** Swap colours c1 and c2 on the given vertices. */
export function swapOn(colours: readonly number[], chain: Set<number>, c1: number, c2: number): number[] {
  return colours.map((c, u) => (chain.has(u) ? (c === c1 ? c2 : c === c2 ? c1 : c) : c));
}

/** Edges whose two ends (both coloured) have the same colour. */
export function conflicts(colours: readonly number[]): [number, number][] {
  return ERRERA_EDGES.filter(([a, b]) => colours[a] >= 0 && colours[a] === colours[b]);
}

/** Colours not used on v's neighbours: the ones v could take. */
export function freeColours(colours: readonly number[]): number[] {
  const used = new Set(NEIGHBOURS[KEMPE_V].map((u) => colours[u]));
  return [0, 1, 2, 3].filter((c) => !used.has(c));
}

export interface KempeRun {
  /** A–C chain from v₁, and whether it reaches v₃. */
  chainAC: Set<number>;
  acReaches: boolean;
  /** A–D chain from v₁, and whether it reaches v₄. */
  chainAD: Set<number>;
  adReaches: boolean;
  /** B–D chain from v₂ and B–C chain from v₅, both found in the starting colouring. */
  chainBD: Set<number>;
  chainBC: Set<number>;
  /** Kempe's conclusion: both swaps made on the starting colouring. */
  together: number[];
  togetherConflicts: [number, number][];
  /** The swaps made one after the other, the second chain found after the first swap. */
  afterFirst: number[];
  chainBCAfter: Set<number>;
  sequential: number[];
  sequentialFree: number[];
}

const [A, B, C, D] = [0, 1, 2, 3];

/** Run Kempe's two-swap argument on a colouring of G − v. */
export function runKempe(colours: readonly number[]): KempeRun {
  const [v1, v2, v3, v4, v5] = KEMPE_RING;
  const chainAC = kempeChain(colours, v1, A, C);
  const chainAD = kempeChain(colours, v1, A, D);
  const chainBD = kempeChain(colours, v2, B, D);
  const chainBC = kempeChain(colours, v5, B, C);
  const together = colours.map((c, u) => {
    if (chainBD.has(u)) return c === B ? D : B;
    if (chainBC.has(u)) return c === B ? C : B;
    return c;
  });
  const afterFirst = swapOn(colours, chainBD, B, D);
  const chainBCAfter = kempeChain(afterFirst, v5, B, C);
  const sequential = swapOn(afterFirst, chainBCAfter, B, C);
  return {
    chainAC,
    acReaches: chainAC.has(v3),
    chainAD,
    adReaches: chainAD.has(v4),
    chainBD,
    chainBC,
    together,
    togetherConflicts: conflicts(together),
    afterFirst,
    chainBCAfter,
    sequential,
    sequentialFree: freeColours(sequential),
  };
}

/**
 * The fewest single Kempe swaps that free a colour for v, starting from a colouring of G − v,
 * found by breadth-first search over the colourings reachable by swaps. A single swap never
 * breaks a proper colouring, so every colouring on the way is proper. Returns the sequence of
 * swaps (vertex, colour pair), or null if none is found within the cap.
 */
export function shortestRepair(start: readonly number[], cap = 50_000): { vertex: number; pair: [number, number] }[] | null {
  const key = (c: readonly number[]) => c.join(',');
  const seen = new Map<string, { prev: string | null; move: { vertex: number; pair: [number, number] } | null }>();
  seen.set(key(start), { prev: null, move: null });
  let frontier: number[][] = [[...start]];
  const pairs: [number, number][] = [
    [0, 1],
    [0, 2],
    [0, 3],
    [1, 2],
    [1, 3],
    [2, 3],
  ];
  while (frontier.length && seen.size < cap) {
    const next: number[][] = [];
    for (const cur of frontier) {
      if (freeColours(cur).length) {
        const moves: { vertex: number; pair: [number, number] }[] = [];
        let k: string | null = key(cur);
        while (k !== null) {
          const entry: { prev: string | null; move: { vertex: number; pair: [number, number] } | null } = seen.get(k)!;
          if (entry.move) moves.unshift(entry.move);
          k = entry.prev;
        }
        return moves;
      }
      for (const vertex of NEIGHBOURS[KEMPE_V]) {
        for (const pair of pairs) {
          if (cur[vertex] !== pair[0] && cur[vertex] !== pair[1]) continue;
          const swapped = swapOn(cur, kempeChain(cur, vertex, pair[0], pair[1]), pair[0], pair[1]);
          const k = key(swapped);
          if (seen.has(k)) continue;
          seen.set(k, { prev: key(cur), move: { vertex, pair } });
          next.push(swapped);
        }
      }
    }
    frontier = next;
  }
  return null;
}
