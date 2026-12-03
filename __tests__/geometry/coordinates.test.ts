import { describe, expect, it } from 'vitest';
import { type Vec, add, circumcentre, dist, distanceToLine, dot, intersectLines, length, polygonArea, projectOntoLine, scale, sub, vec } from '@/lib/geometry/core';
import {
  circumcentreBySolving,
  distanceToLineEq,
  footOnLine,
  formatFraction,
  formatGeneral,
  formatNumber,
  formatSlopeIntercept,
  lineThrough,
  medianFacts,
  parallelogramArea,
  parallelogramFacts,
  perpendicularBisector,
  perpendicularThrough,
  residual,
  semicircleFacts,
  slopeFraction,
  slopeOf,
  solveLines,
  varignon,
  vectorFacts,
} from '@/lib/geometry/coordinates';

/** A small deterministic generator, so failures can be replayed. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
const random = rng(20261126);
const pt = (spread = 10): Vec => vec((random() - 0.5) * 2 * spread, (random() - 0.5) * 2 * spread);
const gridPt = (spread = 6): Vec => vec(Math.round((random() - 0.5) * 2 * spread), Math.round((random() - 0.5) * 2 * spread));
const TOL = 1e-9;

describe('numbers', () => {
  it('formats numbers with a real minus sign and no negative zero', () => {
    expect(formatNumber(-2.5)).toBe('−2.5');
    expect(formatNumber(3)).toBe('3');
    expect(formatNumber(-0.001)).toBe('0');
    expect(formatNumber(1.234, 2)).toBe('1.23');
    expect(formatNumber(NaN)).toBe('—');
  });
  it('reduces fractions', () => {
    expect(formatFraction(6, 4)).toBe('3/2');
    expect(formatFraction(3, -6)).toBe('−1/2');
    expect(formatFraction(-8, -4)).toBe('2');
    expect(formatFraction(0, 5)).toBe('0');
    expect(formatFraction(1, 0)).toBe('—');
  });
});

describe('lines from two points', () => {
  it('contain both points, for random and whole-number points', () => {
    for (let i = 0; i < 500; i++) {
      const [p, q] = i % 2 ? [pt(), pt()] : [gridPt(), gridPt()];
      const line = lineThrough(p, q);
      if (dist(p, q) < 1e-9) {
        expect(line).toBeNull();
        continue;
      }
      expect(line).not.toBeNull();
      const scaleOf = Math.hypot(line!.a, line!.b);
      expect(Math.abs(residual(line!, p)) / scaleOf).toBeLessThan(TOL * 10);
      expect(Math.abs(residual(line!, q)) / scaleOf).toBeLessThan(TOL * 10);
    }
  });

  it('gives tidy whole-number coefficients with no common factor for grid points', () => {
    for (let i = 0; i < 300; i++) {
      const p = gridPt();
      const q = gridPt();
      const line = lineThrough(p, q);
      if (!line) continue;
      for (const v of [line.a, line.b, line.c]) expect(Number.isInteger(v)).toBe(true);
      const g = (x: number, y: number): number => (y ? g(y, x % y) : Math.abs(x));
      expect(g(g(line.a, line.b), line.c)).toBe(1);
      expect(line.a > 0 || (line.a === 0 && line.b > 0)).toBe(true);
    }
    expect(lineThrough(vec(0, 1), vec(2, 5))).toEqual({ a: 2, b: -1, c: -1 });
  });

  it('handles vertical and horizontal lines', () => {
    const vertical = lineThrough(vec(3, -2), vec(3, 4))!;
    expect(slopeOf(vertical)).toBeNull();
    expect(slopeFraction(vec(3, -2), vec(3, 4))).toBeNull();
    expect(formatGeneral(vertical)).toBe('x = 3');
    expect(formatSlopeIntercept(vertical)).toBe('x = 3');
    const horizontal = lineThrough(vec(-1, -2), vec(4, -2))!;
    expect(slopeOf(horizontal)).toBe(0);
    expect(formatGeneral(horizontal)).toBe('y = −2');
    expect(formatSlopeIntercept(horizontal)).toBe('y = −2');
  });

  it('prints the usual forms', () => {
    const line = lineThrough(vec(0, 1), vec(2, 5))!;
    expect(formatGeneral(line)).toBe('2x − y = −1');
    expect(formatSlopeIntercept(line)).toBe('y = 2x + 1');
    const third = lineThrough(vec(0, 0), vec(3, 2))!;
    expect(formatSlopeIntercept(third)).toBe('y = (2/3)x');
    expect(slopeFraction(vec(0, 0), vec(3, 2))).toBe('2/3');
    expect(formatSlopeIntercept(lineThrough(vec(1, 0), vec(0, 1))!)).toBe('y = −x + 1');
    expect(formatSlopeIntercept(lineThrough(vec(0, -1), vec(2, 0))!)).toBe('y = (1/2)x − 1');
    const decimal = lineThrough(vec(0, 0.5), vec(1, 1.5))!;
    expect(formatGeneral(decimal)).toBe('x − y = −0.5');
    expect(formatSlopeIntercept(decimal)).toBe('y = x + 0.5');
  });

  it('the slope–intercept form evaluates to points on the line', () => {
    for (let i = 0; i < 200; i++) {
      const line = lineThrough(pt(), pt())!;
      const m = slopeOf(line);
      if (m === null) continue;
      const c = line.c / line.b;
      const x = (random() - 0.5) * 10;
      expect(Math.abs(residual(line, vec(x, m * x + c)))).toBeLessThan(1e-7);
    }
  });
});

describe('perpendiculars and distance', () => {
  it('the distance formula agrees with distanceToLine', () => {
    for (let i = 0; i < 500; i++) {
      const a = pt();
      const b = pt();
      const p = pt();
      const line = lineThrough(a, b)!;
      expect(distanceToLineEq(p, line)).toBeCloseTo(distanceToLine(p, a, b), 9);
      const foot = footOnLine(p, line);
      expect(dist(foot, projectOntoLine(p, a, b))).toBeLessThan(1e-9);
    }
  });

  it('the perpendicular through P has slope −1/m and passes through P and the foot', () => {
    for (let i = 0; i < 300; i++) {
      const p = i % 2 ? pt() : gridPt();
      const line = lineThrough(i % 2 ? pt() : gridPt(), i % 2 ? pt() : gridPt());
      if (!line) continue;
      const perp = perpendicularThrough(p, line);
      expect(Math.abs(residual(perp, p))).toBeLessThan(1e-8);
      expect(Math.abs(residual(perp, footOnLine(p, line)))).toBeLessThan(1e-8);
      expect(Math.abs(line.a * perp.a + line.b * perp.b)).toBeLessThan(1e-9);
      const m1 = slopeOf(line);
      const m2 = slopeOf(perp);
      if (m1 !== null && m2 !== null && Math.abs(m1) > 1e-6) expect(m1 * m2).toBeCloseTo(-1, 9);
    }
  });

  it('the perpendicular bisector is the set of points equally far from both ends', () => {
    for (let i = 0; i < 300; i++) {
      const a = pt();
      const b = pt();
      const line = perpendicularBisector(a, b)!;
      const foot = footOnLine(pt(), line);
      expect(dist(foot, a) - dist(foot, b)).toBeCloseTo(0, 8);
    }
    expect(perpendicularBisector(vec(1, 1), vec(1, 1))).toBeNull();
  });
});

describe('two equations', () => {
  it('solving agrees with intersectLines', () => {
    for (let i = 0; i < 500; i++) {
      const [a, b, c, d] = [pt(), pt(), pt(), pt()];
      const s = solveLines(lineThrough(a, b)!, lineThrough(c, d)!);
      const x = intersectLines(a, b, c, d);
      if (s.kind === 'point' && x) expect(dist(s.point, x)).toBeLessThan(1e-7);
    }
  });

  it('works through the elimination with the numbers shown', () => {
    const s = solveLines({ a: 2, b: 1, c: 5 }, { a: 1, b: -1, c: 1 });
    expect(s).toEqual({ kind: 'point', point: vec(2, 1), det: -3, nx: -6, ny: -3 });
  });

  it('reports parallel and coincident lines', () => {
    const l1 = lineThrough(vec(0, 0), vec(2, 1))!;
    expect(solveLines(l1, lineThrough(vec(0, 1), vec(4, 3))!).kind).toBe('parallel');
    expect(solveLines(l1, lineThrough(vec(-2, -1), vec(6, 3))!).kind).toBe('same');
    expect(solveLines(lineThrough(vec(3, 0), vec(3, 1))!, lineThrough(vec(5, 0), vec(5, 2))!).kind).toBe('parallel');
    expect(solveLines(lineThrough(vec(0.1, 0.3), vec(1.7, 2.2))!, lineThrough(vec(0.9, 1.25), vec(2.5, 3.15))!).kind).toBe('same');
  });
});

describe('theorems by calculation', () => {
  it('the medians meet at the average of the vertices, two thirds along each', () => {
    for (let i = 0; i < 500; i++) {
      const [A, B, C] = [pt(), pt(), pt()];
      const f = medianFacts(A, B, C);
      expect(f.crossing).not.toBeNull();
      expect(dist(f.crossing!, f.average)).toBeLessThan(TOL * 100);
      for (const r of f.ratios!) expect(r).toBeCloseTo(2 / 3, 8);
    }
    expect(medianFacts(vec(0, 0), vec(1, 1), vec(2, 2)).crossing).toBeNull();
  });

  it('the diagonals of a parallelogram bisect each other', () => {
    for (let i = 0; i < 500; i++) {
      const f = parallelogramFacts(pt(), pt(), pt());
      expect(dist(f.midAC, f.midBD)).toBeLessThan(TOL);
      expect(dist(f.crossing!, f.midAC)).toBeLessThan(1e-7);
      expect(f.alongAC!).toBeCloseTo(0.5, 8);
    }
  });

  it('Varignon: the midpoints form a parallelogram of half the area, even when crossed', () => {
    const kinds = new Set<string>();
    for (let i = 0; i < 1000; i++) {
      const [A, B, C, D] = [pt(), pt(), pt(), pt()];
      const v = varignon(A, B, C, D);
      kinds.add(v.kind);
      expect(length(sub(v.PQ, v.SR))).toBeLessThan(TOL);
      expect(length(sub(v.QR, v.PS))).toBeLessThan(TOL);
      expect(length(sub(v.PQ, scale(sub(C, A), 0.5)))).toBeLessThan(TOL);
      // Signed areas always halve; for a simple quadrilateral that is the area itself.
      expect(v.innerArea).toBeCloseTo(v.quadArea / 2, 8);
      if (v.kind === 'convex' || v.kind === 'non-convex') expect(Math.abs(v.innerArea)).toBeCloseTo(Math.abs(polygonArea([A, B, C, D])) / 2, 8);
    }
    expect(kinds).toEqual(new Set(['convex', 'non-convex', 'crossed']));
    expect(varignon(vec(0, 0), vec(1, 0), vec(2, 0), vec(3, 0)).ratio).toBeNull();
    // A symmetric bow tie: two loops of equal area, shoelace area 0, and the midpoints squash flat.
    const bowTie = varignon(vec(0, 0), vec(2, 2), vec(2, 0), vec(0, 2));
    expect(bowTie.kind).toBe('crossed');
    expect(bowTie.ratio).toBeNull();
    expect(Math.abs(bowTie.innerArea)).toBeLessThan(1e-12);
  });

  it('the angle in a semicircle is a right angle: the dot product vanishes', () => {
    for (let i = 0; i < 500; i++) {
      const O = pt(3);
      const B = add(O, pt(5));
      const f = semicircleFacts(O, B, pt());
      if (f.angle === null) continue;
      expect(Math.abs(f.dot)).toBeLessThan(1e-9 * Math.max(1, f.r * f.r));
      expect(f.angle).toBeCloseTo(Math.PI / 2, 9);
      expect(dist(f.P, O)).toBeCloseTo(f.r, 9);
    }
    const end = semicircleFacts(vec(0, 0), vec(2, 0), vec(5, 0));
    expect(end.angle).toBeNull();
    expect(Number.isFinite(end.dot)).toBe(true);
    expect(semicircleFacts(vec(0, 0), vec(2, 0), vec(0, 0)).angle).toBeCloseTo(Math.PI / 2, 12);
  });

  it('solving two perpendicular bisectors gives the circumcentre, which lies on the third', () => {
    for (let i = 0; i < 500; i++) {
      const [A, B, C] = i % 2 ? [pt(), pt(), pt()] : [gridPt(), gridPt(), gridPt()];
      const f = circumcentreBySolving(A, B, C);
      const O = circumcentre(A, B, C);
      if (!f.centre || !O) {
        expect(f.centre === null).toBe(true);
        continue;
      }
      expect(dist(f.centre, O)).toBeLessThan(1e-6 * Math.max(1, length(O)));
      const [da, db, dc] = f.distances!;
      expect(Math.abs(da - db) / da).toBeLessThan(1e-8);
      expect(Math.abs(da - dc) / da).toBeLessThan(1e-8);
      expect(Math.abs(f.thirdResidual!) / da).toBeLessThan(1e-8);
    }
    const flat = circumcentreBySolving(vec(0, 0), vec(1, 1), vec(3, 3));
    expect(flat.centre).toBeNull();
    expect(flat.solution?.kind).toBe('parallel');
    expect(circumcentreBySolving(vec(0, 0), vec(0, 0), vec(3, 3)).centre).toBeNull();
  });
});

describe('vectors', () => {
  it('a·b = |a||b| cos θ, with θ from the directions, and arccos recovers θ', () => {
    for (let i = 0; i < 1000; i++) {
      const a = pt();
      const b = pt();
      const f = vectorFacts(a, b);
      expect(f.cosineForm!).toBeCloseTo(f.dot, 8);
      expect(f.fromDot!).toBeCloseTo(f.theta!, 6);
      expect(f.sineForm!).toBeCloseTo(f.area, 8);
    }
  });

  it('the projection is the signed length of the shadow, and its foot is the perpendicular foot', () => {
    for (let i = 0; i < 500; i++) {
      const a = pt();
      const b = pt();
      const f = vectorFacts(a, b);
      const foot = projectOntoLine(b, vec(0, 0), a);
      expect(dist(f.shadow!, foot)).toBeLessThan(1e-9);
      expect(Math.abs(f.projection!)).toBeCloseTo(length(foot), 9);
      expect(Math.sign(f.projection!)).toBe(Math.sign(dot(foot, a)));
      expect(f.projection!).toBeCloseTo(f.lb * Math.cos(f.theta!), 9);
    }
  });

  it('the sign of the dot product follows the angle', () => {
    expect(vectorFacts(vec(3, 1), vec(1, 2)).sign).toBe('acute');
    expect(vectorFacts(vec(3, 1), vec(-1, 3)).sign).toBe('right');
    expect(vectorFacts(vec(3, 1), vec(-2, 1)).sign).toBe('obtuse');
    for (let i = 0; i < 300; i++) {
      const f = vectorFacts(pt(), pt());
      expect(f.sign).toBe(f.theta! < Math.PI / 2 ? 'acute' : 'obtuse');
    }
  });

  it('the signed area aₓb_y − a_yb_x is the shoelace area of the parallelogram, positive anticlockwise', () => {
    for (let i = 0; i < 500; i++) {
      const a = pt();
      const b = pt();
      const f = vectorFacts(a, b);
      expect(parallelogramArea(a, b)).toBeCloseTo(f.area, 9);
      expect(Math.sign(f.area)).toBe(Math.sign(f.signed!));
    }
    expect(vectorFacts(vec(1, 0), vec(0, 1)).area).toBe(1);
    expect(vectorFacts(vec(0, 1), vec(1, 0)).area).toBe(-1);
  });

  it('the law of cosines is the dot product expanded', () => {
    for (let i = 0; i < 300; i++) {
      const a = pt();
      const b = pt();
      const d = sub(a, b);
      expect(dot(d, d)).toBeCloseTo(dot(a, a) + dot(b, b) - 2 * dot(a, b), 8);
    }
  });

  it('a zero vector has no angle, and nothing is NaN', () => {
    const f = vectorFacts(vec(0, 0), vec(2, 1));
    expect(f.theta).toBeNull();
    expect(f.projection).toBeNull();
    expect(f.sign).toBeNull();
    expect(f.dot).toBe(0);
    expect(f.area).toBe(0);
    const g = vectorFacts(vec(2, 1), vec(-4, -2));
    expect(g.theta).toBeCloseTo(Math.PI, 12);
    expect(g.sign).toBe('obtuse');
  });
});
