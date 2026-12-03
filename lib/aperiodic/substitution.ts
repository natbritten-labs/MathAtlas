/**
 * The HTPF metatile substitution, transcribed from `05_substitution.tex` of
 * "An aperiodic monotile" and verified geometrically.
 *
 * Hats do not obey a substitution rule directly. The proof groups them into
 * four clusters — H, T, P and F — which do, and shows every hat tiling
 * decomposes into those clusters. Section 4 of the paper then assembles each
 * cluster type out of smaller ones, and the four figures labelled `fig:Tsuper`,
 * `fig:Hsuper`, `fig:Psuper` and `fig:Fsuper` list the children explicitly.
 * `SUPERTILE_RULES` below is those four figures, tile for tile.
 *
 * Two things about this substitution are easy to get wrong and worth stating up
 * front.
 *
 * 1. The supertiles are *combinatorially* equivalent to the metatiles, not
 *    similar to them. A supertile has the same edge labels in the same cyclic
 *    order as the metatile it stands for, but a different shape. The children
 *    of T' cover 28.5 units of area against T's 4.5, a ratio of 6.33 rather
 *    than phi^4 = 6.854; for H, P and F the ratios are 5.36, 8 and 9. So
 *    "inflate the tile by phi^2 and cut it up" is not what happens at any
 *    single step. The shapes converge, and the phi^2 inflation the paper states
 *    (section 3 of `02_discussion.tex`) is the asymptotic rate.
 *    `generationAreas` shows the convergence.
 *
 * 2. Because the supertiles change shape, the child offsets in the figures are
 *    only correct for level 0. To iterate, the offsets have to be recomputed at
 *    every level from that level's shapes. `buildGeometry` does this by
 *    re-deriving each child's rigid motion from the edge it shares with an
 *    already-placed sibling — combinatorics that do not change with level. As a
 *    check that the derivation is right, feeding it the level-0 shapes
 *    reproduces the paper's own level-0 offsets exactly.
 */

import {
  METATILES,
  METATILE_EDGE_LABELS,
  METATILE_OUTLINES,
  METATILE_TRIANGLE_AREA,
  ROTATIONS,
  halfCornerIndices,
  placePoints,
  rotateV,
  type EdgeLabel,
  type Half,
  type Metatile,
  type PlacedMetatile,
  type Rotation,
  type VPoint,
} from './metatiles';

export type { Metatile, PlacedMetatile } from './metatiles';

export const GOLDEN_RATIO = (1 + Math.sqrt(5)) / 2;

/** The substitution's eigenvalue, phi^4 = (7 + 3*sqrt(5))/2 = 6.854101966... */
export const INFLATION_EIGENVALUE = GOLDEN_RATIO ** 4;

/* ------------------------------------------------------------------ */
/* The rules, straight from the paper                                  */
/* ------------------------------------------------------------------ */

/**
 * One child inside a supertile: which metatile, which half of it the supertile
 * owns, and where it sits at level 0.
 *
 * `offset` places the *whole* tile even when only a half is owned, because a
 * half is a subsequence of the whole tile's corners and carrying the whole
 * placement is what lets neighbouring supertiles recognise they are talking
 * about the same tile.
 */
interface SupertileChild {
  type: Metatile;
  half: Half;
  rotation: Rotation;
  offset: VPoint;
}

/**
 * The four substitution rules.
 *
 * Read directly off the tikzpictures in `05_substitution.tex`. Where a figure
 * draws a bisected half (\Pplus, \Pminus, \Fplus, \Fminus) the whole tile's
 * placement is recorded here instead, using the macros' own relationship
 * X(rot r, v) = X+(rot r, v) union X-(rot r, v + R_r(1,-1)). Figure
 * `fig:Psuper` and `fig:Fsuper` elide the bisection of their central P, which
 * the caption says is owned entirely by that supertile; it appears here as its
 * two halves so that every child is a half or a whole and the accounting stays
 * honest.
 *
 * Promoting every half back to its whole tile reproduces, exactly, the forced
 * clusters of figures `fig:T1PF`, `fig:HPP`, `fig:HFP` and `fig:HFF` — an
 * independent confirmation that the halves were paired up correctly.
 */
