/**
 * Two-colourings of the edges of the complete graphs K₅ and K₆, and the triangles they contain.
 *
 * R(3, 3) = 6: every red/blue colouring of the 15 edges of K₆ has a triangle all of one colour,
 * and some colouring of the 10 edges of K₅ (the pentagon red, the pentagram blue) has none. The
 * first half is proved by the pigeonhole argument traced in `pigeonholeTrace`; both halves are
 * also checked here by exhaustion over all 2¹⁰ and 2¹⁵ colourings. Goodman (1959) showed more:
 * every colouring of K₆ has at least two monochromatic triangles, which the search also finds.
 *
 * A colouring is an array of 0 (red) and 1 (blue), one entry per edge, edges in `edgeList` order.
 */

export type Colour = 0 | 1;

/** Edges {i, j} with i < j, in lexicographic order. */
export function edgeList(n: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) out.push([i, j]);
  return out;
}

/** The position of edge {i, j} in `edgeList(n)`. */
export function edgeIndex(i: number, j: number, n: number): number {
  const [a, b] = i < j ? [i, j] : [j, i];
  return a * n - (a * (a + 1)) / 2 + (b - a - 1);
}

export interface Triangle {
  vertices: [number, number, number];
  colour: Colour;
}

/** Every triangle whose three edges share a colour. */
export function monochromaticTriangles(n: number, colouring: readonly number[]): Triangle[] {
  const out: Triangle[] = [];
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      for (let k = j + 1; k < n; k++) {
        const c = colouring[edgeIndex(i, j, n)];
        if (c === colouring[edgeIndex(i, k, n)] && c === colouring[edgeIndex(j, k, n)]) out.push({ vertices: [i, j, k], colour: c as Colour });
      }
  return out;
}

/** K₅ with the pentagon 0–1–2–3–4 red and the pentagram blue: no monochromatic triangle. */
export function pentagonColouring(): Colour[] {
  return edgeList(5).map(([i, j]) => ((j - i) % 5 === 1 || (j - i) % 5 === 4 ? 0 : 1));
}

/** Read colouring number `code` (bit e is edge e). */
export function colouringFromCode(code: number, edges: number): Colour[] {
  return Array.from({ length: edges }, (_, e) => ((code >>> e) & 1) as Colour);
}

export interface PigeonholeTrace {
  /** The chosen vertex v. */
  vertex: number;
  /** The colour shared by at least three of v’s five edges. */
  colour: Colour;
  /** Three neighbours joined to v in that colour. */
  three: [number, number, number];
  /** The triangle the argument produces. */
  triangle: Triangle;
  /** True if it used an edge among the three in v’s colour; false if the three form the other colour. */
  throughVertex: boolean;
}

/**
 * The proof that K₆ always has a monochromatic triangle, run on a colouring: v has five edges, so
 * by pigeonhole at least three share a colour c, say to x, y, z. If any edge among x, y, z has
 * colour c, it makes a triangle with v; otherwise x, y, z form a triangle in the other colour.
 */
export function pigeonholeTrace(colouring: readonly number[], vertex = 0): PigeonholeTrace {
  const n = 6;
  const others = [0, 1, 2, 3, 4, 5].filter((u) => u !== vertex);
  const red = others.filter((u) => colouring[edgeIndex(vertex, u, n)] === 0);
  const blue = others.filter((u) => colouring[edgeIndex(vertex, u, n)] === 1);
  const colour: Colour = red.length >= 3 ? 0 : 1;
  const group = colour === 0 ? red : blue;
  const three = [group[0], group[1], group[2]] as [number, number, number];
  const pairs: [number, number][] = [
    [three[0], three[1]],
    [three[0], three[2]],
    [three[1], three[2]],
  ];
  for (const [x, y] of pairs) {
    if (colouring[edgeIndex(x, y, n)] === colour) {
      const vs = [vertex, x, y].sort((a, b) => a - b) as [number, number, number];
      return { vertex, colour, three, triangle: { vertices: vs, colour }, throughVertex: true };
    }
  }
  const vs = [...three].sort((a, b) => a - b) as [number, number, number];
  return { vertex, colour, three, triangle: { vertices: vs, colour: (1 - colour) as Colour }, throughVertex: false };
}

/** Progress of the exhaustive count over all 2^(edges) colourings of Kₙ. */
export interface ExhaustiveState {
  n: number;
  total: number;
  next: number;
  /** Colourings with no monochromatic triangle. */
  free: number;
  /** The first such colouring found, as a code. */
  firstFree: number | null;
  /** Fewest monochromatic triangles in any colouring so far. */
  fewest: number;
  /** How many colourings have exactly t monochromatic triangles, t = 0 … C(n, 3). */
  histogram: number[];
}

/** Triangles of Kₙ as edge-index triples, for the fast count. */
function triangleEdges(n: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) out.push([edgeIndex(i, j, n), edgeIndex(i, k, n), edgeIndex(j, k, n)]);
  return out;
}

const TRIANGLES: Record<number, [number, number, number][]> = {};
const trianglesOf = (n: number) => (TRIANGLES[n] ??= triangleEdges(n));

/** Monochromatic triangles in the colouring with bit code `code`. */
export function countForCode(n: number, code: number): number {
  let count = 0;
  for (const [a, b, c] of trianglesOf(n)) {
    const x = (code >>> a) & 1;
    if (x === ((code >>> b) & 1) && x === ((code >>> c) & 1)) count++;
  }
  return count;
}

export function startExhaustive(nInput: number): ExhaustiveState {
  const n = nInput <= 5 ? Math.max(3, Math.floor(nInput)) : 6;
  const edges = (n * (n - 1)) / 2;
  const tri = (n * (n - 1) * (n - 2)) / 6;
  return { n, total: 2 ** edges, next: 0, free: 0, firstFree: null, fewest: tri, histogram: new Array(tri + 1).fill(0) };
}

/** Check up to `chunk` more colourings. Returns a new state. */
export function continueExhaustive(s: ExhaustiveState, chunk: number): ExhaustiveState {
  const end = Math.min(s.total, s.next + Math.max(1, Math.floor(chunk)));
  const histogram = s.histogram.slice();
  let { free, firstFree, fewest } = s;
  for (let code = s.next; code < end; code++) {
    const t = countForCode(s.n, code);
    histogram[t]++;
    if (t < fewest) fewest = t;
    if (t === 0) {
      free++;
      if (firstFree === null) firstFree = code;
    }
  }
  return { ...s, next: end, free, firstFree, fewest, histogram };
}
