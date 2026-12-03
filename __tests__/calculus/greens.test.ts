import { describe, expect, it } from 'vitest';
import {
  circulation,
  closedSplinePath,
  insidePolygon,
  outwardFlux,
  polarCurvePath,
  regionIntegral,
  samplePath,
  shoelaceArea,
  squarePath,
  tileGrid,
} from '@/lib/calculus/greens';
import { circlePath } from '@/lib/calculus/lineIntegrals';
import { compileField } from '@/lib/calculus/vectorFields';

const rotation = compileField('-y', 'x');
const wavy = compileField('sin(y) - x^2 y', 'x y^2 + cos(x)');

describe('closed curves and areas', () => {
  it('the shoelace formula gives the area of a polygon, signed by orientation', () => {
    const square: [number, number][] = [[0, 0], [2, 0], [2, 1], [0, 1]];
    expect(shoelaceArea(square)).toBeCloseTo(2, 12);
    expect(shoelaceArea([...square].reverse())).toBeCloseTo(-2, 12);
    expect(shoelaceArea(samplePath(circlePath([1, 1], 2), 2000))).toBeCloseTo(4 * Math.PI, 3);
  });

  it('the closed spline passes through its control points and closes up', () => {
    const pts: [number, number][] = [[1, 0], [0, 1.5], [-1, 0], [0, -1]];
    const s = closedSplinePath(pts);
    pts.forEach((p, k) => {
      const [x, y] = s.r(k / pts.length);
      expect(x).toBeCloseTo(p[0], 12);
      expect(y).toBeCloseTo(p[1], 12);
    });
    const [dx, dy] = s.dr(0.3);
    const h = 1e-6;
    expect((s.r(0.3 + h)[0] - s.r(0.3 - h)[0]) / (2 * h)).toBeCloseTo(dx, 5);
    expect((s.r(0.3 + h)[1] - s.r(0.3 - h)[1]) / (2 * h)).toBeCloseTo(dy, 5);
  });

  it('point in polygon', () => {
    const tri: [number, number][] = [[0, 0], [4, 0], [0, 4]];
    expect(insidePolygon(tri, 1, 1)).toBe(true);
    expect(insidePolygon(tri, 3, 3)).toBe(false);
  });
});

describe('Green’s theorem, checked three independent ways', () => {
  it('∬ 1 dA over a disc is πR², by slices', () => {
    const disc = samplePath(circlePath([0.5, -0.2], 1.5), 1500);
    expect(regionIntegral(() => 1, disc)).toBeCloseTo(Math.PI * 2.25, 3);
  });

  it('rotation: ∮ F · dr = 2 × area for any closed curve', () => {
    const blob = polarCurvePath([0, 0], (t) => 1.5 + 0.4 * Math.cos(3 * t), (t) => -1.2 * Math.sin(3 * t));
    const area = Math.PI * (1.5 * 1.5 + 0.4 * 0.4 / 2);
    expect(circulation(rotation, blob)).toBeCloseTo(2 * area, 8);
  });

  it('circulation = ∬ curl, and outward flux = ∬ div, for a non-trivial field on a blob', () => {
    const blob = closedSplinePath([[1.6, 0], [0.8, 1.2], [-0.6, 1.4], [-1.5, 0.2], [-0.9, -1.1], [0.7, -1.3]]);
    const poly = samplePath(blob, 3000);
    const circ = circulation(wavy, blob);
    const curlInt = regionIntegral(wavy.curl, poly, 400);
    expect(Math.abs(circ - curlInt)).toBeLessThan(2e-3 * Math.max(1, Math.abs(circ)));
    const flux = outwardFlux(wavy, blob);
    const divInt = regionIntegral(wavy.divergence, poly, 400);
    expect(Math.abs(flux - divInt)).toBeLessThan(2e-3 * Math.max(1, Math.abs(flux)));
  });

  it('for a square, every version agrees to high accuracy', () => {
    const sq = squarePath([0.3, 0.1], 1);
    const poly = samplePath(sq, 4); // the corners are exact
    expect(circulation(wavy, sq)).toBeCloseTo(regionIntegral(wavy.curl, poly, 200), 6);
    expect(outwardFlux(wavy, sq)).toBeCloseTo(regionIntegral(wavy.divergence, poly, 200), 6);
  });
});

describe('tiles: inner edges cancel', () => {
  const disc = samplePath(circlePath([0, 0], 1.8), 600);
  const box = { x0: -2, y0: -2, size: 4 };

  it('the sum of tile circulations equals the boundary sum of the staircase', () => {
    for (const n of [4, 9, 20]) {
      const g = tileGrid(wavy, disc, box, n);
      expect(g.sum).toBeCloseTo(g.boundarySum, 10);
      const g2 = tileGrid(wavy, disc, box, n, 'flux');
      expect(g2.sum).toBeCloseTo(g2.boundarySum, 10);
    }
  });

  it('each tile’s circulation is about curl × its area, and the total tends to ∬ curl', () => {
    const g = tileGrid(rotation, disc, box, 16);
    const k = g.inside.findIndex((v) => v === 1);
    expect(g.tile[k]).toBeCloseTo(2 * g.h * g.h, 10);
    const exact = regionIntegral(wavy.curl, disc, 300);
    const err = (n: number) => Math.abs(tileGrid(wavy, disc, box, n).sum - exact);
    expect(err(64)).toBeLessThan(err(8));
  });

  it('counts edges: 4 per tile = 2 × interior + boundary', () => {
    const g = tileGrid(rotation, disc, box, 12);
    const tiles = g.inside.reduce((s, v) => s + v, 0);
    expect(4 * tiles).toBe(2 * g.interiorEdges + g.boundaryEdges);
  });
});
