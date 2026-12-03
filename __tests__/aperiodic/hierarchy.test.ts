import { describe, expect, it } from 'vitest';

import { centroid, type Point } from '@/lib/aperiodic/hat';
import {
  METATILES,
  METATILE_OUTLINES,
  placePoints,
  toCartesian,
  type Metatile,
  type Rotation,
} from '@/lib/aperiodic/metatiles';
import {
  TYPE_BY_INDEX,
  TYPE_INDEX,
  ancestry,
  buildPatch,
  descendantRange,
  linkAt,
  locate,
  loopArea,
  outlineTiles,
  signedLoopArea,
  supertileOutline,
  tileBounds,
  tilePolygon,
  tileRunArea,
  visitLevel,
  visitTiles,
  type Bounds,
  type TilingPatch,
} from '@/lib/aperiodic/hierarchy';
import { SUPERTILE_CORNERS, metatilePatch } from '@/lib/aperiodic/substitution';

const SQRT3_OVER_2 = Math.sqrt(3) / 2;

function anchorOf(patch: TilingPatch, level: number, index: number): Point {
  const data = patch.levels[level];
  return { x: data.a[index] * SQRT3_OVER_2, y: data.a[index] * 0.5 + data.b[index] };
}

/** A point guaranteed inside a tile: the centroid of one of its lattice triangles. */
function interiorPoint(type: Metatile, rotation: Rotation, a: number, b: number): Point {
  const outline = placePoints(METATILE_OUTLINES[type], rotation, a, b);
  // The first three vertices of a metatile outline never repeat, and the tile is
  // a union of lattice triangles, so nudging from a vertex towards the centroid
  // lands inside.
  const middle = centroid(outline.map(toCartesian));
  return middle;
}

describe('building the hierarchy', () => {
  it('has the same tiles at level 0 as metatilePatch, deduplicated', () => {
    for (const seed of METATILES) {
      for (const generations of [0, 1, 2, 3, 4]) {
        const patch = buildPatch(seed, generations);
        const reference = metatilePatch(seed, generations);
        expect(patch.tileCount).toBe(reference.length);
        const mine = new Set<string>();
        const data = patch.levels[0];
        for (let i = 0; i < data.count; i++) {
          mine.add(`${TYPE_BY_INDEX[data.type[i]]}${data.rotation[i]},${data.a[i]},${data.b[i]}`);
        }
        const theirs = new Set(reference.map((t) => `${t.type}${t.rotation},${t.a},${t.b}`));
        expect(mine).toEqual(theirs);
      }
    }
  });

  it('has the level sizes the substitution predicts', () => {
    // Each level is the previous one substituted once, so these are the same
    // numbers metatilePatch produces at each smaller generation.
    const patch = buildPatch('H', 5);
    expect(patch.levels.map((level) => level.count)).toEqual([35317, 5104, 727, 100, 13, 1]);
    // levels[0] is the finest, so level k is the patch after generations - k
    // rounds of substitution.
    patch.levels.forEach((level, k) => {
      expect(level.count).toBe(metatilePatch('H', patch.generations - k).length);
    });
  });

  it('gives every tile exactly one parent, and children in one run', () => {
    const patch = buildPatch('H', 4);
    for (let level = patch.generations; level >= 1; level--) {
      const above = patch.levels[level];
      const below = patch.levels[level - 1];
      expect(above.childStart[0]).toBe(0);
      expect(above.childStart[above.count]).toBe(below.count);
      for (let i = 0; i < above.count; i++) {
        expect(above.childStart[i + 1]).toBeGreaterThanOrEqual(above.childStart[i]);
        for (let c = above.childStart[i]; c < above.childStart[i + 1]; c++) {
          expect(below.parent[c]).toBe(i);
        }
      }
    }
    expect(patch.levels[patch.generations].parent[0]).toBe(-1);
  });

  it('makes the descendants of any tile a single interval', () => {
    const patch = buildPatch('H', 4);
    for (let level = 1; level <= patch.generations; level++) {
      const data = patch.levels[level];
      let covered = 0;
      for (let i = 0; i < data.count; i++) {
        const { start, end } = descendantRange(patch, level, i);
        expect(end).toBeGreaterThanOrEqual(start);
        covered += end - start;
        for (let leaf = start; leaf < end; leaf++) {
          expect(ancestry(patch, leaf)[level].index).toBe(i);
        }
      }
      expect(covered).toBe(patch.tileCount);
    }
  });

  it('walks the chain from a tile to the seed', () => {
    const patch = buildPatch('H', 4);
    const chain = ancestry(patch, 1234);
    expect(chain).toHaveLength(5);
    chain.forEach((link, level) => expect(link.level).toBe(level));
    expect(chain[chain.length - 1].index).toBe(0);
    expect(chain[chain.length - 1].type).toBe('H');
    for (let level = 0; level < chain.length - 1; level++) {
      const parent = patch.levels[level].parent[chain[level].index];
      expect(parent).toBe(chain[level + 1].index);
      const above = patch.levels[level + 1];
      expect(chain[level].index).toBeGreaterThanOrEqual(above.childStart[parent]);
      expect(chain[level].index).toBeLessThan(above.childStart[parent + 1]);
    }
  });
});

