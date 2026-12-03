/**
 * Edge colourings of complete graphs, and the search for monochromatic cliques.
 *
 * A colouring of K_n is stored as a flat array indexed by edge, so it is cheap
 * to mutate from a pointer handler and cheap to enumerate exhaustively.
 */

/** Number of edges in the complete graph on n vertices. */
export function edgeCount(n: number): number {
  return (n * (n - 1)) / 2;
}

/**
 * Index of the edge {a, b} in the flat array, for a != b.
 * Edges are ordered (0,1), (0,2), ..., (0,n-1), (1,2), ...
 */
export function edgeIndex(n: number, a: number, b: number): number {
  const [u, v] = a < b ? [a, b] : [b, a];
  // Skip the complete rows above u, then step to column v.
  return (u * (2 * n - u - 1)) / 2 + (v - u - 1);
}

/** The pair of endpoints for a flat edge index. */
export function edgeEndpoints(n: number, index: number): [number, number] {
  let remaining = index;
  for (let u = 0; u < n - 1; u++) {
    const rowLength = n - u - 1;
    if (remaining < rowLength) return [u, u + 1 + remaining];
    remaining -= rowLength;
  }
  throw new Error(`edge index ${index} out of range for K${n}`);
}

export type Colouring = Uint8Array;

/** A colouring with every edge set to colour 0. */
export function blankColouring(n: number): Colouring {
  return new Uint8Array(edgeCount(n));
}

/**
 * All vertex triples of K_n. Precomputed once because the demos test them on
 * every pointer move.
 */
export function triples(n: number): Array<[number, number, number]> {
  const out: Array<[number, number, number]> = [];
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) {
      for (let c = b + 1; c < n; c++) out.push([a, b, c]);
    }
  }
  return out;
}

/**
 * Every monochromatic triangle in a colouring, as vertex triples.
 * Returns them all rather than the first, so a demo can highlight the lot.
 */
export function monochromaticTriangles(
  n: number,
  colouring: Colouring,
): Array<{ vertices: [number, number, number]; colour: number }> {
  const found: Array<{ vertices: [number, number, number]; colour: number }> = [];
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) {
      const ab = colouring[edgeIndex(n, a, b)];
      for (let c = b + 1; c < n; c++) {
        if (
          colouring[edgeIndex(n, b, c)] === ab &&
          colouring[edgeIndex(n, a, c)] === ab
        ) {
          found.push({ vertices: [a, b, c], colour: ab });
        }
      }
    }
  }
  return found;
}

/**
 * Largest set of vertices that is monochromatic in `colour` — the size of the
 * biggest clique in that colour class. Plain branch and bound; n stays small
 * enough in the demos that nothing cleverer is warranted.
 */
export function largestMonochromaticClique(
  n: number,
  colouring: Colouring,
  colour: number,
): number[] {
  let best: number[] = [];

  const adjacent = (u: number, v: number) =>
    u !== v && colouring[edgeIndex(n, u, v)] === colour;

  const extend = (clique: number[], candidates: number[]) => {
    if (clique.length > best.length) best = [...clique];
    // Nothing left can beat the record.
    if (clique.length + candidates.length <= best.length) return;
    for (let i = 0; i < candidates.length; i++) {
      const v = candidates[i];
      extend(
        [...clique, v],
        candidates.slice(i + 1).filter((u) => adjacent(u, v)),
      );
    }
  };

  extend([], [...Array(n).keys()]);
  return best;
}

/**
 * Does this colouring avoid a monochromatic clique on `size` vertices in every
 * colour? The condition a Ramsey witness has to satisfy.
 */
export function avoidsMonochromaticClique(
  n: number,
  colouring: Colouring,
  size: number,
  colourCount: number,
): boolean {
  for (let colour = 0; colour < colourCount; colour++) {
    if (largestMonochromaticClique(n, colouring, colour).length >= size) return false;
  }
  return true;
}

export interface ExhaustiveScan {
  n: number;
  /** Total two-colourings examined, 2^(number of edges). */
  total: number;
  /** How many avoid a monochromatic triangle. */
  good: number;
  /** One surviving colouring, or null when none exists. */
  witness: Colouring | null;
}

/**
 * Check every two-colouring of K_n for a monochromatic triangle.
 *
 * This is the whole proof that R(3,3) = 6: at n = 5 there are survivors, at
 * n = 6 there are none out of 32,768. Feasible up to about n = 7 (2^21
 * colourings); beyond that the count runs away, which is itself the point of
 * the lesson on why small Ramsey numbers are so hard.
 */
export function scanAllTwoColourings(n: number): ExhaustiveScan {
  const edges = edgeCount(n);
  if (edges > 24) {
    throw new Error(`K${n} has ${edges} edges; exhaustive scan would need 2^${edges} steps`);
  }
  const total = 2 ** edges;
  const colouring = new Uint8Array(edges);
  const allTriples = triples(n);
  let good = 0;
  let witness: Colouring | null = null;

  for (let mask = 0; mask < total; mask++) {
    for (let e = 0; e < edges; e++) colouring[e] = (mask >> e) & 1;

    let clean = true;
    for (const [a, b, c] of allTriples) {
      const ab = colouring[edgeIndex(n, a, b)];
      if (colouring[edgeIndex(n, b, c)] === ab && colouring[edgeIndex(n, a, c)] === ab) {
        clean = false;
        break;
      }
    }
    if (clean) {
      good++;
      if (!witness) witness = new Uint8Array(colouring);
    }
  }

  return { n, total, good, witness };
}

/**
 * The pentagon-and-pentagram colouring of K5: the red edges form a 5-cycle and
 * the blue edges form the pentagram joining every second vertex. Neither
 * contains a triangle, which is why R(3,3) is 6 rather than 5.
 */
export function pentagonColouring(): Colouring {
  const n = 5;
  const colouring = blankColouring(n);
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) {
      const gap = Math.min((b - a + n) % n, (a - b + n) % n);
      colouring[edgeIndex(n, a, b)] = gap === 1 ? 0 : 1;
    }
  }
  return colouring;
}

/** Seeded generator, so a demo's "random colouring" can be replayed. */
export function makeSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** A uniformly random colouring with the given number of colours. */
export function randomColouring(
  n: number,
  colourCount: number,
  random: () => number,
): Colouring {
  const colouring = blankColouring(n);
  for (let e = 0; e < colouring.length; e++) {
    colouring[e] = Math.floor(random() * colourCount) % colourCount;
  }
  return colouring;
}
