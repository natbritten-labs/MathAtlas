import { describe, it, expect } from 'vitest';

import { buildPatch } from '@/lib/aperiodic/hierarchy';
import { METATILES } from '@/lib/aperiodic/metatiles';
import {
  WANG_SETS,
  countWangFillings,
  edgeCensus,
  fillWangBox,
} from '@/lib/aperiodic/matching';

describe('Wang tiles', () => {
  it('forces everything after the first tile, and repeats', () => {
    const { tiles } = WANG_SETS.stripes;
    // Two tilings of any square box, one per choice of the first tile.
    for (const size of [1, 2, 3, 4, 5]) {
      expect(countWangFillings(tiles, size, size)).toBe(2);
    }
    const fill = fillWangBox(tiles, 4, 4);
    expect(fill.complete).toBe(true);
    expect(fill.backtracks).toBe(0);
    // Rows alternate between the two tiles: period two going up.
    const rows = [0, 1, 2, 3].map((r) => fill.grid.slice(r * 4, r * 4 + 4));
    for (const row of rows) expect(new Set(row).size).toBe(1);
    expect(rows[0][0]).toBe(rows[2][0]);
    expect(rows[1][0]).toBe(rows[3][0]);
    expect(rows[0][0]).not.toBe(rows[1][0]);
  });

  it('leaves a free choice per row', () => {
    const { tiles } = WANG_SETS.free;
    for (const height of [1, 2, 3, 4, 5]) {
      expect(countWangFillings(tiles, 3, height)).toBe(2 ** height);
    }
  });

  it('cannot fill a three by three box', () => {
    const { tiles } = WANG_SETS['dead-end'];
    expect(countWangFillings(tiles, 2, 2)).toBe(1);
    expect(countWangFillings(tiles, 3, 3)).toBe(0);
    expect(countWangFillings(tiles, 4, 4)).toBe(0);
    const fill = fillWangBox(tiles, 3, 3);
    expect(fill.complete).toBe(false);
    expect(fill.backtracks).toBeGreaterThan(0);
  });

  it('places tiles that actually match their neighbours', () => {
    for (const key of Object.keys(WANG_SETS)) {
      const { tiles } = WANG_SETS[key];
      const width = 4;
      const height = 4;
      const fill = fillWangBox(tiles, width, height);
      if (!fill.complete) continue;
      for (let position = 0; position < width * height; position++) {
        const row = Math.floor(position / width);
        const column = position % width;
        const here = tiles[fill.grid[position]];
        if (column > 0) expect(tiles[fill.grid[position - 1]].east).toBe(here.west);
        if (row > 0) expect(tiles[fill.grid[position - width]].south).toBe(here.north);
      }
    }
  });
});

describe('the metatile edge labels', () => {
  it('only ever meets its own kind, across a whole patch', () => {
    // The claim that makes the decoration a matching rule. Thousands of shared
    // segments, and not one of them puts two different labels together.
    for (const seed of METATILES) {
      const census = edgeCensus(buildPatch(seed, 3));
      expect(census.mismatched).toBe(0);
      expect(census.internal).toBeGreaterThan(100);
      for (const pair of census.pairs) {
        expect(pair.labels[0]).toBe(pair.labels[1]);
      }
    }
  });

  it('uses all five labels, X most often', () => {
    const census = edgeCensus(buildPatch('H', 3));
    const byLabel = new Map(census.pairs.map((pair) => [pair.labels[0], pair.count]));
    expect(Array.from(byLabel.keys()).sort()).toEqual(['A', 'B', 'F', 'L', 'X']);
    expect(census.pairs[0].labels[0]).toBe('X');
    expect(census.internal).toBe(
      census.pairs.reduce((total, pair) => total + pair.count, 0),
    );
  });

  it('grows its boundary more slowly than its interior', () => {
    // A patch is mostly interior, and increasingly so — which is why the
    // matching rule is a statement about the tiling rather than about the rim.
    const small = edgeCensus(buildPatch('H', 2));
    const large = edgeCensus(buildPatch('H', 4));
    expect(small.boundary / small.internal).toBeGreaterThan(large.boundary / large.internal);
    expect(large.mismatched).toBe(0);
  });
});
