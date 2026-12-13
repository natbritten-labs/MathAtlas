import { describe, expect, it } from 'vitest';
import { CURRY, CURRY_PIECES, buildPuzzle, doubledArea, fibonacci, fibonacciPuzzle, largerFigure, placedCells } from '@/lib/proofs/missingSquare';

describe('Curry’s triangle', () => {
  it('has slopes 3/8, 2/5 and 5/13', () => {
    expect(CURRY.slopeFirst).toEqual({ num: 3, den: 8 });
    expect(CURRY.slopeSecond).toEqual({ num: 2, den: 5 });
    expect(CURRY.slopeTrue).toEqual({ num: 5, den: 13 });
  });

  it('pieces cover 32 squares; the outlines hold 32 and 33; the triangle 32.5', () => {
    const pieces = (8 * 3) / 2 + (5 * 2) / 2 + 8 + 7;
    expect(pieces).toBe(32);
    expect(CURRY.doubledTriangle).toBe(65);
    expect(CURRY.figureA.doubledOutline).toBe(64);
    expect(CURRY.figureB.doubledOutline).toBe(66);
    expect(CURRY.doubledSliverA).toBe(1);
    expect(CURRY.doubledSliverB).toBe(1);
    expect(CURRY.fillerA).toBe(15);
    expect(CURRY.fillerB).toBe(16);
  });

  it('the two L pieces fill the 5 × 3 block, and the 8 × 2 block but one cell', () => {
    const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
    const a = [...placedCells(CURRY_PIECES.long, CURRY_PIECES.long.offsetA), ...placedCells(CURRY_PIECES.short, CURRY_PIECES.short.offsetA)].map(key);
    expect(new Set(a).size).toBe(15);
    for (const k of a) {
      const [x, y] = k.split(',').map(Number);
      expect(x >= 0 && x < 5 && y >= 0 && y < 3).toBe(true);
    }
    const b = [...placedCells(CURRY_PIECES.long, CURRY_PIECES.long.offsetB), ...placedCells(CURRY_PIECES.short, CURRY_PIECES.short.offsetB)].map(key);
    expect(new Set(b).size).toBe(15);
    const missing = [];
    for (let x = 0; x < 8; x++) for (let y = 0; y < 2; y++) if (!b.includes(`${x},${y}`)) missing.push([x, y]);
    expect(missing).toEqual([[5, 0]]);
  });

  it('shoelace on a unit square', () => {
    expect(doubledArea([[0, 0], [1, 0], [1, 1], [0, 1]])).toBe(2);
  });
});

describe('the Fibonacci family', () => {
  it('fibonacci', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8].map(fibonacci)).toEqual([1, 1, 2, 3, 5, 8, 13, 21]);
  });

  it('k = 6 is Curry’s, and every member is off by exactly one square', () => {
    expect(fibonacciPuzzle(6)).toEqual(CURRY);
    for (let k = 5; k <= 20; k++) {
      const p = fibonacciPuzzle(k);
      expect(Math.abs(p.fillerA - p.fillerB)).toBe(1);
      expect(p.doubledSliverA).toBe(1);
      expect(p.doubledSliverB).toBe(1);
    }
  });

  it('the extra room is in figure B for even k and figure A for odd k, matching the filler counts', () => {
    expect(largerFigure(CURRY)).toBe('B');
    expect(largerFigure(fibonacciPuzzle(7))).toBe('A');
    for (let k = 5; k <= 10; k++) {
      const p = fibonacciPuzzle(k);
      const extra = p.fillerB - p.fillerA;
      expect(largerFigure(p)).toBe(k % 2 === 0 ? 'B' : 'A');
      expect(largerFigure(p)).toBe(extra > 0 ? 'B' : 'A');
      expect(p.figureB.doubledOutline - p.figureA.doubledOutline).toBe(2 * extra);
    }
  });

  it('non-Fibonacci sizes can be off by more', () => {
    const p = buildPuzzle(6, 2, 4, 3);
    expect(Math.abs(p.fillerA - p.fillerB)).toBe(10);
    expect(buildPuzzle(6, 3, 4, 2).doubledSliverA).toBe(0);
  });
});
