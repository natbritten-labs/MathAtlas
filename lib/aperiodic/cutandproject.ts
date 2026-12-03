/**
 * Cut and project: quasiperiodic order as the shadow of a periodic lattice.
 *
 * Take a lattice, take a line (or plane) through it at an irrational angle, keep
 * the lattice points within a strip around it, and project them down. Nothing in
 * that recipe is aperiodic — the lattice is as periodic as anything gets — and
 * yet the shadow never repeats, because a repeat would need the irrational slope
 * to be rational.
 *
 * Two constructions live here.
 *
 * **The Fibonacci chain**, one dimension out of two. Exact, small, and the place
 * to see the mechanism: the accepted points form a staircase in the lattice, and
 * because the strip is exactly one unit cell wide the staircase steps right or up
 * and never both, so the projection is a sequence of two interval lengths. With
 * slope 1/phi those lengths are in the ratio phi and so are their counts. The
 * word is Sturmian — it has exactly n + 1 distinct factors of each length n —
 * and that is a proof of aperiodicity, since an eventually periodic word has
 * bounded factor complexity.
 *
 * **The pentagrid**, giving Penrose rhombi. This is de Bruijn's dual method:
 * five families of parallel lines at 72 degrees to each other, one rhomb per
 * intersection. It is the two-dimensional face of the same idea — de Bruijn
 * showed the pentagrid tilings are exactly the ones the five-dimensional cut and
 * project produces — and this file does not take that on faith either. Every
 * vertex it emits carries the integer 5-vector it came from, and
 * `perpendicularSpread` checks that the perpendicular projections of those
 * vectors stay inside a bounded window, which is the cut-and-project condition
 * itself.
 */

import type { Point } from './hat';
import type { Rhomb, RhombKind } from './penrose';

export const PHI = (1 + Math.sqrt(5)) / 2;

/* ------------------------------------------------------------------ */
/* One dimension out of two: the Fibonacci chain                       */
/* ------------------------------------------------------------------ */

type Letter = 'L' | 'S';

interface ChainStep {
  /** The lattice point, as integer coordinates. */
  i: number;
  j: number;
  /** Position along the line. */
  parallel: number;
  /** Distance across the strip; always inside the window. */
  perpendicular: number;
}

interface FibonacciChain {
  /** The line's slope. Irrational, or the result is periodic. */
  slope: number;
  /** Width of the strip, which is the unit cell's shadow in the perpendicular. */
  window: number;
  /** Accepted lattice points, in order along the line. */
  points: ChainStep[];
  /** One letter per gap: L for a step along i, S for a step along j. */
  word: Letter[];
  /** The two interval lengths. Their ratio is 1/slope. */
  long: number;
  short: number;
}

/**
 * The cut-and-project chain for a given slope.
 *
 * The strip is one unit cell wide in the perpendicular direction, which is the
 * choice that makes the projection a *tiling* of the line by two intervals: any
 * narrower and there would be gaps, any wider and points would project on top of
 * each other. At that width exactly one of the two neighbours of an accepted
 * point is itself accepted, so the walk below is forced, not searched.
 */
export function cutAndProjectLine(
  count: number,
  slope = 1 / PHI,
  offset = 0.5,
): FibonacciChain {
  if (!(count > 0)) throw new Error('count must be positive');
  if (!(slope > 0)) throw new Error('slope must be positive');
  const norm = Math.hypot(1, slope);
  const window = (1 + slope) / norm;
  const long = 1 / norm;
  const short = slope / norm;

  // perpendicular(i, j) = (j - slope * i) / norm, measured from the strip's edge.
  let start = offset * window;
  if (!(start >= 0 && start < window)) start = window / 2;

  const points: ChainStep[] = [];
  const word: Letter[] = [];
  let i = 0;
  let j = 0;
  let perpendicular = start;
  points.push({ i, j, parallel: 0, perpendicular });

  for (let step = 0; step < count; step++) {
    // Stepping along i lowers the perpendicular coordinate by `short`; stepping
    // along j raises it by `long`. Exactly one keeps it inside [0, window).
    if (perpendicular - short >= 0) {
      i++;
      perpendicular -= short;
      word.push('L');
    } else {
      j++;
      perpendicular += long;
      word.push('S');
    }
    points.push({
      i,
      j,
      parallel: (i + j * slope) / norm,
      perpendicular,
    });
  }

  return { slope, window, points, word, long, short };
}

/** Counts of the two letters. */
export function countLetters(word: readonly Letter[]): { L: number; S: number } {
  let L = 0;
  for (const letter of word) if (letter === 'L') L++;
  return { L, S: word.length - L };
}

/**
 * The Fibonacci word by substitution: L -> LS, S -> L.
 *
 * The same sequence the projection produces, arrived at from the other
 * direction. The two agreeing is the link between "slice a lattice" and
 * "substitute forever".
 */
