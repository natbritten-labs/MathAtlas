import { describe, expect, it } from 'vitest';
import { DEG, type Vec, add, dist, intersectLines, perimeter, polygonArea, regularPolygon, scale, sub, vec } from '@/lib/geometry/core';
import {
  GREAT_PYRAMID,
  type Measures,
  type Triangle,
  candidates,
  congruent,
  cubeOfCubes,
  enlarge,
  exposedFaces,
  interceptRatios,
  measure,
  pinholeImage,
  similarityRatio,
  solve,
  squareCube,
  thalesMeasurement,
} from '@/lib/geometry/congruence';

/** A small seeded generator so failures can be reproduced. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** A random proper triangle, with no angle under 5°. */
function randomTriangle(r: () => number): Triangle {
  for (;;) {
    const t = { A: vec(r() * 10 - 5, r() * 10 - 5), B: vec(r() * 10 - 5, r() * 10 - 5), C: vec(r() * 10 - 5, r() * 10 - 5) };
    const m = measure(t);
    if (Math.min(m.A, m.B, m.C) > 5 * DEG && Math.min(m.a, m.b, m.c) > 0.5) return t;
  }
}

const allFinite = (t: Triangle) => [t.A, t.B, t.C].every((p) => Number.isFinite(p.x) && Number.isFinite(p.y));

describe('the facts that fix a triangle', () => {
  it('SSS, SAS, ASA, AAS and RHS each give exactly one triangle, congruent to the one the facts came from', () => {
    const r = rng(7);
    for (let i = 0; i < 400; i++) {
      const t = randomTriangle(r);
      const m = measure(t);
      const facts = [
        { kind: 'SSS', a: m.a, b: m.b, c: m.c },
        { kind: 'SAS', b: m.b, A: m.A, c: m.c },
        { kind: 'ASA', A: m.A, c: m.c, B: m.B },
        { kind: 'AAS', A: m.A, B: m.B, a: m.a },
      ] as const;
      for (const f of facts) {
        const s = solve(f);
        expect(s.kind, f.kind).toBe('triangles');
        const found = candidates(s);
        expect(found).toHaveLength(1);
        expect(allFinite(found[0])).toBe(true);
        expect(congruent(measure(found[0]), m, 1e-7), f.kind).toBe(true);
        // Standard position: A at the origin, B on the positive x-axis, C above.
        expect(found[0].A).toEqual({ x: 0, y: 0 });
        expect(found[0].B.y).toBe(0);
        expect(found[0].C.y).toBeGreaterThan(0);
      }
    }
  });

  it('RHS gives the one right-angled triangle with that hypotenuse and side', () => {
    const r = rng(11);
    for (let i = 0; i < 300; i++) {
      const c = 0.5 + r() * 6;
      const b = c * (0.02 + 0.96 * r());
      const found = candidates(solve({ kind: 'RHS', c, b }));
      expect(found).toHaveLength(1);
      const m = measure(found[0]);
      expect(m.C).toBeCloseTo(Math.PI / 2, 9);
      expect(m.c).toBeCloseTo(c, 9);
      expect(m.b).toBeCloseTo(b, 9);
      // The third side is Pythagoras’, though the solver never used it.
      expect(m.a).toBeCloseTo(Math.sqrt(c * c - b * b), 9);
    }
  });

  it('gives none when a side is as long as the other two together, or the angles reach 180°', () => {
    expect(solve({ kind: 'SSS', a: 7, b: 3, c: 3.5 })).toEqual({ kind: 'none', reason: 'side-too-long' });
    expect(solve({ kind: 'SSS', a: 6.5, b: 3, c: 3.5 })).toEqual({ kind: 'none', reason: 'side-too-long' });
    expect(solve({ kind: 'SSS', a: 6.4999, b: 3, c: 3.5 }).kind).toBe('triangles');
    expect(solve({ kind: 'ASA', A: 100 * DEG, c: 3, B: 80 * DEG })).toEqual({ kind: 'none', reason: 'angle-sum' });
    expect(solve({ kind: 'ASA', A: 120 * DEG, c: 3, B: 70 * DEG }).kind).toBe('none');
    expect(solve({ kind: 'AAS', A: 90 * DEG, B: 95 * DEG, a: 3 }).kind).toBe('none');
    expect(solve({ kind: 'SAS', b: 3, A: Math.PI, c: 2 }).kind).toBe('none');
    expect(solve({ kind: 'RHS', c: 3, b: 3 })).toEqual({ kind: 'none', reason: 'leg-not-shorter' });
    expect(solve({ kind: 'RHS', c: 3, b: 4 }).kind).toBe('none');
    for (const bad of [0, -1, NaN, Infinity]) {
      expect(solve({ kind: 'SSS', a: bad, b: 3, c: 3 })).toEqual({ kind: 'none', reason: 'not-positive' });
      expect(solve({ kind: 'SSA', A: 0.5, b: bad, a: 3 }).kind).toBe('none');
      expect(solve({ kind: 'AAA', A: bad, B: 1, C: 1 }).kind).toBe('none');
    }
  });
});

