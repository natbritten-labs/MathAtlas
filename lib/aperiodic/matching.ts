/**
 * Matching rules: decorate the edges and let the decoration do the work.
 *
 * Two unrelated constructions live here, because the lesson they serve is one
 * idea seen twice.
 *
 * **Wang tiles.** Squares with a colour on each side, placed without rotation,
 * meeting only along sides of the same colour. Hao Wang introduced them in 1961
 * and conjectured that any set able to tile the plane could also tile it
 * periodically; Robert Berger disproved that in 1964 with a set of 20,426, and
 * the record has since come down to 11 (Jeandel and Rao, 2015, who also proved
 * that no set of 10 works). Searching a genuinely aperiodic set is far past what
 * a page can do live, so the three sets below are small ones with properties
 * that *can* be established by exhaustive search, and the tests establish them:
 * one whose tilings are forced and periodic, one with many tilings, and one that
 * cannot fill a three by three box at all.
 *
 * **The metatile edge labels.** The hat paper decorates the H, T, P and F
 * outlines with five classes of edge — A, B, X, F and L, drawn in five colours.
 * `edgeCensus` walks a patch and tabulates which label meets which along every
 * shared segment. The answer is that a label only ever meets its own kind, at
 * every one of the thousands of internal segments in a patch, with no exceptions
 * — which is what makes the decoration a matching rule rather than an
 * annotation.
 */

import {
  METATILE_EDGE_LABELS,
  METATILE_OUTLINES,
  placePoints,
  type EdgeLabel,
  type Rotation,
} from './metatiles';
import { TYPE_BY_INDEX, type TilingPatch } from './hierarchy';

/* ------------------------------------------------------------------ */
/* Wang tiles                                                          */
/* ------------------------------------------------------------------ */

/** A Wang tile: one colour per side, and it may never be rotated. */
export interface WangTile {
  north: number;
  east: number;
  south: number;
  west: number;
}

interface WangSet {
  name: string;
  tiles: WangTile[];
  note: string;
}

const tile = (north: number, east: number, south: number, west: number): WangTile => ({
  north,
  east,
  south,
  west,
});

/**
 * Three sets whose behaviour is settled by exhaustive search, not by reputation.
 *
 * `stripes` has exactly two tilings of any square box — pick the first tile and
 * everything else is forced, and the result repeats with period two vertically.
 * `free` has two to the power of the height: every row is uniform and every row
 * is an independent choice, so the constraint barely constrains. `dead-end`
 * fills a two by two box in exactly one way and a three by three in none, which
 * is what it looks like when matching rules make a shape impossible rather than
 * merely awkward.
 */
export const WANG_SETS: Record<string, WangSet> = {
  stripes: {
    name: 'Forced',
    tiles: [tile(0, 0, 1, 0), tile(1, 1, 0, 1)],
    note:
      'Choose the first tile and every other tile in the box is determined. Two tilings of any size — one per choice — and both repeat with period two going up.',
  },
  free: {
    name: 'Loose',
    tiles: [tile(0, 0, 0, 0), tile(0, 1, 0, 1)],
    note:
      'Every row must be uniform, but which tile a row uses is free. A box of height h has 2^h tilings, so the rule constrains without deciding anything.',
  },
  'dead-end': {
    name: 'Impossible',
    tiles: [tile(0, 0, 0, 1), tile(0, 0, 0, 2), tile(0, 1, 0, 2)],
    note:
      'Fits a two by two box in exactly one way and a three by three in none. Matching rules can rule a region out entirely, which is the property Berger turned into a proof.',
  },
};

interface WangFill {
  /** Tile index per cell in row-major order; -1 where the search gave up. */
  grid: number[];
  complete: boolean;
  /** Cells filled before the search stopped, counting retries once each. */
  placements: number;
  backtracks: number;
}

/**
 * Fill a box by backtracking, row by row.
 *
 * The boundary is unconstrained: a tile on the left edge may show any colour to
 * the west. That is the usual convention for asking whether a patch is
 * *extendable*, and it is the one the counts in `WANG_SETS` are stated under.
 */
export function fillWangBox(
  tiles: readonly WangTile[],
  width: number,
  height: number,
): WangFill {
  const cells = width * height;
  const grid = new Array<number>(cells).fill(-1);
  let placements = 0;
  let backtracks = 0;

  const fits = (position: number, index: number): boolean => {
    const row = Math.floor(position / width);
    const column = position % width;
    if (column > 0 && tiles[grid[position - 1]].east !== tiles[index].west) return false;
    if (row > 0 && tiles[grid[position - width]].south !== tiles[index].north) return false;
    return true;
  };

  const search = (position: number): boolean => {
    if (position === cells) return true;
    for (let index = 0; index < tiles.length; index++) {
      if (!fits(position, index)) continue;
      grid[position] = index;
      placements++;
      if (search(position + 1)) return true;
      grid[position] = -1;
      backtracks++;
    }
    return false;
  };

  const complete = tiles.length > 0 && search(0);
  return { grid, complete, placements, backtracks };
}

