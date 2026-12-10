import { describe, expect, it } from 'vitest';
import { polygonArea } from '@/lib/kakeya/geometry';
import {
  DELTOID_AREA,
  DISC_AREA,
  PAL_AREA,
  SweepRaster,
  deltoidNeedle,
  deltoidPolygon,
  insidePolygon,
  needleAngle,
  needleLength,
  palNeedle,
  palPhase,
  palTriangle,
  region,
  rotationPivot,
  signedBoundaryDistance,
  sweepRegion,
} from '@/lib/kakeya/needle';

describe('the three classical regions', () => {
  it('have the textbook areas', () => {
    expect(DELTOID_AREA).toBeCloseTo(Math.PI / 8, 15);
    expect(polygonArea(deltoidPolygon(4000))).toBeCloseTo(Math.PI / 8, 5);
    expect(polygonArea([...palTriangle()])).toBeCloseTo(1 / Math.sqrt(3), 14);
    expect(polygonArea(region('disc').polygon)).toBeCloseTo(DISC_AREA, 4);
  });

  it('keeps a unit needle inside the deltoid, tangent to it, turning end for end', () => {
    const poly = deltoidPolygon(4000);
    for (let i = 0; i <= 90; i++) {
      const s = (Math.PI * i) / 90;
      const n = deltoidNeedle(s);
      expect(needleLength(n)).toBeCloseTo(1, 12);
      // Points along the needle stay inside (or on) the curve.
      for (const t of [0.1, 0.3, 0.5, 0.7, 0.9]) {
        const p: [number, number] = [n[0][0] + t * (n[1][0] - n[0][0]), n[0][1] + t * (n[1][1] - n[0][1])];
        expect(signedBoundaryDistance(poly, p)).toBeGreaterThan(-1e-4);
      }
    }
    const a0 = needleAngle(deltoidNeedle(0));
    const a1 = needleAngle(deltoidNeedle(Math.PI));
    expect(Math.abs(Math.abs(a1 - a0) - Math.PI)).toBeLessThan(1e-12);
  });

  it('turns the needle in Pál’s triangle with three 60° rotations and stays inside', () => {
    const tri = [...palTriangle()];
    let turned = 0;
    let prev = needleAngle(palNeedle(0));
    for (let i = 0; i <= 3000; i++) {
      const n = palNeedle(i / 3000);
      expect(needleLength(n)).toBeCloseTo(1, 10);
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        const p: [number, number] = [n[0][0] + t * (n[1][0] - n[0][0]), n[0][1] + t * (n[1][1] - n[0][1])];
        expect(signedBoundaryDistance(tri, p)).toBeGreaterThan(-1e-9);
      }
      let d = needleAngle(n) - prev;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      turned += d;
      prev = needleAngle(n);
    }
    expect(Math.abs(turned)).toBeCloseTo(Math.PI, 9);
    // It ends on the same segment, reversed.
    const [s0, s1] = palNeedle(0);
    const [e0, e1] = palNeedle(1);
    expect(Math.hypot(s0[0] - e1[0], s0[1] - e1[1])).toBeLessThan(1e-9);
    expect(Math.hypot(s1[0] - e0[0], s1[1] - e0[1])).toBeLessThan(1e-9);
    expect(palPhase(0).kind).toBe('rotate');
    expect(palPhase(1).index).toBe(5);
    expect(PAL_AREA).toBeCloseTo(0.5773502691896258, 15);
  });

  it('clamps out-of-range and non-finite times', () => {
    expect(palNeedle(-1)).toEqual(palNeedle(0));
    expect(palNeedle(2)).toEqual(palNeedle(1));
    expect(palNeedle(NaN)).toEqual(palNeedle(0));
  });
});

describe('the sweep raster', () => {
  it('measures each region’s sweep close to its area, from inside', () => {
    for (const id of ['disc', 'deltoid', 'pal'] as const) {
      const r = sweepRegion(id, 400, 720);
      const exact = region(id).area;
      expect(r.area, id).toBeLessThan(exact * 1.02);
      expect(r.area, id).toBeGreaterThan(exact * 0.93);
      expect(r.directionCoverage, id).toBe(1);
      expect(Math.abs(r.turned), id).toBeCloseTo(Math.PI, 6);
    }
  });

  it('sweeps no area for a slide along the needle’s own line', () => {
    const r = new SweepRaster(200, { x0: -2, y0: -2, size: 4 });
    r.moveTo([[-1, 0], [0, 0]]);
    r.moveTo([[0, 0], [1, 0]]);
    expect(r.area).toBe(0);
    // A sideways slide sweeps a unit square.
    r.moveTo([[0, 1], [1, 1]]);
    expect(r.area).toBeCloseTo(1, 1);
  });

  it('follows a rotation about an end exactly, and ignores bad input', () => {
    const pivot = rotationPivot([[0, 0], [1, 0]], [[0, 0], [0, 1]]);
    expect(pivot![0]).toBeCloseTo(0, 12);
    expect(pivot![1]).toBeCloseTo(0, 12);
    expect(rotationPivot([[0, 0], [1, 0]], [[1, 1], [2, 1]])).toBeNull();
    const r = new SweepRaster(400, { x0: -1.5, y0: -1.5, size: 3 });
    r.moveTo([[0, 0], [1, 0]]);
    r.moveTo([[0, 0], [0, 1]]);
    expect(r.area).toBeCloseTo(Math.PI / 4, 1);
    r.moveTo([[NaN, 0], [1, 0]]);
    expect(Number.isFinite(r.area)).toBe(true);
    r.reset();
    expect(r.area).toBe(0);
    expect(insidePolygon([[0, 0], [1, 0], [0, 1]], [0.2, 0.2])).toBe(true);
  });
});