export const SUPERTILE_RULES: Record<Metatile, readonly SupertileChild[]> = {
  // fig:Hsuper — supertile H'
  H: [
    { type: 'T', half: 'full', rotation: 0, offset: [0, 0] },
    { type: 'H', half: 'full', rotation: 5, offset: [-1, 0] },
    { type: 'H', half: 'full', rotation: 1, offset: [4, -1] },
    { type: 'H', half: 'full', rotation: 1, offset: [-1, 0] },
    { type: 'P', half: 'upper', rotation: 1, offset: [4, -5] },
    { type: 'P', half: 'upper', rotation: 3, offset: [4, 4] },
    { type: 'P', half: 'lower', rotation: 2, offset: [-1, -2] },
    { type: 'F', half: 'upper', rotation: 1, offset: [5, -1] },
    { type: 'F', half: 'lower', rotation: 5, offset: [2, 8] },
    { type: 'F', half: 'upper', rotation: 3, offset: [-1, 5] },
    { type: 'F', half: 'lower', rotation: 1, offset: [-7, 2] },
    { type: 'F', half: 'upper', rotation: 5, offset: [-1, -1] },
    { type: 'F', half: 'lower', rotation: 3, offset: [8, -7] },
  ],
  // fig:Tsuper — supertile T'
  T: [
    { type: 'H', half: 'full', rotation: 0, offset: [0, 0] },
    { type: 'P', half: 'lower', rotation: 1, offset: [-2, 0] },
    { type: 'P', half: 'upper', rotation: 2, offset: [5, 0] },
    { type: 'P', half: 'upper', rotation: 0, offset: [1, -1] },
  ],
  // fig:Psuper — supertile P'
  P: [
    { type: 'H', half: 'full', rotation: 0, offset: [0, 0] },
    { type: 'P', half: 'upper', rotation: 1, offset: [-2, 0] },
    { type: 'P', half: 'lower', rotation: 1, offset: [-2, 0] },
    { type: 'F', half: 'upper', rotation: 2, offset: [5, 0] },
    { type: 'P', half: 'upper', rotation: 0, offset: [1, -1] },
    { type: 'F', half: 'lower', rotation: 0, offset: [-4, 6] },
    { type: 'F', half: 'lower', rotation: 3, offset: [2, -2] },
    { type: 'F', half: 'upper', rotation: 5, offset: [-7, 4] },
    { type: 'H', half: 'full', rotation: 5, offset: [-7, 5] },
    { type: 'P', half: 'lower', rotation: 0, offset: [-9, 7] },
  ],
  // fig:Fsuper — supertile F'
  F: [
    { type: 'H', half: 'full', rotation: 0, offset: [0, 0] },
    { type: 'P', half: 'upper', rotation: 1, offset: [-2, 0] },
    { type: 'P', half: 'lower', rotation: 1, offset: [-2, 0] },
    { type: 'F', half: 'upper', rotation: 2, offset: [5, 0] },
    { type: 'F', half: 'upper', rotation: 0, offset: [1, -1] },
    { type: 'F', half: 'lower', rotation: 4, offset: [7, 2] },
    { type: 'F', half: 'lower', rotation: 0, offset: [-4, 6] },
    { type: 'F', half: 'lower', rotation: 3, offset: [2, -2] },
    { type: 'F', half: 'upper', rotation: 5, offset: [-7, 4] },
    { type: 'H', half: 'full', rotation: 5, offset: [-7, 5] },
    { type: 'P', half: 'lower', rotation: 0, offset: [-9, 7] },
  ],
};

/**
 * The corners of each supertile, from the \markpt commands in the same figures.
 *
 * A supertile has exactly as many corners as its metatile has vertices — nine
 * for H, three for T, eight for P, nine for F — and the paper marks them
 * because they are what carries the correspondence between the two.
 */
