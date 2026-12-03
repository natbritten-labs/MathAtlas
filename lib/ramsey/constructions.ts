/**
 * The two classical Ramsey witnesses, both due to Greenwood and Gleason in
 * 1955, and both built from finite fields rather than found by search.
 *
 * They are constructed here rather than tabulated, because the point of the
 * lesson is that these colourings come from arithmetic — the field does the
 * work, and the absence of monochromatic triangles is a consequence rather
 * than a lucky arrangement.
 */

import { blankColouring, edgeIndex, type Colouring } from './colouring';

/* ------------------------------------------------------------------ */
/* GF(16), for the three-colouring of K16                              */
/* ------------------------------------------------------------------ */

/**
 * Multiplication in GF(16), represented as polynomials over GF(2) modulo the
 * primitive polynomial x^4 + x + 1. Elements are the integers 0 to 15, read as
 * bit vectors of coefficients.
 */
export function gf16Multiply(a: number, b: number): number {
  let product = 0;
  for (let i = 0; i < 4; i++) {
    if (b & (1 << i)) product ^= a << i;
  }
  // Reduce modulo x^4 + x + 1, which is 0b10011.
  for (let bit = 7; bit >= 4; bit--) {
    if (product & (1 << bit)) product ^= 0b10011 << (bit - 4);
  }
  return product & 15;
}

/** Multiplicative order of a nonzero element of GF(16). */
export function gf16Order(g: number): number {
  let x = g;
  let n = 1;
  while (x !== 1) {
    x = gf16Multiply(x, g);
    n++;
    if (n > 15) return -1;
  }
  return n;
}

/** A generator of the multiplicative group of GF(16), which is cyclic of order 15. */
export function gf16Generator(): number {
  for (let g = 2; g < 16; g++) {
    if (gf16Order(g) === 15) return g;
  }
  throw new Error('GF(16) has no generator, which cannot happen');
}

/**
 * The three cosets of the index-3 subgroup of GF(16)*.
 *
 * The multiplicative group is cyclic of order 15, so it has a unique subgroup
 * of order 5. Its three cosets partition the 15 nonzero elements into blocks of
 * five, and those blocks are the three colour classes.
 */
export function cubicCosets(): number[][] {
  const g = gf16Generator();
  const gCubed = gf16Multiply(g, gf16Multiply(g, g));

  const subgroup: number[] = [];
  let x = 1;
  for (let i = 0; i < 5; i++) {
    subgroup.push(x);
    x = gf16Multiply(x, gCubed);
  }

  return [
    [...subgroup],
    subgroup.map((h) => gf16Multiply(h, g)),
    subgroup.map((h) => gf16Multiply(h, gf16Multiply(g, g))),
  ];
}

/**
 * The Greenwood–Gleason three-colouring of K16.
 *
 * Vertices are the elements of GF(16). The edge between x and y takes the
 * colour of the coset containing their difference — and in characteristic 2,
 * x − y equals x + y, so the colouring is well defined without choosing an
 * orientation.
 *
 * No colour class contains a triangle, which proves R(3,3,3) is at least 17.
 * Each class is 5-regular with 40 edges: it is the Clebsch graph.
 */
export function greenwoodGleasonColouring(): Colouring {
  const cosets = cubicCosets();
  const colourOfDifference = new Int8Array(16).fill(-1);
  cosets.forEach((coset, index) => {
    for (const d of coset) colourOfDifference[d] = index;
  });

  const colouring = blankColouring(16);
  for (let a = 0; a < 16; a++) {
    for (let b = a + 1; b < 16; b++) {
      colouring[edgeIndex(16, a, b)] = colourOfDifference[a ^ b];
    }
  }
  return colouring;
}

/**
 * The edges of one colour class, as vertex pairs — one copy of the Clebsch
 * graph.
 */