describe('SSA: an angle, the side beside it and the side opposite it', () => {
  /**
   * The predicted count. Put A at the corner and C at distance b along one
   * arm; C is h = b sin A above the other arm. A circle of radius a about C
   * misses that arm if a < h, touches it if a = h, and crosses it twice if
   * a > h. Both crossings are on the arm beyond A when a < b (the circle does
   * not contain A); when a ≥ b, A is inside or on the circle and only one is.
   * For A ≥ 90°, the foot of the perpendicular from C lies behind A, so there
   * is a triangle only when a > b, and then one.
   */
  function predicted(A: number, b: number, a: number): number {
    const h = b * Math.sin(A);
    if (A >= Math.PI / 2) return a > b ? 1 : 0;
    if (a < h) return 0;
    if (a === h) return 1;
    return a < b ? 2 : 1;
  }

  it('finds 0, 1 or 2 triangles exactly as predicted, over a random sweep', () => {
    const r = rng(3);
    const counts = [0, 0, 0];
    for (let i = 0; i < 3000; i++) {
      const A = (1 + r() * 178) * DEG;
      const b = 0.5 + r() * 6;
      const a = 0.2 + r() * 7;
      const h = b * Math.sin(A);
      // Skip inputs within rounding distance of a boundary; the boundaries are tested exactly below.
      if (Math.abs(a - h) < 1e-6 || Math.abs(a - b) < 1e-6) continue;
      const found = candidates(solve({ kind: 'SSA', A, b, a }));
      const n = predicted(A, b, a);
      expect(found.length).toBe(n);
      counts[n]++;
      for (const t of found) {
        const m = measure(t);
        expect(m.A).toBeCloseTo(A, 9);
        expect(m.b).toBeCloseTo(b, 9);
        expect(m.a).toBeCloseTo(a, 9);
      }
      if (n === 2) {
        // Two different triangles, not two copies of one: the third sides differ.
        expect(measure(found[0]).c).toBeLessThan(measure(found[1]).c - 1e-9);
        expect(congruent(measure(found[0]), measure(found[1]))).toBe(false);
      }
    }
    // The sweep reaches all three cases.
    expect(Math.min(...counts)).toBeGreaterThan(100);
  });

  it('handles the boundaries: a = b sin A (a right angle at B), a = b, and a right angle at A', () => {
    // A = 30°, b = 4: C is exactly 2 above the arm.
    const tangent = candidates(solve({ kind: 'SSA', A: 30 * DEG, b: 4, a: 2 }));
    expect(tangent).toHaveLength(1);
    expect(measure(tangent[0]).B).toBeCloseTo(Math.PI / 2, 6);
    expect(candidates(solve({ kind: 'SSA', A: 30 * DEG, b: 4, a: 1.999 }))).toHaveLength(0);
    expect(candidates(solve({ kind: 'SSA', A: 30 * DEG, b: 4, a: 2.001 }))).toHaveLength(2);
    // a = b: the second crossing is A itself, which is no triangle; the other is isosceles.
    const iso = candidates(solve({ kind: 'SSA', A: 40 * DEG, b: 3, a: 3 }));
    expect(iso).toHaveLength(1);
    expect(measure(iso[0]).B).toBeCloseTo(40 * DEG, 9);
    expect(candidates(solve({ kind: 'SSA', A: 40 * DEG, b: 3, a: 2.999 }))).toHaveLength(2);
    // A right angle at A: one triangle if a > b, none otherwise (the second crossing would need an obtuse angle).
    expect(candidates(solve({ kind: 'SSA', A: 90 * DEG, b: 3, a: 5 }))).toHaveLength(1);
    expect(measure(candidates(solve({ kind: 'SSA', A: 90 * DEG, b: 3, a: 5 }))[0]).c).toBeCloseTo(4, 9);
    expect(candidates(solve({ kind: 'SSA', A: 90 * DEG, b: 3, a: 3 }))).toHaveLength(0);
    expect(candidates(solve({ kind: 'SSA', A: 120 * DEG, b: 3, a: 2 }))).toHaveLength(0);
  });

  it('the two SSA triangles together make an isosceles triangle with apex C', () => {
    const r = rng(5);
    for (let i = 0; i < 200; i++) {
      const A = (5 + r() * 80) * DEG;
      const b = 1 + r() * 5;
      const h = b * Math.sin(A);
      const a = h + (b - h) * (0.05 + 0.9 * r());
      const [t1, t2] = candidates(solve({ kind: 'SSA', A, b, a }));
      // Both B’s are a from C, so C sits above the midpoint of B₁B₂ and the base angles are equal.
      expect(dist(t1.C, t1.B)).toBeCloseTo(dist(t2.C, t2.B), 9);
      expect(measure(t1).B + measure(t2).B).toBeCloseTo(Math.PI, 9);
    }
  });
});