export const SUPERTILE_CORNERS: Record<Metatile, readonly VPoint[]> = {
  H: [
    [-6, 2],
    [-1, -2],
    [3, -6],
    [7, -6],
    [6, -1],
    [6, 3],
    [2, 7],
    [-2, 6],
    [-6, 6],
  ],
  T: [
    [1, -1],
    [5, 0],
    [0, 4],
  ],
  P: [
    [-7, 4],
    [-7, 3],
    [-3, -1],
    [1, -1],
    [5, 0],
    [5, 1],
    [1, 5],
    [-3, 5],
  ],
  F: [
    [-7, 4],
    [-7, 3],
    [-3, -1],
    [1, -1],
    [2, -2],
    [6, -2],
    [5, 2],
    [1, 5],
    [-3, 5],
  ],
};

/**
 * The labels the paper prints along each supertile's edges (A_2, B_2, X_2,
 * F_2, L_2), in the same order as `SUPERTILE_CORNERS`.
 *
 * These exist so `CORNER_SHIFT` can be derived rather than guessed.
 */
export const SUPERTILE_EDGE_LABELS: Record<Metatile, readonly EdgeLabel[]> = {
  H: ['A', 'X', 'X', 'B', 'X', 'X', 'B', 'X', 'X'],
  T: ['A', 'A', 'B'],
  P: ['L', 'X', 'X', 'A', 'L', 'X', 'X', 'B'],
  F: ['L', 'X', 'X', 'L', 'X', 'F', 'F', 'X', 'B'],
};

/**
 * How far the paper's corner list is rotated relative to the metatile's vertex
 * list, found by lining up the two edge-label sequences.
 *
 * H's supertile is listed starting from its A edge while H's own outline starts
 * seven edges earlier, so H's shift is 7 and the other three are 0. Getting
 * this wrong produces a substitution that looks right for one generation and
 * then tears itself apart at the second, so it is derived here and asserted in
 * the tests rather than written down.
 */
export const CORNER_SHIFT: Record<Metatile, number> = (() => {
  const shifts = {} as Record<Metatile, number>;
  for (const type of METATILES) {
    const tile = METATILE_EDGE_LABELS[type];
    const superTile = SUPERTILE_EDGE_LABELS[type];
    const n = tile.length;
    const found: number[] = [];
    for (let s = 0; s < n; s++) {
      if (superTile.every((label, i) => label === tile[(i + s) % n])) found.push(s);
    }
    if (found.length !== 1) {
      throw new Error(`metatile ${type}: edge labels do not align uniquely (${found.length} ways)`);
    }
    shifts[type] = found[0];
  }
  return shifts;
})();

/* ------------------------------------------------------------------ */
/* The substitution matrix                                             */
/* ------------------------------------------------------------------ */

export type MetatileCounts = Record<Metatile, number>;

/**
 * What one tile of each type becomes, counting an owned half as one half.
 *
 *   H -> 3H + T + 1.5P + 3F
 *   T -> H + 1.5P
 *   P -> 2H + 2P + 2F
 *   F -> 2H + 1.5P + 3F
 *
 * The halves are not a modelling convenience, they are the paper's allocation:
 * a P or F straddles two supertiles and each gets half of it. Rounding them to
 * whole tiles would need a different, global ownership rule and would change
 * the matrix. Counted this way the matrix is exactly the one implied by
 * `SUPERTILE_RULES`, and `substitutionMatrix()` recomputes it from those rules
 * so the two can never drift apart.
 *
 * Characteristic polynomial: lambda(lambda - 1)(lambda^2 - 7*lambda + 1), whose
 * largest root is (7 + 3*sqrt(5))/2 = phi^4.
 */
export const SUBSTITUTION: Record<Metatile, MetatileCounts> = {
  H: { H: 3, T: 1, P: 1.5, F: 3 },
  T: { H: 1, T: 0, P: 1.5, F: 0 },
  P: { H: 2, T: 0, P: 2, F: 2 },
  F: { H: 2, T: 0, P: 1.5, F: 3 },
};

/** Recompute the matrix from `SUPERTILE_RULES`, as a cross-check. */
export function substitutionMatrix(): Record<Metatile, MetatileCounts> {
  const matrix = {} as Record<Metatile, MetatileCounts>;
  for (const parent of METATILES) {
    const row: MetatileCounts = { H: 0, T: 0, P: 0, F: 0 };
    for (const child of SUPERTILE_RULES[parent]) {
      row[child.type] += child.half === 'full' ? 1 : 0.5;
    }
    matrix[parent] = row;
  }
  return matrix;
}

