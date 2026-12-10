import { describe, expect, it } from 'vitest';
import { circleCurve, figureEightCurve, trefoilCurve } from '@/lib/knots/curves';
import { seeded } from '@/lib/knots/examples';
import { classifyCurve, gaussianPolygon } from '@/lib/knots/randomKnots';
import { knotsTo10 } from '@/lib/knots/table';

describe('random polygons', () => {
  it('closes up, is centred, and is reproducible from a seed', () => {
    const a = gaussianPolygon(50, seeded(3));
    const b = gaussianPolygon(50, seeded(3));
    expect(a).toEqual(b);
    expect(a).toHaveLength(50);
    for (let k = 0; k < 3; k++) expect(Math.abs(a.reduce((s, p) => s + p[k], 0))).toBeLessThan(1e-9);
    expect(gaussianPolygon(1, seeded(1))).toHaveLength(3);
  });

  it('classifies known curves', () => {
    const t = knotsTo10();
    expect(classifyCurve(circleCurve(), t)).toEqual({ kind: 'unknot' });
    expect(classifyCurve(trefoilCurve(), t)).toMatchObject({ kind: 'knot', name: '3_1' });
    expect(classifyCurve(figureEightCurve(), t)).toMatchObject({ kind: 'knot', name: '4_1' });
  });

  it('short polygons are almost never knotted, long ones often are', () => {
    const t = knotsTo10();
    const knotted = (n: number) => {
      const r = seeded(n);
      let k = 0;
      for (let i = 0; i < 100; i++) if (classifyCurve(gaussianPolygon(n, r), t).kind === 'knot') k++;
      return k;
    };
    expect(knotted(6)).toBe(0); // fewer than six edges cannot knot, and six only rarely
    expect(knotted(150)).toBeGreaterThan(knotted(15));
  });
});