export function fibonacciWord(iterations: number): Letter[] {
  let word: Letter[] = ['L'];
  for (let step = 0; step < iterations; step++) {
    const next: Letter[] = [];
    for (const letter of word) {
      if (letter === 'L') next.push('L', 'S');
      else next.push('L');
    }
    word = next;
  }
  return word;
}

/**
 * Distinct factors (contiguous subwords) of each length up to `maxLength`.
 *
 * For a Sturmian word this is exactly n + 1, and that single fact rules out
 * periodicity: a word with period p has at most p distinct factors of every
 * length, so complexity n + 1 growing without bound cannot be periodic — not
 * even eventually.
 *
 * The count is only correct for lengths well short of the sample, so the caller
 * has to supply a word much longer than `maxLength`.
 */
export function factorComplexity(word: readonly Letter[], maxLength: number): number[] {
  const out: number[] = [];
  for (let n = 1; n <= maxLength; n++) {
    const seen = new Set<string>();
    for (let i = 0; i + n <= word.length; i++) seen.add(word.slice(i, i + n).join(''));
    out.push(seen.size);
  }
  return out;
}

/**
 * The smallest period the word has, or null if it has none at or below `limit`.
 *
 * A direct finite statement to sit next to the complexity argument: nothing this
 * short repeats, whatever the general theory says.
 */
export function smallestPeriod(word: readonly Letter[], limit: number): number | null {
  for (let period = 1; period <= limit; period++) {
    let periodic = true;
    for (let i = 0; i + period < word.length && periodic; i++) {
      if (word[i] !== word[i + period]) periodic = false;
    }
    if (periodic) return period;
  }
  return null;
}

/**
 * Lattice points near the line, with a flag for whether the strip accepts them.
 *
 * For drawing the construction rather than for computing with it.
 */