describe('extents and culling', () => {
  const patch = buildPatch('H', 4);

  const containsBox = (outer: Bounds, inner: Bounds) =>
    inner.minX >= outer.minX - 1e-9 &&
    inner.maxX <= outer.maxX + 1e-9 &&
    inner.minY >= outer.minY - 1e-9 &&
    inner.maxY <= outer.maxY + 1e-9;

  it('bounds every tile by its own extent', () => {
    const data = patch.levels[0];
    for (let i = 0; i < data.count; i += 7) {
      const polygon = tilePolygon(data.type[i], data.rotation[i], data.a[i], data.b[i]);
      const box = patch.extent(0, data.type[i], data.rotation[i]);
      const anchor = anchorOf(patch, 0, i);
      for (const p of polygon) {
        expect(p.x).toBeGreaterThanOrEqual(box.minX + anchor.x - 1e-9);
        expect(p.x).toBeLessThanOrEqual(box.maxX + anchor.x + 1e-9);
        expect(p.y).toBeGreaterThanOrEqual(box.minY + anchor.y - 1e-9);
        expect(p.y).toBeLessThanOrEqual(box.maxY + anchor.y + 1e-9);
      }
    }
  });

  it('bounds every subtree by its ancestor’s extent, which is what makes culling safe', () => {
    // Deduplication only ever removes tiles from a subtree, so the extent
    // computed before deduplication stays a valid bound.
    for (const level of [1, 2, 3]) {
      const data = patch.levels[level];
      for (let i = 0; i < data.count; i += 3) {
        const box = patch.extent(level, data.type[i], data.rotation[i]);
        const anchor = anchorOf(patch, level, i);
        const shifted = {
          minX: box.minX + anchor.x,
          maxX: box.maxX + anchor.x,
          minY: box.minY + anchor.y,
          maxY: box.maxY + anchor.y,
        };
        const { start, end } = descendantRange(patch, level, i);
        for (let leaf = start; leaf < end; leaf++) {
          const leafBox = patch.extent(0, patch.levels[0].type[leaf], patch.levels[0].rotation[leaf]);
          const leafAnchor = anchorOf(patch, 0, leaf);
          expect(
            containsBox(shifted, {
              minX: leafBox.minX + leafAnchor.x,
              maxX: leafBox.maxX + leafAnchor.x,
              minY: leafBox.minY + leafAnchor.y,
              maxY: leafBox.maxY + leafAnchor.y,
            }),
          ).toBe(true);
        }
      }
    }
  });

  it('visits exactly the tiles a brute-force scan would', () => {
    const view: Bounds = { minX: -12, maxX: 6, minY: -4, maxY: 14 };
    const visited = new Set<number>();
    visitTiles(patch, (tile) => visited.add(tile.index), { view });
    const data = patch.levels[0];
    const expected = new Set<number>();
    for (let i = 0; i < data.count; i++) {
      const box = patch.extent(0, data.type[i], data.rotation[i]);
      const anchor = anchorOf(patch, 0, i);
      const overlaps =
        box.minX + anchor.x <= view.maxX &&
        box.maxX + anchor.x >= view.minX &&
        box.minY + anchor.y <= view.maxY &&
        box.maxY + anchor.y >= view.minY;
      if (overlaps) expected.add(i);
    }
    expect(visited).toEqual(expected);
    expect(visited.size).toBeGreaterThan(0);
    expect(visited.size).toBeLessThan(data.count);
  });

  it('touches far fewer nodes than the patch holds, which is the point', () => {
    const big = buildPatch('H', 6);
    const view: Bounds = { minX: -20, maxX: 20, minY: -14, maxY: 14 };
    const stats = visitTiles(big, () => {}, { view });
    expect(big.tileCount).toBe(242962);
    // 158 tiles drawn and 465 tree nodes examined, out of 242,962 tiles: the
    // work tracks the viewport, and the pruned subtrees cost a box test each.
    expect(stats.tiles).toBeLessThan(400);
    expect(stats.visited).toBeLessThan(1000);
    expect(stats.visited / stats.tiles).toBeLessThan(6);
  });

  it('stops at the tile budget', () => {
    const stats = visitTiles(patch, () => {}, { maxTiles: 500 });
    expect(stats.tiles).toBe(500);
    expect(stats.truncated).toBe(true);
  });

  it('reports the ancestor at the requested level', () => {
    const seen = new Map<number, Set<number>>();
    visitTiles(
      patch,
      (tile) => {
        const set = seen.get(tile.markIndex) ?? new Set<number>();
        set.add(tile.index);
        seen.set(tile.markIndex, set);
      },
      { markLevel: 2 },
    );
    expect(seen.size).toBe(patch.levels[2].count);
    for (const [markIndex, tiles] of seen) {
      const { start, end } = descendantRange(patch, 2, markIndex);
      expect(tiles.size).toBe(end - start);
    }
  });

  it('measures the patch inside the pre-deduplication extent', () => {
    // `patch.bounds` is computed from an isolated seed, before deduplication, so
    // it can only be larger. Measured at generation 4 the two agree in x and the
    // measured box is shorter in y — the tiles a neighbour would have claimed
    // are on some sides and not others.
    const measured = tileBounds(patch);
    expect(measured.minX).toBeGreaterThanOrEqual(patch.bounds.minX - 1e-9);
    expect(measured.maxX).toBeLessThanOrEqual(patch.bounds.maxX + 1e-9);
    expect(measured.minY).toBeGreaterThanOrEqual(patch.bounds.minY - 1e-9);
    expect(measured.maxY).toBeLessThanOrEqual(patch.bounds.maxY + 1e-9);
  });
});