/** Apply one round of substitution to a population of metatiles. */
export function substitute(counts: MetatileCounts): MetatileCounts {
  const next: MetatileCounts = { H: 0, T: 0, P: 0, F: 0 };
  for (const from of METATILES) {
    const produced = SUBSTITUTION[from];
    for (const to of METATILES) next[to] += counts[from] * produced[to];
  }
  return next;
}

export function substituteRepeatedly(counts: MetatileCounts, rounds: number): MetatileCounts {
  let current = counts;
  for (let i = 0; i < rounds; i++) current = substitute(current);
  return current;
}

export function totalMetatiles(counts: MetatileCounts): number {
  return METATILES.reduce((sum, t) => sum + counts[t], 0);
}

function normalise(v: MetatileCounts): MetatileCounts {
  const norm = Math.hypot(v.H, v.T, v.P, v.F);
  return { H: v.H / norm, T: v.T / norm, P: v.P / norm, F: v.F / norm };
}

/**
 * Largest eigenvalue of the substitution matrix, by power iteration on the
 * counts. It is phi^4 = 6.854101966...
 */
export function inflationEigenvalue(iterations = 400): number {
  let v: MetatileCounts = { H: 1, T: 1, P: 1, F: 1 };
  for (let i = 0; i < iterations; i++) v = normalise(substitute(v));
  const next = substitute(v);
  return METATILES.reduce((sum, t) => sum + next[t] * v[t], 0);
}

/**
 * The limiting proportions of the four metatiles: the *left* eigenvector, since
 * a population column vector transforms by the transpose.
 *
 * H : T : P : F = 1 : 1/phi^4 : 0.7082 : 1.1459.
 */
export function limitingProportions(): MetatileCounts {
  let counts: MetatileCounts = { H: 1, T: 1, P: 1, F: 1 };
  for (let i = 0; i < 400; i++) counts = normalise(substitute(counts));
  const total = totalMetatiles(counts);
  return {
    H: counts.H / total,
    T: counts.T / total,
    P: counts.P / total,
    F: counts.F / total,
  };
}

/**
 * The limiting relative areas: the *right* eigenvector, because inflating a
 * tile and cutting it up gives pieces whose areas sum to the eigenvalue times
 * the original.
 *
 * Normalised to H = 1 they come out in closed form as
 *
 *   H : T : P : F  =  1 : (sqrt5 - 1)/4 : sqrt5/3 : (sqrt5 + 1)/4
 *
 * that is T = 1/(2*phi) = 0.309017, P = sqrt5/3 = 0.745356, F = phi/2 =
 * 0.809017, so F/T is exactly phi^2. (Solving M v = phi^4 v by hand gives
 * P/H = (phi^4 - 1)/(phi^4 + 1) = sqrt5/3.)
 *
 * The level-0 metatiles do *not* have these ratios — their areas are
 * 33 : 9 : 16 : 15 in unit triangles. That is not a contradiction and not an
 * error in the extraction: the supertiles are not similar to the metatiles, so
 * the shapes only approach these proportions as the generations go up.
 * `generationAreas` demonstrates the convergence, and that is the real check
 * that couples the counts to the geometry.
 */
export function limitingAreaRatios(): MetatileCounts {
  let areas: MetatileCounts = { H: 1, T: 1, P: 1, F: 1 };
  for (let i = 0; i < 400; i++) {
    const next: MetatileCounts = { H: 0, T: 0, P: 0, F: 0 };
    for (const t of METATILES) {
      next[t] = METATILES.reduce((sum, s) => sum + SUBSTITUTION[t][s] * areas[s], 0);
    }
    areas = normalise(next);
  }
  const scale = areas.H;
  return { H: 1, T: areas.T / scale, P: areas.P / scale, F: areas.F / scale };
}

/**
 * Areas of the four supertiles at each generation, in unit lattice triangles,
 * starting from the measured level-0 outlines.
 *
 * The supertile of a type is the union of its children, so the area vector is
 * exactly the matrix applied to the previous one — no geometry needed beyond
 * the four starting numbers, which come from the outlines. That the sequence
 * converges on `limitingAreaRatios()` is the link between the shapes in
 * `metatiles.ts` and the counts in `SUPERTILE_RULES`.
 */