export function stripSample(
  range: number,
  slope = 1 / PHI,
  offset = 0.5,
): { i: number; j: number; parallel: number; perpendicular: number; accepted: boolean }[] {
  const norm = Math.hypot(1, slope);
  const window = (1 + slope) / norm;
  const start = offset >= 0 && offset < 1 ? offset * window : window / 2;
  const out: { i: number; j: number; parallel: number; perpendicular: number; accepted: boolean }[] =
    [];
  for (let i = 0; i <= range; i++) {
    for (let j = 0; j <= range; j++) {
      const perpendicular = (j - slope * i) / norm + start;
      out.push({
        i,
        j,
        parallel: (i + j * slope) / norm,
        perpendicular,
        accepted: perpendicular >= 0 && perpendicular < window,
      });
    }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Two dimensions out of five: the pentagrid                           */
/* ------------------------------------------------------------------ */

/** The five directions, 72 degrees apart. */
export const PENTA_DIRECTIONS: readonly Point[] = Array.from({ length: 5 }, (_, k) => ({
  x: Math.cos((2 * Math.PI * k) / 5),
  y: Math.sin((2 * Math.PI * k) / 5),
}));

/**
 * Offsets for the five line families.
 *
 * They must sum to zero for the result to be a Penrose tiling, and they must
 * avoid the values that put three lines through one point — de Bruijn's
 * "singular" grids, where a triple crossing dualises to a hexagon rather than
 * rhombs, so the dual is not a rhomb tiling. These are a generic choice summing
 * to zero.
 */
export const DEFAULT_PENTA_OFFSETS: readonly number[] = [0.2, 0.15, -0.1, -0.05, -0.2];

/** A rhomb together with the integer 5-vector its corner came from. */
interface PentagridRhomb extends Rhomb {
  /** Which two line families crossed. */
  families: [number, number];
  /** The 5-vector of the rhomb's base corner. */
  lattice: [number, number, number, number, number];
}

/**
 * De Bruijn's dual construction of a Penrose rhomb tiling.
 *
 * Family k is the set of lines { z : z . e_k + offset_k = integer }. Every
 * crossing of a line from family j with one from family k becomes a rhomb, whose
 * corners are the four ways of rounding the crossing point's five coordinates
 * up or down in those two families. The rhomb spanned by e_j and e_k has the
 * angle between them, so |j - k| = 1 or 4 gives one shape and 2 or 3 the other;
 * which is which the tests measure rather than assume.
 */
export function pentagridTiling(
  lines = 6,
  offsets: readonly number[] = DEFAULT_PENTA_OFFSETS,
): PentagridRhomb[] {
  if (offsets.length !== 5) throw new Error('the pentagrid needs five offsets');
  const e = PENTA_DIRECTIONS;
  const out: PentagridRhomb[] = [];

  for (let j = 0; j < 5; j++) {
    for (let k = j + 1; k < 5; k++) {
      const determinant = e[j].x * e[k].y - e[k].x * e[j].y;
      for (let r = -lines; r <= lines; r++) {
        for (let s = -lines; s <= lines; s++) {
          // z . e_j = r - offset_j and z . e_k = s - offset_k
          const rhs1 = r - offsets[j];
          const rhs2 = s - offsets[k];
          const z: Point = {
            x: (rhs1 * e[k].y - rhs2 * e[j].y) / determinant,
            y: (rhs2 * e[j].x - rhs1 * e[k].x) / determinant,
          };
          const lattice: [number, number, number, number, number] = [0, 0, 0, 0, 0];
          for (let m = 0; m < 5; m++) {
            lattice[m] =
              m === j ? r : m === k ? s : Math.ceil(z.x * e[m].x + z.y * e[m].y + offsets[m]);
          }
          const corner = latticeToPoint(lattice);
          const alongJ = e[j];
          const alongK = e[k];
          const gap = Math.abs(j - k);
          const kind: RhombKind = gap === 1 || gap === 4 ? 'fat' : 'thin';
          out.push({
            kind,
            vertices: [
              corner,
              { x: corner.x + alongJ.x, y: corner.y + alongJ.y },
              { x: corner.x + alongJ.x + alongK.x, y: corner.y + alongJ.y + alongK.y },
              { x: corner.x + alongK.x, y: corner.y + alongK.y },
            ],
            families: [j, k],
            lattice,
          });
        }
      }
    }
  }
  return out;
}

/** Where an integer 5-vector lands in the plane. */
function latticeToPoint(lattice: readonly number[]): Point {
  let x = 0;
  let y = 0;
  for (let m = 0; m < 5; m++) {
    x += lattice[m] * PENTA_DIRECTIONS[m].x;
    y += lattice[m] * PENTA_DIRECTIONS[m].y;
  }
  return { x, y };
}

/**
 * The perpendicular-space image of an integer 5-vector.
 *
 * The five-dimensional lattice splits into the plane the tiling lives in and a
 * complementary space; this is the part of the second, the "internal" shadow
 * that the acceptance window bounds. Using the doubled angles is what makes it
 * the complement: sum over m of cos(4 pi m / 5) k_m and the sine likewise.
 */
export function perpendicular(lattice: readonly number[]): Point {
  let x = 0;
  let y = 0;
  for (let m = 0; m < 5; m++) {
    x += lattice[m] * Math.cos((4 * Math.PI * m) / 5);
    y += lattice[m] * Math.sin((4 * Math.PI * m) / 5);
  }
  return { x, y };
}

/**
 * How far the perpendicular images of a tiling's lattice vectors stray.
 *
 * A cut-and-project set is exactly one whose perpendicular images are confined
 * to a bounded window, so this being small and not growing with the patch is the
 * statement that the pentagrid is a cut and project.
 */
export function perpendicularSpread(rhombi: readonly PentagridRhomb[]): {
  maxRadius: number;
  sums: number[];
} {
  let maxRadius = 0;
  const sums = new Set<number>();
  for (const rhomb of rhombi) {
    const p = perpendicular(rhomb.lattice);
    maxRadius = Math.max(maxRadius, Math.hypot(p.x, p.y));
    sums.add(rhomb.lattice.reduce((total, value) => total + value, 0));
  }
  return { maxRadius, sums: Array.from(sums).sort((a, b) => a - b) };
}

/** Keep the rhombi whose corners all lie within a radius of the origin. */
export function withinRadius<T extends Rhomb>(rhombi: readonly T[], radius: number): T[] {
  return rhombi.filter((rhomb) =>
    rhomb.vertices.every((p) => Math.hypot(p.x, p.y) <= radius),
  );
}

/**
 * Total interior angle at each vertex of a patch, in degrees.
 *
 * Every interior vertex of a tiling gets exactly 360. Vertices on the rim get
 * less. Nothing gets more, unless tiles overlap — which is what this is for.
 */
export function vertexAngleSums(
  rhombi: readonly Rhomb[],
  quantum = 1e-7,
): Map<string, number> {
  const sums = new Map<string, number>();
  for (const rhomb of rhombi) {
    const v = rhomb.vertices;
    for (let i = 0; i < 4; i++) {
      const p = v[i];
      const before = v[(i + 3) % 4];
      const after = v[(i + 1) % 4];
      const ax = before.x - p.x;
      const ay = before.y - p.y;
      const bx = after.x - p.x;
      const by = after.y - p.y;
      const cos = (ax * bx + ay * by) / (Math.hypot(ax, ay) * Math.hypot(bx, by));
      const angle = (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
      const key = `${Math.round(p.x / quantum)},${Math.round(p.y / quantum)}`;
      sums.set(key, (sums.get(key) ?? 0) + angle);
    }
  }
  return sums;
}