describe('hit testing', () => {
  const patch = buildPatch('H', 4);

  it('finds the tile under a point and names its whole chain', () => {
    const data = patch.levels[0];
    let checked = 0;
    for (let i = 0; i < data.count; i += 53) {
      const type = TYPE_BY_INDEX[data.type[i]];
      const point = interiorPoint(type, data.rotation[i] as Rotation, data.a[i], data.b[i]);
      const chain = locate(patch, point);
      expect(chain).not.toBeNull();
      expect(chain![0].index).toBe(i);
      expect(chain).toEqual(ancestry(patch, i));
      checked++;
    }
    expect(checked).toBeGreaterThan(90);
  });

  it('returns null well outside the patch', () => {
    expect(locate(patch, { x: 10000, y: 10000 })).toBeNull();
  });

  it('agrees with linkAt', () => {
    const chain = ancestry(patch, 7);
    expect(chain[2]).toEqual(linkAt(patch, 2, chain[2].index));
  });
});

describe('exact outlines', () => {
  it('encloses exactly the area of the tiles it outlines', () => {
    for (const seed of METATILES) {
      for (const level of [1, 2, 3]) {
        const patch = buildPatch(seed, level);
        const loops = supertileOutline(patch, level, 0);
        const { start, end } = descendantRange(patch, level, 0);
        const area = tileRunArea(patch, start, end);
        expect(signedLoopArea(loops)).toBe(area);
        expect(loopArea(loops)).toBe(area);
        // One loop and no holes: signed and unsigned agreeing rules out holes,
        // which would subtract in one and add in the other.
        expect(loops).toHaveLength(1);
      }
    }
  });

  it('outlines a run of level-0 tiles just as exactly', () => {
    const patch = buildPatch('H', 3);
    const { start, end } = descendantRange(patch, 2, 3);
    const loops = outlineTiles(patch, start, end);
    expect(signedLoopArea(loops)).toBe(tileRunArea(patch, start, end));
  });

  it('is bigger than the paper’s supertile, because it owns whole P and F tiles', () => {
    // The paper cuts every shared P and F down the middle and gives each
    // supertile a half; the substitution here emits the whole tile from
    // whichever parent reaches it first. So the outlined region is the paper's
    // supertile plus the overhangs. Measured at level 1: 246 lattice triangles
    // against the paper's 177 for H, 81 against 57 for T, 174 against 128 for P,
    // 188 against 135 for F.
    const paper: Record<Metatile, number> = { H: 177, T: 57, P: 128, F: 135 };
    const owned: Record<Metatile, number> = { H: 246, T: 81, P: 174, F: 188 };
    for (const seed of METATILES) {
      const patch = buildPatch(seed, 1);
      const { start, end } = descendantRange(patch, 1, 0);
      expect(tileRunArea(patch, start, end)).toBe(owned[seed]);
      expect(owned[seed]).toBeGreaterThan(paper[seed]);
    }
  });

  it('is not the polygon through the paper’s marked corners either', () => {
    // The straight-sided schematic is a third thing again, smaller than both:
    // 213 lattice triangles for H at level 1 against the true 246 and the
    // paper's 177. It is kept only as an overlay, never as a fill.
    const patch = buildPatch('H', 1);
    const corners = patch.geometry.corners[1].H;
    expect(corners).toHaveLength(SUPERTILE_CORNERS.H.length);
    let doubled = 0;
    for (let i = 0; i < corners.length; i++) {
      const p = corners[i];
      const q = corners[(i + 1) % corners.length];
      doubled += p[0] * q[1] - q[0] * p[1];
    }
    expect(Math.abs(doubled)).toBe(213);
  });
});

describe('level walks', () => {
  it('visits every tile of a level when there is no viewport', () => {
    const patch = buildPatch('P', 3);
    for (let level = 0; level <= patch.generations; level++) {
      let count = 0;
      const visited = visitLevel(patch, level, () => count++);
      expect(count).toBe(patch.levels[level].count);
      expect(visited).toBe(count);
    }
  });

  it('knows the type index it stores', () => {
    for (const type of METATILES) {
      expect(TYPE_BY_INDEX[TYPE_INDEX[type]]).toBe(type);
    }
  });
});
