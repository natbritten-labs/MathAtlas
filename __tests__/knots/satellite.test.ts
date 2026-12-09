import { describe, expect, it } from 'vitest';
import { alexanderPolynomial } from '@/lib/knots/alexander';
import { cableCurve, figureEightCurve, torusCurve, trefoilCurve, whiteheadDouble } from '@/lib/knots/curves';
import { projectCurves, viewRotation } from '@/lib/knots/project';
import { cableAlexander, normaliseAlexander, sameAlexander, substitute, torusAlexander } from '@/lib/knots/satellite';
import { findKnot } from '@/lib/knots/table';

const R = viewRotation(0.3, 0.4);
const live = (c: Parameters<typeof projectCurves>[0]) => alexanderPolynomial(projectCurves(c, R).diagram);

describe('satellite Alexander polynomials', () => {
  it('torus knots match the table', () => {
    for (const [p, q, name] of [[2, 3, '3_1'], [2, 5, '5_1'], [2, 7, '7_1'], [3, 4, '8_19'], [2, 9, '9_1'], [3, 5, '10_124']] as const) {
      expect(sameAlexander(torusAlexander(p, q), findKnot(name)!.alexander)).toBe(true);
    }
    expect(torusAlexander(1, 5)).toEqual([1]);
    expect(() => torusAlexander(2, 4)).toThrow();
  });

  it('torus knots and cables drawn in 3D project to the predicted polynomial', () => {
    for (const [p, q] of [[2, 3], [3, 4], [4, 5], [2, 9], [5, 7]]) expect(sameAlexander(live(torusCurve(p, q)), torusAlexander(p, q))).toBe(true);
    const t = findKnot('3_1')!.alexander;
    const f = findKnot('4_1')!.alexander;
    for (const q of [1, 3, 5, 9]) {
      expect(sameAlexander(live(cableCurve(trefoilCurve(240), 2, q)), cableAlexander(t, 2, q))).toBe(true);
      expect(sameAlexander(live(cableCurve(figureEightCurve(240), 2, q)), cableAlexander(f, 2, q))).toBe(true);
    }
  });

  it('Whitehead doubles have Alexander polynomial 1', () => {
    expect(live([whiteheadDouble(trefoilCurve(240))])).toEqual([1]);
    expect(live([whiteheadDouble(figureEightCurve(240))])).toEqual([1]);
  });

  it('helpers', () => {
    expect(substitute([1, -1, 1], 2)).toEqual([1, 0, -1, 0, 1]);
    expect(substitute([1, -3, 1], 0)).toEqual([-1]);
    expect(normaliseAlexander([0, -1, 1, -1, 0])).toEqual([1, -1, 1]);
  });
});