/** How many distinct fillings a box has. Exhaustive, so keep the box small. */
export function countWangFillings(
  tiles: readonly WangTile[],
  width: number,
  height: number,
  limit = 100000,
): number {
  const cells = width * height;
  const grid = new Array<number>(cells).fill(-1);
  let found = 0;

  const search = (position: number): void => {
    if (found >= limit) return;
    if (position === cells) {
      found++;
      return;
    }
    const row = Math.floor(position / width);
    const column = position % width;
    for (let index = 0; index < tiles.length; index++) {
      if (column > 0 && tiles[grid[position - 1]].east !== tiles[index].west) continue;
      if (row > 0 && tiles[grid[position - width]].south !== tiles[index].north) continue;
      grid[position] = index;
      search(position + 1);
      grid[position] = -1;
    }
  };

  search(0);
  return found;
}

/* ------------------------------------------------------------------ */
/* The metatile edge labels                                            */
/* ------------------------------------------------------------------ */

interface EdgeCensus {
  /** Unit segments with a tile on both sides, counted once each. */
  internal: number;
  /** Unit segments on the rim of the patch. */
  boundary: number;
  /** How often each unordered pair of labels meets, largest first. */
  pairs: { labels: [EdgeLabel, EdgeLabel]; count: number }[];
  /** Internal segments whose two sides carry different labels. */
  mismatched: number;
}

const SEGMENT_HALF = 4096;
const SEGMENT_SPAN = 8192;

function segmentKey(a: number, b: number, c: number, d: number): number {
  return (
    (((a + SEGMENT_HALF) * SEGMENT_SPAN + (b + SEGMENT_HALF)) * SEGMENT_SPAN +
      (c + SEGMENT_HALF)) *
      SEGMENT_SPAN +
    (d + SEGMENT_HALF)
  );
}

/**
 * Which edge labels meet which, over every shared segment of a patch.
 *
 * A metatile edge may span several unit lattice steps, and two neighbouring
 * tiles need not split their common side the same way, so the census is taken
 * one unit step at a time. A step interior to the patch is walked once in each
 * direction by the two tiles that share it; matching the two directed copies is
 * what pairs the labels up.
 */
export function edgeCensus(patch: TilingPatch): EdgeCensus {
  const data = patch.levels[0];
  const labelled = new Map<number, EdgeLabel>();

  for (let i = 0; i < data.count; i++) {
    const type = TYPE_BY_INDEX[data.type[i]];
    const points = placePoints(
      METATILE_OUTLINES[type],
      data.rotation[i] as Rotation,
      data.a[i],
      data.b[i],
    );
    const labels = METATILE_EDGE_LABELS[type];
    for (let k = 0; k < points.length; k++) {
      const p = points[k];
      const q = points[(k + 1) % points.length];
      const da = q[0] - p[0];
      const db = q[1] - p[1];
      const steps = Math.max(Math.abs(da), Math.abs(db), Math.abs(da + db));
      if (steps === 0) continue;
      const sa = da / steps;
      const sb = db / steps;
      for (let s = 0; s < steps; s++) {
        labelled.set(
          segmentKey(p[0] + sa * s, p[1] + sb * s, p[0] + sa * (s + 1), p[1] + sb * (s + 1)),
          labels[k],
        );
      }
    }
  }

  const counts = new Map<string, number>();
  let internal = 0;
  let boundary = 0;
  let mismatched = 0;
  const seen = new Set<number>();

  for (const [key, label] of labelled) {
    if (seen.has(key)) continue;
    // Recover the endpoints so the reversed segment can be looked up.
    let rest = key;
    const d = (rest % SEGMENT_SPAN) - SEGMENT_HALF;
    rest = (rest - (d + SEGMENT_HALF)) / SEGMENT_SPAN;
    const c = (rest % SEGMENT_SPAN) - SEGMENT_HALF;
    rest = (rest - (c + SEGMENT_HALF)) / SEGMENT_SPAN;
    const b = (rest % SEGMENT_SPAN) - SEGMENT_HALF;
    rest = (rest - (b + SEGMENT_HALF)) / SEGMENT_SPAN;
    const a = rest - SEGMENT_HALF;

    const reverseKey = segmentKey(c, d, a, b);
    const other = labelled.get(reverseKey);
    if (other === undefined) {
      boundary++;
      continue;
    }
    seen.add(key);
    seen.add(reverseKey);
    internal++;
    if (other !== label) mismatched++;
    const pair = [label, other].sort().join('-');
    counts.set(pair, (counts.get(pair) ?? 0) + 1);
  }

  const pairs = Array.from(counts.entries())
    .map(([text, count]) => {
      const [first, second] = text.split('-') as [EdgeLabel, EdgeLabel];
      return { labels: [first, second] as [EdgeLabel, EdgeLabel], count };
    })
    .sort((x, y) => y.count - x.count);

  return { internal, boundary, pairs, mismatched };
}