export function generationAreas(generations: number): MetatileCounts[] {
  const out: MetatileCounts[] = [{ ...METATILE_TRIANGLE_AREA }];
  for (let g = 0; g < generations; g++) {
    const prev = out[out.length - 1];
    const next: MetatileCounts = { H: 0, T: 0, P: 0, F: 0 };
    for (const t of METATILES) {
      next[t] = METATILES.reduce((sum, s) => sum + SUBSTITUTION[t][s] * prev[s], 0);
    }
    out.push(next);
  }
  return out;
}

/**
 * Hats drawn inside each metatile in the paper's figures: H shows four (one of
 * them reflected), T one, P and F two each.
 *
 * Descriptive, not additive — hats on a metatile boundary belong to more than
 * one metatile. Used with `limitingProportions()` they do reproduce the known
 * ratio of unreflected to reflected hats, phi^4, since only H carries a
 * reflected hat: (3H + T + 2P + 2F) / H = phi^4 on the limiting proportions.
 * `substitutionRatios` computes it.
 */
export const HATS_DRAWN_PER_METATILE: MetatileCounts = { H: 4, T: 1, P: 2, F: 2 };

/** Unreflected hats per reflected hat in the limit. Comes out as phi^4. */
export function reflectedHatRatio(): number {
  const p = limitingProportions();
  return (3 * p.H + p.T + 2 * p.P + 2 * p.F) / p.H;
}

/* ------------------------------------------------------------------ */
/* Geometry that can actually be iterated                              */
/* ------------------------------------------------------------------ */

interface Gluing {
  /** Index of the already-placed sibling this child hangs off. */
  anchor: number;
  /** Corner indices, in each tile's *whole* corner array, of a shared edge. */
  mineA: number;
  mineB: number;
  theirsA: number;
  theirsB: number;
}

interface RuleStructure {
  /** Order children must be placed in, so every anchor is placed first. */
  order: number[];
  gluings: (Gluing | null)[];
  /** For each supertile corner, which child and which of its corners it is. */
  cornerMap: { child: number; corner: number }[];
}

let structureCache: Record<Metatile, RuleStructure> | null = null;

/**
 * Work out, once, the combinatorics that do not depend on the generation:
 * which children touch along which edges, and which child corner is which
 * corner of the supertile.
 *
 * Everything here is read off the level-0 placements in `SUPERTILE_RULES`. Two
 * pieces are joined when they share a complete edge, and that shared edge fixes
 * a child's position and rotation completely (two point correspondences make a
 * rigid motion). Since neighbouring supertiles meet along corresponding edges at
 * every level, the same incidences hold at every level, which is what makes
 * this the right thing to keep and the offsets the wrong thing to keep.
 */
