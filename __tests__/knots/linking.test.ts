import { describe, expect, it } from 'vitest';
import { borromeanRings, hopfLink, torusCurve, whiteheadLink } from '@/lib/knots/curves';
import { gaussLinking, projectCurves, viewRotation } from '@/lib/knots/project';
import { isPlanar, linkingNumber } from '@/lib/knots/diagram';
import { jonesHalf } from '@/lib/knots/bracket';
import { greedyPath } from '@/lib/knots/hard';
import {
  closestApproach,
  crossingsBetween,
  diagramLinking,
  pairwiseGauss,
  runningGauss,
  throughRing,
  touchingPositions,
  trustedProjection,
} from '@/lib/knots/linking';

describe('the Gauss integral', () => {
  it('builds up along one loop to the whole integral', () => {
    const [a, b] = hopfLink();
    const run = runningGauss(a, b);
    expect(run).toHaveLength(a.length + 1);
    expect(run[0]).toBe(0);
    expect(run[run.length - 1]).toBeCloseTo(gaussLinking(a, b), 9);
    // Partway round it is not an integer.
    expect(Math.abs(run[48] - Math.round(run[48]))).toBeGreaterThan(0.05);
  });

  it('gives k for the torus link T(2, 2k)', () => {
    for (const k of [1, 2, 3]) {
      const [a, b] = torusCurve(2, 2 * k);
      expect(gaussLinking(a, b)).toBeCloseTo(k, 6);
    }
  });

  it('is zero for every pair of Borromean rings and for the Whitehead link', () => {
    const m = pairwiseGauss(borromeanRings());
    expect(Math.abs(m[0][1]) + Math.abs(m[0][2]) + Math.abs(m[1][2])).toBeLessThan(1e-6);
    const [w1, w2] = whiteheadLink();
    expect(Math.abs(gaussLinking(w1, w2))).toBeLessThan(1e-6);
  });
});

describe('rings pushed through each other', () => {
  it('changes only where the rings touch, through 0, +1, 0, −1, 0', () => {
    const touch = touchingPositions();
    const mids = [-3, (touch[0] + touch[1]) / 2, 0, (touch[2] + touch[3]) / 2, 3];
    expect(mids.map((s) => Math.round(gaussLinking(...throughRing(s))) + 0)).toEqual([0, 1, 0, -1, 0]);
    for (const t of touch) expect(closestApproach(...throughRing(t))).toBeLessThan(0.02);
    expect(closestApproach(...throughRing(0))).toBeGreaterThan(0.3);
  });
});

describe('diagrams against the integral', () => {
  it('reads the same linking number from every generic view', () => {
    const curves = torusCurve(2, 4);
    for (const [y, p] of [
      [0.2, 0.3],
      [1.1, -0.4],
      [2.5, 0.9],
    ]) {
      const pr = projectCurves(curves, viewRotation(y, p));
      expect(diagramLinking(pr, 0, 1)).toBe(2);
      // Counting only the crossings where the first loop is on top gives the same answer.
      expect(crossingsBetween(pr, 0, 1).filter((c) => c.iOver).reduce((s, c) => s + c.sign, 0)).toBe(2);
    }
  });

  it('avoids the degenerate head-on view of the Borromean rings', () => {
    const bad = projectCurves(borromeanRings(), viewRotation(0, 0));
    expect(bad.clean).toBe(false);
    const good = trustedProjection(borromeanRings(), viewRotation(0, 0));
    expect(good.clean).toBe(true);
    expect(isPlanar(good.diagram)).toBe(true);
    // −t³ + 3t² − 2t + 4 − 2t⁻¹ + 3t⁻² − t⁻³, in powers of t^½.
    expect(jonesHalf(good.diagram)).toEqual({ low: -6, c: [-1, 0, 3, 0, -2, 0, 4, 0, -2, 0, 3, 0, -1] });
    expect(linkingNumber(good.diagram, 0, 1)).toBe(0);
  });

  it('finds the Whitehead link linked by its Jones polynomial, and Borromean pairs falling apart', () => {
    const w = trustedProjection(whiteheadLink());
    // t^(−3/2)(−1 + t − 2t² + t³ − 2t⁴ + t⁵), not the unlink's −t^(½) − t^(−½).
    expect(jonesHalf(w.diagram)).toEqual({ low: -3, c: [-1, 0, 1, 0, -2, 0, 1, 0, -2, 0, 1] });
    const [a, b, c] = borromeanRings();
    for (const pair of [
      [a, b],
      [a, c],
      [b, c],
    ]) {
      const p = trustedProjection(pair);
      const path = greedyPath(p.diagram);
      expect(path[path.length - 1].diagram.x).toHaveLength(0);
    }
    const all = greedyPath(trustedProjection([a, b, c]).diagram);
    expect(all[all.length - 1].diagram.x.length).toBeGreaterThan(0);
  });
});
