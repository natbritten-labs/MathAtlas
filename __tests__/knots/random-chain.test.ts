import { describe, expect, it } from 'vitest';
import { classifyCurve, gaussianPolygon } from '@/lib/knots/randomKnots';
import { seeded } from '@/lib/knots/examples';
import { chainCurves, makeChain } from '@/lib/knots/relax';
import { knotsTo10 } from '@/lib/knots/table';

describe('building the viewer chain from a random polygon', () => {
  it('keeps the knot type of knotted 200-edge polygons', () => {
    const table = knotsTo10();
    const rand = seeded(7);
    let checked = 0;
    for (let trial = 0; trial < 400 && checked < 6; trial++) {
      const poly = gaussianPolygon(200, rand);
      const before = classifyCurve(poly, table);
      if (before.kind !== 'knot' || !before.name) continue;
      const beads = chainCurves(makeChain([poly], 260))[0];
      const after = classifyCurve(beads, table);
      expect(after).toEqual(before);
      checked++;
    }
    expect(checked).toBeGreaterThan(0);
  });
});
