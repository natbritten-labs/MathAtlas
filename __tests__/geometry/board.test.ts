import { describe, expect, it } from 'vitest';
import { fitView, makeBoard } from '@/components/Geometry/shared/board';

/** A canvas context that records the path points it is given, enough to check what the board draws. */
function recorder() {
  const calls: { op: string; args: number[] }[] = [];
  const handler: ProxyHandler<object> = {
    get(_t, prop: string) {
      if (prop === 'calls') return calls;
      if (prop === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
      if (prop === 'measureText') return (s: string) => ({ width: s.length * 6 });
      if (prop === 'canvas') return { width: 400, height: 300 };
      return (...args: number[]) => calls.push({ op: prop, args });
    },
    set() {
      return true;
    },
  };
  return new Proxy({}, handler) as unknown as CanvasRenderingContext2D & { calls: typeof calls };
}

describe('the board', () => {
  it('fits a view at equal scale, centred, with y up', () => {
    const f = fitView({ xMin: -2, xMax: 2, yMin: -1, yMax: 1 }, 400, 300);
    // Width limits: 100 px per unit; the visible height grows to 3 units.
    expect(f.scale).toBe(100);
    expect(f.visible.yMin).toBeCloseTo(-1.5, 12);
    expect(f.toScreen({ x: 0, y: 0 })).toEqual([200, 150]);
    expect(f.toScreen({ x: 1, y: 1 })).toEqual([300, 50]);
    const w = f.toWorld(300, 50);
    expect(w.x).toBeCloseTo(1, 12);
    expect(w.y).toBeCloseTo(1, 12);
  });

  it('clips an infinite line to the canvas and draws nothing for a line that misses', () => {
    const ctx = recorder();
    const b = makeBoard(ctx, 400, 300, { xMin: -2, xMax: 2, yMin: -1.5, yMax: 1.5 });
    b.line({ x: 0, y: 0 }, { x: 1, y: 0 });
    const moves = ctx.calls.filter((c) => c.op === 'moveTo' || c.op === 'lineTo');
    expect(moves).toHaveLength(2);
    // Runs past both edges (by the 40 px margin) at the height of the origin.
    expect(moves[0].args[0]).toBeLessThan(0);
    expect(moves[1].args[0]).toBeGreaterThan(400);
    expect(moves[0].args[1]).toBe(150);
    ctx.calls.length = 0;
    b.line({ x: 0, y: 50 }, { x: 1, y: 50 });
    b.ray({ x: 0, y: 0 }, { x: 0, y: 0 });
    b.circle({ x: 0, y: 0 }, NaN);
    b.segment({ x: NaN, y: 0 }, { x: 1, y: 1 });
    expect(ctx.calls.filter((c) => c.op === 'stroke')).toHaveLength(0);
  });

  it('starts a ray at its origin', () => {
    const ctx = recorder();
    const b = makeBoard(ctx, 400, 300, { xMin: -2, xMax: 2, yMin: -1.5, yMax: 1.5 });
    b.ray({ x: 0.5, y: 0 }, { x: 1, y: 0 });
    const moves = ctx.calls.filter((c) => c.op === 'moveTo' || c.op === 'lineTo');
    expect(moves[0].args).toEqual([250, 150]);
    expect(moves[1].args[0]).toBeGreaterThan(400);
  });
});