describe('AAA: three angles fix the shape but not the size', () => {
  it('gives a family whose members are all similar, with side ratios matching', () => {
    const r = rng(13);
    for (let i = 0; i < 300; i++) {
      const A = (5 + r() * 120) * DEG;
      const B = (5 + r() * (170 - A / DEG)) * DEG;
      const C = Math.PI - A - B;
      if (C < 1 * DEG) continue;
      const s = solve({ kind: 'AAA', A, B, C });
      expect(s.kind).toBe('family');
      if (s.kind !== 'family') continue;
      const m1 = measure(s.unit);
      expect(m1.c).toBeCloseTo(1, 12);
      const k = 0.1 + r() * 10;
      const [P, Q, R] = enlarge([s.unit.A, s.unit.B, s.unit.C], k, vec(r() * 4, r() * 4));
      const mk = measure({ A: P, B: Q, C: R });
      expect(similarityRatio(m1, mk, 1e-7)).toBeCloseTo(k, 9);
      expect(mk.a / mk.b).toBeCloseTo(m1.a / m1.b, 9);
      expect(mk.A).toBeCloseTo(A, 9);
      expect(congruent(m1, mk)).toBe(k > 0.999999 && k < 1.000001);
    }
  });

  it('gives none when the angles do not make 180°', () => {
    expect(solve({ kind: 'AAA', A: 60 * DEG, B: 60 * DEG, C: 61 * DEG })).toEqual({ kind: 'none', reason: 'angle-sum' });
    expect(solve({ kind: 'AAA', A: 60 * DEG, B: 60 * DEG, C: 59 * DEG }).kind).toBe('none');
  });

  it('tells similar from not similar', () => {
    const t = measure({ A: vec(0, 0), B: vec(4, 0), C: vec(1, 3) });
    const u: Measures = { ...t, a: t.a * 2, b: t.b * 2, c: t.c * 2 };
    expect(similarityRatio(t, u)).toBeCloseTo(2, 12);
    expect(similarityRatio(t, { ...u, a: u.a + 0.1 })).toBeNull();
    expect(similarityRatio(t, { ...u, A: u.A + 0.01 })).toBeNull();
  });
});

describe('enlargement', () => {
  it('multiplies perimeters by k, areas by k² and volumes by k³', () => {
    const r = rng(17);
    for (let i = 0; i < 300; i++) {
      const n = 3 + Math.floor(r() * 7);
      // A random star-shaped polygon (simple, so the shoelace area is its area).
      const pts: Vec[] = Array.from({ length: n }, (_, j) => {
        const t = (2 * Math.PI * (j + 0.3 * r())) / n;
        const rad = 0.5 + r() * 2;
        return vec(rad * Math.cos(t), rad * Math.sin(t));
      });
      const k = 0.25 + r() * 3.75;
      const img = enlarge(pts, k, vec(r() * 6 - 3, r() * 6 - 3));
      expect(perimeter(img) / perimeter(pts)).toBeCloseTo(k, 9);
      expect(polygonArea(img) / polygonArea(pts)).toBeCloseTo(k * k, 9);
    }
    const square = regularPolygon(4, vec(0, 0), Math.SQRT1_2, Math.PI / 4);
    expect(polygonArea(enlarge(square, 3, vec(5, 5)))).toBeCloseTo(9, 12);
  });

  it('counts k³ unit cubes in a cube of side k, with 6k² faces showing', () => {
    for (let k = 1; k <= 8; k++) {
      const cells = cubeOfCubes(k);
      expect(cells).toHaveLength(k ** 3);
      expect(exposedFaces(cells)).toBe(6 * k * k);
    }
    expect(cubeOfCubes(0)).toHaveLength(0);
    // Two cubes side by side share a face: 10 faces show, not 12.
    expect(exposedFaces([[0, 0, 0], [1, 0, 0]])).toBe(10);
  });

  it('the square–cube law: weight k³, strength k², margin falling as 1/k', () => {
    for (const k of [0.25, 0.5, 1, 2, 4, 9.99, 10, 10.01, 16]) {
      const s = squareCube(k, 10);
      expect(s.weight).toBeCloseTo(k ** 3, 9);
      expect(s.strength).toBeCloseTo(k ** 2, 9);
      expect(s.margin).toBeCloseTo(10 / k, 9);
      expect(s.legThickness).toBe(1);
      expect(s.breaks).toBe(k > 10);
      // Legs √k times thicker, relative to the body, keep the margin.
      const t = squareCube(k, 10, true);
      expect(t.margin).toBeCloseTo(10, 9);
      expect(t.legThickness).toBeCloseTo(Math.sqrt(k), 9);
      expect(t.breaks).toBe(false);
    }
    // A leg’s cross-section, measured as a polygon, grows as the square of its width.
    const disc = regularPolygon(64, vec(0, 0), 1);
    expect(polygonArea(enlarge(disc, 3, vec(0, 0))) / polygonArea(disc)).toBeCloseTo(9, 12);
  });
});

