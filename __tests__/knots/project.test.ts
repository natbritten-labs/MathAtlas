import { describe, expect, it } from 'vitest';
import { borromeanRings, figureEightCurve, hopfLink, torusCurve, trefoilCurve, whiteheadLink } from '@/lib/knots/curves';
import { isPlanar } from '@/lib/knots/diagram';
import { type Vec3, projectCurves, viewRotation } from '@/lib/knots/project';

describe('projectCurves reports clean only for trustworthy diagrams', () => {
  it('flags head-on views of links built in coordinate planes', () => {
    // Each of these views shows some ring edge-on, so strands lie on top of each other in the
    // shadow. Before the fix the Borromean rings and the Whitehead link at yaw 0, pitch 0 gave
    // non-planar crossing data and still reported clean.
    for (const curves of [borromeanRings(), whiteheadLink(), hopfLink()]) {
      for (const [yaw, pitch] of [
        [0, 0],
        [Math.PI / 2, 0],
        [0, Math.PI / 2],
      ]) {
        const p = projectCurves(curves, viewRotation(yaw, pitch));
        if (!isPlanar(p.diagram)) expect(p.clean).toBe(false);
      }
      expect(projectCurves(curves, viewRotation(0, 0)).clean).toBe(false);
    }
  });

  it('flags a strand that doubles back on itself in the shadow', () => {
    const zigzag: Vec3[] = [
      [0, 0, 0],
      [1, 0, 0],
      [0.5, 0, 1],
      [0.5, 1, 0.5],
    ];
    expect(projectCurves([zigzag]).clean).toBe(false);
  });

  it('accepts generic views, and every clean diagram is planar', () => {
    const shapes = [[trefoilCurve()], [figureEightCurve()], torusCurve(3, 5), borromeanRings(), whiteheadLink(), hopfLink()];
    for (const curves of shapes) {
      expect(projectCurves(curves, viewRotation(0.31, 0.43)).clean).toBe(true);
      for (let k = 0; k < 12; k++) {
        const p = projectCurves(curves, viewRotation(0.5 * k, 0.37 * k - 2));
        if (p.clean) expect(isPlanar(p.diagram)).toBe(true);
      }
    }
  });

  it('gives the same verdict at any scale', () => {
    for (const s of [1e-4, 1, 1e4]) {
      const scaled = borromeanRings().map((c) => c.map((p) => p.map((x) => x * s) as Vec3));
      expect(projectCurves(scaled, viewRotation(0, 0)).clean).toBe(false);
      expect(projectCurves(scaled, viewRotation(0.31, 0.43)).clean).toBe(true);
    }
  });
});