function ruleStructures(): Record<Metatile, RuleStructure> {
  if (structureCache) return structureCache;

  const base: Record<Metatile, readonly VPoint[]> = METATILE_OUTLINES;
  const result = {} as Record<Metatile, RuleStructure>;

  for (const parent of METATILES) {
    const children = SUPERTILE_RULES[parent];
    // The whole tile's corners, and the piece the supertile actually owns.
    const whole = children.map((c) =>
      placePoints(base[c.type], c.rotation, c.offset[0], c.offset[1]),
    );
    const piece = children.map((c, i) =>
      halfCornerIndices(c.type, c.half).map((k) => whole[i][k]),
    );

    const indexOf = (pts: VPoint[], p: VPoint) =>
      pts.findIndex((q) => q[0] === p[0] && q[1] === p[1]);

    const link = (i: number, j: number): Gluing | null => {
      const pi = piece[i];
      const pj = piece[j];
      for (let a = 0; a < pi.length; a++) {
        const a2 = (a + 1) % pi.length;
        for (let b = 0; b < pj.length; b++) {
          const b2 = (b + 1) % pj.length;
          // A shared edge appears reversed in the neighbour's outline.
          if (
            pi[a][0] === pj[b2][0] &&
            pi[a][1] === pj[b2][1] &&
            pi[a2][0] === pj[b][0] &&
            pi[a2][1] === pj[b][1]
          ) {
            const mineA = indexOf(whole[i], pi[a]);
            const mineB = indexOf(whole[i], pi[a2]);
            const theirsA = indexOf(whole[j], pi[a]);
            const theirsB = indexOf(whole[j], pi[a2]);
            if (mineA >= 0 && mineB >= 0 && theirsA >= 0 && theirsB >= 0) {
              return { anchor: j, mineA, mineB, theirsA, theirsB };
            }
          }
        }
      }
      return null;
    };

    const gluings: (Gluing | null)[] = new Array(children.length).fill(null);
    const order = [0];
    const placed = new Set([0]);
    for (let q = 0; q < order.length; q++) {
      const j = order[q];
      for (let i = 0; i < children.length; i++) {
        if (placed.has(i)) continue;
        const g = link(i, j);
        if (g) {
          gluings[i] = g;
          placed.add(i);
          order.push(i);
        }
      }
    }
    if (placed.size !== children.length) {
      throw new Error(`supertile ${parent}: children are not edge-connected`);
    }

    const n = SUPERTILE_CORNERS[parent].length;
    const shift = CORNER_SHIFT[parent];
    const cornerMap: { child: number; corner: number }[] = [];
    for (let i = 0; i < n; i++) {
      const target = SUPERTILE_CORNERS[parent][(((i - shift) % n) + n) % n];
      let hit: { child: number; corner: number } | null = null;
      for (let c = 0; c < children.length && !hit; c++) {
        const k = indexOf(whole[c], target);
        if (k >= 0) hit = { child: c, corner: k };
      }
      if (!hit) throw new Error(`supertile ${parent}: corner ${i} is not a child corner`);
      cornerMap.push(hit);
    }

    result[parent] = { order, gluings, cornerMap };
  }

  structureCache = result;
  return result;
}

/** The rigid motion taking p1 to q1 and p2 to q2, or null if none exists. */
function matchTwo(
  p1: VPoint,
  p2: VPoint,
  q1: VPoint,
  q2: VPoint,
): { rotation: Rotation; a: number; b: number } | null {
  const dp: VPoint = [p2[0] - p1[0], p2[1] - p1[1]];
  const dq: VPoint = [q2[0] - q1[0], q2[1] - q1[1]];
  for (let r = 0; r < 6; r++) {
    const v = rotateV(r as Rotation, dp);
    if (v[0] === dq[0] && v[1] === dq[1]) {
      const s = rotateV(r as Rotation, p1);
      return { rotation: r as Rotation, a: q1[0] - s[0], b: q1[1] - s[1] };
    }
  }
  return null;
}

/**
 * The geometry of every generation up to `levels`.
 *
 * `corners[k][type]` are the corners of a level-k tile in its own frame, and
 * `transforms[k][type]` places level-k children inside a level-(k+1) tile of
 * that type. Both stay on the integer lattice: a child's translation is always
 * a lattice corner minus a rotated lattice corner.
 */
export interface SubstitutionGeometry {
  corners: Record<Metatile, VPoint[]>[];
  transforms: Record<Metatile, PlacedMetatile[]>[];
}

export function buildGeometry(levels: number): SubstitutionGeometry {
  const structures = ruleStructures();
  const corners: Record<Metatile, VPoint[]>[] = [
    {
      H: [...METATILE_OUTLINES.H],
      T: [...METATILE_OUTLINES.T],
      P: [...METATILE_OUTLINES.P],
      F: [...METATILE_OUTLINES.F],
    },
  ];
  const transforms: Record<Metatile, PlacedMetatile[]>[] = [];

  for (let k = 0; k < levels; k++) {
    const level = corners[k];
    const step = {} as Record<Metatile, PlacedMetatile[]>;

    for (const parent of METATILES) {
      const children = SUPERTILE_RULES[parent];
      const { order, gluings } = structures[parent];
      const placed: PlacedMetatile[] = new Array(children.length);
      placed[0] = {
        type: children[0].type,
        half: children[0].half,
        rotation: 0,
        a: 0,
        b: 0,
      };
      for (const i of order.slice(1)) {
        const child = children[i];
        const g = gluings[i]!;
        const anchor = placed[g.anchor];
        const anchorCorners = placePoints(
          level[anchor.type],
          anchor.rotation,
          anchor.a,
          anchor.b,
        );
        const m = matchTwo(
          level[child.type][g.mineA],
          level[child.type][g.mineB],
          anchorCorners[g.theirsA],
          anchorCorners[g.theirsB],
        );
        if (!m) {
          throw new Error(
            `supertile ${parent}: child ${i} cannot be placed at level ${k} — ` +
              'the shared edge changed length, so the extraction is wrong',
          );
        }
        placed[i] = { type: child.type, half: child.half, ...m };
      }
      step[parent] = placed;
    }

    transforms.push(step);

    const next = {} as Record<Metatile, VPoint[]>;
    for (const parent of METATILES) {
      next[parent] = structures[parent].cornerMap.map(({ child, corner }) => {
        const placement = step[parent][child];
        return placePoints(
          corners[k][placement.type],
          placement.rotation,
          placement.a,
          placement.b,
        )[corner];
      });
    }
    corners.push(next);
  }

  return { corners, transforms };
}