describe('similar triangles at work', () => {
  it('Thales’ shadow gives the pyramid’s height for every Sun elevation from 10° to 80°', () => {
    for (let e = 10; e <= 80; e += 0.5) {
      const m = thalesMeasurement(e * DEG);
      expect(m).not.toBeNull();
      if (!m) continue;
      expect(m.height).toBeCloseTo(GREAT_PYRAMID.height, 9);
      expect(m.fromCentre).toBeCloseTo(m.beyond + GREAT_PYRAMID.base / 2, 12);
      expect(Number.isFinite(m.stickShadow) && m.stickShadow > 0).toBe(true);
    }
    // At 45° every shadow is as long as its object: the moment in the story.
    const at45 = thalesMeasurement(45 * DEG);
    expect(at45?.stickShadow).toBeCloseTo(1, 12);
    expect(at45?.fromCentre).toBeCloseTo(146.6, 9);
    // The shadow falls on the pyramid itself once the Sun is steeper than the faces.
    const steep = Math.atan2(GREAT_PYRAMID.height, GREAT_PYRAMID.base / 2) / DEG;
    expect(thalesMeasurement((steep - 1) * DEG)!.beyond).toBeGreaterThan(0);
    expect(thalesMeasurement((steep + 1) * DEG)!.beyond).toBeLessThan(0);
    for (const e of [0, 90, -5, 95, NaN]) expect(thalesMeasurement(e * DEG)).toBeNull();
  });

  it('the intercept theorem: the three ratios agree exactly when the cutting lines are parallel', () => {
    const r = rng(19);
    for (let i = 0; i < 300; i++) {
      const O = vec(r() * 4 - 2, r() * 4 - 2);
      const u = vec(Math.cos(r() * 6.28), Math.sin(r() * 6.28));
      let v = vec(Math.cos(r() * 6.28), Math.sin(r() * 6.28));
      if (Math.abs(u.x * v.y - u.y * v.x) < 0.2) v = vec(-u.y, u.x);
      const A = add(O, scale(u, 0.5 + r() * 3));
      const B = add(O, scale(v, 0.5 + r() * 3));
      const A2 = add(O, scale(u, 0.5 + r() * 6));
      // B′ where the parallel to AB through A′ meets the second ray.
      const B2 = intersectLines(A2, add(A2, sub(B, A)), O, add(O, v))!;
      const q = interceptRatios(O, A, B, A2, B2)!;
      expect(q.second).toBeCloseTo(q.first, 9);
      expect(q.across).toBeCloseTo(q.first, 9);
      // Tilt the second line and the ratios part company.
      const tilted = add(B2, scale(v, 0.3));
      const t = interceptRatios(O, A, B, A2, tilted)!;
      expect(Math.abs(t.second - t.first)).toBeGreaterThan(1e-3);
    }
    expect(interceptRatios(vec(0, 0), vec(0, 0), vec(1, 0), vec(2, 0), vec(3, 0))).toBeNull();
  });

  it('a pinhole camera: image height ÷ depth = object height ÷ distance', () => {
    const r = rng(23);
    for (let i = 0; i < 300; i++) {
      const d = 0.5 + r() * 8;
      const H = 0.2 + r() * 4;
      const f = 0.2 + r() * 3;
      const img = pinholeImage(vec(-d, 0), vec(-d, H), vec(0, 0), f)!;
      const h = img.foot.y - img.top.y;
      expect(h).toBeGreaterThan(0); // upside down
      expect(h / f).toBeCloseTo(H / d, 9);
    }
    // A ray parallel to the screen never lands on it.
    expect(pinholeImage(vec(0, -1), vec(0, 1), vec(0, 0), 2)).toBeNull();
  });
});
