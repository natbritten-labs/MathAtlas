import { describe, it, expect } from 'vitest';
import { foldToL, foldToSquare, plusFlow } from '@/lib/billiards/surfaces';
import { advance, polygonTable } from '@/lib/billiards/table';
import { L_ROOM } from '@/lib/billiards/rational';

describe('unfolded flows', () => {
  it('folds the plane onto the unit square', () => {
    expect(foldToSquare({ x: 2.25, y: -0.5 })).toEqual({ x: 0.25, y: 0.5 });
    expect(foldToSquare({ x: 1.75, y: 3.5 })).toEqual({ x: 0.25, y: 0.5 });
  });

  it('matches the billiard in the L-shaped room after folding', () => {
    const start = { x: 0.31, y: 0.17 };
    const dir = { x: Math.cos(0.7), y: Math.sin(0.7) };
    const table = polygonTable(L_ROOM);
    for (const length of [0.5, 3.7, 11.2, 25]) {
      const pieces = plusFlow(start, dir, length);
      const end = foldToL(pieces[pieces.length - 1].at(-1)!);
      const { ball } = advance(table, { pos: start, dir }, length);
      expect(end.x).toBeCloseTo(ball.pos.x, 6);
      expect(end.y).toBeCloseTo(ball.pos.y, 6);
    }
  });

  it('closes up for a rational slope', () => {
    const start = { x: 0.31, y: 0.17 };
    // slope 1/2: the flow on this square-tiled surface is periodic
    const dir = { x: 2, y: 1 };
    const pieces = plusFlow(start, dir, 60);
    const pts = pieces.flat();
    const back = pts.slice(5).some((p) => Math.hypot(p.x - start.x, p.y - start.y) < 1e-9);
    // the start is only revisited if a polyline vertex lands on it; check along segments instead
    let closest = Infinity;
    for (const piece of pieces)
      for (let i = 1; i < piece.length; i++) {
        const a = piece[i - 1];
        const b = piece[i];
        const ab = { x: b.x - a.x, y: b.y - a.y };
        const len2 = ab.x * ab.x + ab.y * ab.y;
        if (len2 < 1e-18) continue;
        const t = Math.max(0, Math.min(1, ((start.x - a.x) * ab.x + (start.y - a.y) * ab.y) / len2));
        if (i === 1 && piece === pieces[0]) continue;
        closest = Math.min(closest, Math.hypot(a.x + t * ab.x - start.x, a.y + t * ab.y - start.y));
      }
    expect(back || closest < 1e-9).toBe(true);
  });
});
