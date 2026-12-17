import { describe, expect, it } from 'vitest';
import { JEANDEL_RAO, WANG_PRESETS, WangSearch, checkWang, tileWang, wang } from '@/lib/computation/wang';

describe('Wang tiles', () => {
  it('fills squares of the Jeandel–Rao set, every edge matching', () => {
    for (const n of [1, 4, 8, 12, 16, 20]) {
      const p = tileWang(JEANDEL_RAO, n, n);
      expect(p.status, `n = ${n}`).toBe('tiled');
      expect(checkWang(JEANDEL_RAO, p.grid, n, n)).toBe(true);
    }
  });

  it('finds no periodic Jeandel–Rao tiling on small tori, exhaustively', () => {
    // A periodic tiling with periods p and q would tile the p×q torus; aperiodicity says none exists.
    for (const [w, h] of [
      [1, 1],
      [2, 2],
      [3, 3],
      [4, 4],
      [5, 5],
      [2, 7],
      [6, 6],
    ])
      expect(tileWang(JEANDEL_RAO, w, h, true).status, `${w}×${h}`).toBe('none');
  });

  it('the periodic preset tiles a torus, and the counter dies at width 5', () => {
    const periodic = WANG_PRESETS.find((s) => s.id === 'periodic')!.tiles;
    const t = tileWang(periodic, 2, 2, true);
    expect(t.status).toBe('tiled');
    expect(checkWang(periodic, t.grid, 2, 2, true)).toBe(true);
    const counter = WANG_PRESETS.find((s) => s.id === 'counter')!.tiles;
    expect(tileWang(counter, 4, 4).status).toBe('tiled');
    expect(tileWang(counter, 5, 5).status).toBe('none');
  });

  it('runs in chunks, gives up at its node cap, and rejects bad sizes', () => {
    const s = new WangSearch(JEANDEL_RAO, 24, 24, false, 1000);
    let p = s.advance(100);
    expect(p.status).toBe('searching');
    while (p.status === 'searching') p = s.advance(100);
    expect(p.status).toBe('gave-up');
    expect(p.nodes).toBeLessThanOrEqual(1001);
    expect(() => new WangSearch(JEANDEL_RAO, 0, 3)).toThrow();
    expect(() => new WangSearch(JEANDEL_RAO, 100, 100)).toThrow();
    expect(tileWang([], 2, 2).status).toBe('none');
  });

  it('checkWang catches a mismatch', () => {
    const tiles = [wang(1, 0, 0, 0), wang(0, 0, 1, 0)];
    expect(checkWang(tiles, [0, 1], 2, 1)).toBe(true);
    expect(checkWang(tiles, [0, 1], 2, 1, true)).toBe(true);
    expect(checkWang(tiles, [0, 0], 2, 1)).toBe(false);
  });
});