/* ------------------------------------------------------------------ */
/* Patches                                                             */
/* ------------------------------------------------------------------ */

/** Pack a placement into one safe integer, for deduplication. */
function packed(tile: PlacedMetatile): number {
  const typeIndex = tile.type === 'H' ? 0 : tile.type === 'T' ? 1 : tile.type === 'P' ? 2 : 3;
  return ((tile.a + 0x100000) * 0x200000 + (tile.b + 0x100000)) * 24 + typeIndex * 6 + tile.rotation;
}

/**
 * One round of geometric substitution: level-`level` tiles in, level-(level-1)
 * tiles out.
 *
 * `level` says which generation the input tiles are, because the child offsets
 * differ from one generation to the next. Pass the geometry in if you are
 * iterating, so it is not rebuilt each time.
 *
 * Where a supertile owns only half of a P or F, the whole tile is emitted: the
 * other half belongs to a neighbour that is not in this patch, and dropping it
 * would eat holes into the boundary. Two neighbours that both emit the same
 * tile produce identical placements, so a single deduplication pass is enough
 * and the result has no overlaps at all.
 */
export function substituteGeometrically(
  tiles: readonly PlacedMetatile[],
  level: number,
  geometry?: SubstitutionGeometry,
): PlacedMetatile[] {
  if (level < 1) throw new Error('substituteGeometrically needs a level of at least 1');
  const geo = geometry ?? buildGeometry(level);
  const step = geo.transforms[level - 1];
  if (!step) throw new Error(`geometry was not built up to level ${level}`);

  const seen = new Set<number>();
  const out: PlacedMetatile[] = [];
  for (const parent of tiles) {
    const m = ROTATIONS[parent.rotation];
    for (const child of step[parent.type]) {
      const tile: PlacedMetatile = {
        type: child.type,
        rotation: ((parent.rotation + child.rotation) % 6) as Rotation,
        a: m[0] * child.a + m[1] * child.b + parent.a,
        b: m[2] * child.a + m[3] * child.b + parent.b,
      };
      const key = packed(tile);
      if (!seen.has(key)) {
        seen.add(key);
        out.push(tile);
      }
    }
  }
  return out;
}

/**
 * A patch of level-0 metatiles, grown from one supertile of type `seed`.
 *
 * `generations` is how many times the substitution is unwound, so the tile
 * count grows by roughly phi^4 each time: 13 tiles at generation 1 from an H,
 * about 35,000 at generation 5, about 1.6 million at generation 7.
 */
export function metatilePatch(seed: Metatile, generations: number): PlacedMetatile[] {
  if (generations < 0) throw new Error('generations must be non-negative');
  const geometry = buildGeometry(generations);
  let tiles: PlacedMetatile[] = [{ type: seed, rotation: 0, a: 0, b: 0 }];
  for (let level = generations; level >= 1; level--) {
    tiles = substituteGeometrically(tiles, level, geometry);
  }
  return tiles;
}

/** Counts by type, for checking a patch against the substitution matrix. */
export function countByType(tiles: readonly PlacedMetatile[]): MetatileCounts {
  const counts: MetatileCounts = { H: 0, T: 0, P: 0, F: 0 };
  for (const tile of tiles) counts[tile.type]++;
  return counts;
}
