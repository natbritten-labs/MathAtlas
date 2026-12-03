import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/rl/random';
import {
  TARGETS,
  TileApproximator,
  activeTiles,
  createTileCoder,
  decodeTile,
  rmsError,
  sharedTiles,
  tileRect,
} from '@/lib/rl/tiles';

const unit = (nTilings: number, tilesPerDim: number, offsets: 'uniform' | 'asymmetric' = 'asymmetric') =>
  createTileCoder({ nTilings, tilesPerDim, lo: [0, 0], hi: [1, 1], offsets });

describe('tile coder', () => {
  it('activates exactly one tile per tiling, each inside its own tiling block', () => {
    const coder = unit(8, 8);
    expect(coder.nFeatures).toBe(8 * 9 * 9);
    const rng = mulberry32(1);
    for (let i = 0; i < 500; i++) {
      const tiles = activeTiles(coder, [rng(), rng()]);
      expect(tiles.length).toBe(8);
      expect(new Set(tiles).size).toBe(8);
      tiles.forEach((f, t) => {
        expect(f).toBeGreaterThanOrEqual(t * coder.tilesPerTiling);
        expect(f).toBeLessThan((t + 1) * coder.tilesPerTiling);
      });
    }
  });

  it('each active tile’s rectangle contains the point', () => {
    const coder = unit(5, 6, 'uniform');
    const rng = mulberry32(2);
    for (let i = 0; i < 200; i++) {
      const p = [rng(), rng()];
      for (const f of activeTiles(coder, p)) {
        const { tiling, cell } = decodeTile(coder, f);
        const [x0, x1, y0, y1] = tileRect(coder, tiling, cell);
        expect(p[0]).toBeGreaterThanOrEqual(x0 - 1e-12);
        expect(p[0]).toBeLessThan(x1 + 1e-12);
        expect(p[1]).toBeGreaterThanOrEqual(y0 - 1e-12);
        expect(p[1]).toBeLessThan(y1 + 1e-12);
      }
    }
  });

  it('nearby points share most tiles and far points share none', () => {
    const coder = unit(8, 8);
    expect(sharedTiles(coder, [0.5, 0.5], [0.5, 0.5])).toBe(8);
    expect(sharedTiles(coder, [0.5, 0.5], [0.51, 0.5])).toBeGreaterThanOrEqual(6);
    expect(sharedTiles(coder, [0.2, 0.2], [0.8, 0.8])).toBe(0);
    // sharing falls off with distance
    const near = sharedTiles(coder, [0.4, 0.4], [0.42, 0.41]);
    const mid = sharedTiles(coder, [0.4, 0.4], [0.47, 0.45]);
    expect(near).toBeGreaterThanOrEqual(mid);
  });

  it('asymmetric offsets give distinct shifts in every dimension', () => {
    const coder = unit(4, 4, 'asymmetric');
    expect(coder.offset.map((o) => o.join(','))).toEqual(['0,0', '0.25,0.75', '0.5,0.5', '0.75,0.25']);
    const uni = unit(4, 4, 'uniform');
    expect(uni.offset.every((o) => o[0] === o[1])).toBe(true);
  });

  it('α = 1 makes one update hit its target exactly at that point', () => {
    const approx = new TileApproximator(unit(8, 8));
    approx.update([0.3, 0.6], 2.5, 1);
    expect(approx.predict([0.3, 0.6])).toBeCloseTo(2.5, 12);
    // and generalises partially to a neighbour, not at all far away
    const near = approx.predict([0.32, 0.6]);
    expect(near).toBeGreaterThan(0.5);
    expect(near).toBeLessThan(2.5);
    expect(approx.predict([0.9, 0.1])).toBe(0);
  });

  it('learning a smooth function from random samples drives the RMS error down', () => {
    const f = TARGETS.bump;
    const approx = new TileApproximator(unit(8, 8));
    const rng = mulberry32(3);
    const before = rmsError(approx, f);
    for (let i = 0; i < 3000; i++) {
      const p = [rng(), rng()];
      approx.update(p, f(p[0], p[1]), 0.5);
    }
    const after = rmsError(approx, f);
    expect(before).toBeGreaterThan(0.25);
    expect(after).toBeLessThan(0.06);
  });

  it('more tilings fit the sine target better than one tiling with the same tile size', () => {
    const f = TARGETS.sine;
    const fit = (k: number) => {
      const approx = new TileApproximator(unit(k, 6));
      const rng = mulberry32(4);
      for (let i = 0; i < 6000; i++) {
        const p = [rng(), rng()];
        approx.update(p, f(p[0], p[1]), 0.3);
      }
      return rmsError(approx, f);
    };
    expect(fit(8)).toBeLessThan(fit(1));
  });
});