export function clebschEdges(colour: number): Array<[number, number]> {
  const colouring = greenwoodGleasonColouring();
  const edges: Array<[number, number]> = [];
  for (let a = 0; a < 16; a++) {
    for (let b = a + 1; b < 16; b++) {
      if (colouring[edgeIndex(16, a, b)] === colour) edges.push([a, b]);
    }
  }
  return edges;
}

/* ------------------------------------------------------------------ */
/* Paley graphs, for R(4,4) = 18                                       */
/* ------------------------------------------------------------------ */

/** The nonzero quadratic residues modulo an odd prime. */
export function quadraticResidues(p: number): number[] {
  const residues = new Set<number>();
  for (let i = 1; i < p; i++) residues.add((i * i) % p);
  return [...residues].sort((a, b) => a - b);
}

/**
 * The Paley graph on p vertices, for a prime p congruent to 1 modulo 4.
 * Vertices are the residues mod p, joined when their difference is a square.
 *
 * The condition p ≡ 1 (mod 4) is what makes −1 a square, so the relation is
 * symmetric and the graph is undirected.
 */
export function paleyAdjacency(p: number): boolean[][] {
  if (p % 4 !== 1) {
    throw new Error(`Paley graphs need p congruent to 1 mod 4; got ${p}`);
  }
  const residues = new Set(quadraticResidues(p));
  const adjacency = Array.from({ length: p }, () => new Array<boolean>(p).fill(false));
  for (let u = 0; u < p; u++) {
    for (let v = 0; v < p; v++) {
      if (u !== v) adjacency[u][v] = residues.has(((u - v) % p + p) % p);
    }
  }
  return adjacency;
}

/**
 * The two-colouring of K17 given by the Paley graph: colour 0 when the
 * difference is a square, colour 1 otherwise.
 *
 * Neither colour class contains a clique on four vertices, which proves
 * R(4,4) is at least 18. Since R(4,4) is 18, this colouring is as good as any
 * colouring of K17 can possibly be.
 */
export function paleyColouring(p = 17): Colouring {
  const adjacency = paleyAdjacency(p);
  const colouring = blankColouring(p);
  for (let a = 0; a < p; a++) {
    for (let b = a + 1; b < p; b++) {
      colouring[edgeIndex(p, a, b)] = adjacency[a][b] ? 0 : 1;
    }
  }
  return colouring;
}

/* ------------------------------------------------------------------ */
/* Product constructions, for many colours                             */
/* ------------------------------------------------------------------ */

/**
 * The blow-up that drives every classical lower bound for many colours.
 *
 * Given a triangle-free k-colouring of K_m and a triangle-free j-colouring of
 * K_n, build a colouring of K_(m·n): vertices are pairs, edges inside a block
 * reuse the first colouring, and edges between blocks take a fresh colour from
 * the second. The result is triangle-free on k + j colours and m·n vertices.
 *
 * Iterating this is why R_k(3) grows at least exponentially — and why getting
 * past exponential took until 2026.
 */
export function productColouring(
  m: number,
  mColouring: Colouring,
  mColours: number,
  n: number,
  nColouring: Colouring,
  nColours: number,
): { size: number; colours: number; colouring: Colouring } {
  const size = m * n;
  const colouring = blankColouring(size);

  // Vertex (block, offset) is indexed block * m + offset.
  for (let blockA = 0; blockA < n; blockA++) {
    for (let offsetA = 0; offsetA < m; offsetA++) {
      const u = blockA * m + offsetA;
      for (let blockB = 0; blockB < n; blockB++) {
        for (let offsetB = 0; offsetB < m; offsetB++) {
          const v = blockB * m + offsetB;
          if (v <= u) continue;
          if (blockA === blockB) {
            colouring[edgeIndex(size, u, v)] = mColouring[edgeIndex(m, offsetA, offsetB)];
          } else {
            // A fresh palette, offset past the colours already in use.
            colouring[edgeIndex(size, u, v)] =
              mColours + nColouring[edgeIndex(n, blockA, blockB)];
          }
        }
      }
    }
  }

  return { size, colours: mColours + nColours, colouring };
}
