import { describe, expect, it } from 'vitest';
import {
  type Circle,
  type Vec,
  DEG,
  angleAt,
  circleThrough,
  dist,
  perimeter,
  polar,
  power,
  regularPolygon,
  tangentPoints,
} from '@/lib/geometry/core';
import {
  ARCHIMEDES_LOWER,
  ARCHIMEDES_UPPER,
  arcSide,
  archRadius,
  archimedes,
  interiorAngles,
  oppositeAngleSums,
  polygonBounds,
  predictedInscribedAngle,
  projectOntoCircle,
  rollingWheel,
  secantThrough,
  sharedDecimals,
} from '@/lib/geometry/circles';

/** A small deterministic generator, so failures can be reproduced. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const onCircle = (c: Circle, t: number): Vec => ({ x: c.c.x + c.r * Math.cos(t), y: c.c.y + c.r * Math.sin(t) });

describe('inscribed angle theorem', () => {
  it('∠APB is half ∠AOB on the major arc and 180° minus half on the minor arc', () => {
    const rand = rng(1);
    let major = 0;
    let minor = 0;
    for (let k = 0; k < 2000; k++) {
      const circle = { c: { x: rand() * 10 - 5, y: rand() * 10 - 5 }, r: 0.2 + rand() * 5 };
      const A = onCircle(circle, rand() * 2 * Math.PI);
      const B = onCircle(circle, rand() * 2 * Math.PI);
      const P = onCircle(circle, rand() * 2 * Math.PI);
      const where = arcSide(A, B, P, circle.c);
      if (where === null || where === 'semicircle') continue;
      if (dist(A, B) < 1e-3 || dist(P, A) < 1e-3 || dist(P, B) < 1e-3) continue;
      const measured = angleAt(A, P, B);
      const central = angleAt(A, circle.c, B);
      const expected = where === 'major' ? central / 2 : Math.PI - central / 2;
      expect(Math.abs(measured - expected)).toBeLessThan(1e-9);
      expect(Math.abs((predictedInscribedAngle(A, B, P, circle.c) ?? NaN) - measured)).toBeLessThan(1e-9);
      if (where === 'major') major++;
      else minor++;
    }
    expect(major).toBeGreaterThan(500);
    expect(minor).toBeGreaterThan(200);
  });

  it('every angle in a semicircle is a right angle (Thales)', () => {
    const rand = rng(2);
    for (let k = 0; k < 500; k++) {
      const circle = { c: { x: rand() * 4 - 2, y: rand() * 4 - 2 }, r: 0.5 + rand() * 3 };
      const t = rand() * 2 * Math.PI;
      const A = onCircle(circle, t);
      const B = { x: 2 * circle.c.x - A.x, y: 2 * circle.c.y - A.y };
      const P = onCircle(circle, t + 0.01 + rand() * (Math.PI - 0.02) + (rand() < 0.5 ? Math.PI : 0));
      expect(arcSide(A, B, P, circle.c)).toBe('semicircle');
      expect(Math.abs(angleAt(A, P, B) - Math.PI / 2)).toBeLessThan(1e-9);
      expect(predictedInscribedAngle(A, B, P, circle.c)).toBe(Math.PI / 2);
    }
  });

  it('returns null rather than NaN for degenerate chords', () => {
    const O = { x: 0, y: 0 };
    const A = { x: 1, y: 0 };
    expect(arcSide(A, A, { x: 0, y: 1 }, O)).toBeNull();
    expect(predictedInscribedAngle(A, { x: 0, y: 1 }, A, O)).toBeNull();
  });

  it('projects onto the circle, leaving the centre alone', () => {
    const c = { c: { x: 1, y: 2 }, r: 3 };
    const p = projectOntoCircle({ x: 5, y: 5 }, c);
    expect(dist(p, c.c)).toBeCloseTo(3, 12);
    expect(projectOntoCircle(c.c, c)).toEqual(c.c);
  });
});

describe('cyclic quadrilaterals', () => {
  it('opposite angles add to 180° for four points in order round a circle', () => {
    const rand = rng(3);
    for (let k = 0; k < 1000; k++) {
      const circle = { c: { x: rand() * 4 - 2, y: rand() * 4 - 2 }, r: 0.5 + rand() * 3 };
      const ts = [rand(), rand(), rand(), rand()].map((t) => t * 2 * Math.PI).sort((a, b) => a - b);
      if (ts.some((t, i) => i > 0 && t - ts[i - 1] < 1e-3) || ts[0] + 2 * Math.PI - ts[3] < 1e-3) continue;
      const quad = ts.map((t) => onCircle(circle, t)) as [Vec, Vec, Vec, Vec];
      const sums = oppositeAngleSums(quad);
      expect(sums).not.toBeNull();
      expect(Math.abs(sums![0] - Math.PI)).toBeLessThan(1e-9);
      expect(Math.abs(sums![1] - Math.PI)).toBeLessThan(1e-9);
    }
  });

  it('moving a corner inside the circle makes its opposite pair add to more than 180°', () => {
    const circle = { c: { x: 0, y: 0 }, r: 2 };
    const A = onCircle(circle, 0.3);
    const B = onCircle(circle, 1.9);
    const C = onCircle(circle, 3.4);
    const D = onCircle(circle, 5.0);
    const inside = { x: D.x * 0.7, y: D.y * 0.7 };
    const outside = { x: D.x * 1.2, y: D.y * 1.2 };
    expect(oppositeAngleSums([A, B, C, inside])![1]).toBeGreaterThan(Math.PI + 0.01);
    expect(oppositeAngleSums([A, B, C, outside])![1]).toBeLessThan(Math.PI - 0.01);
  });

  it('interior angles of any simple polygon add to (n − 2)·180°, reflex corners included', () => {
    const dart: Vec[] = [{ x: 0, y: 0 }, { x: 4, y: 2 }, { x: 0, y: 4 }, { x: 1.5, y: 2 }];
    const a = interiorAngles(dart)!;
    expect(a.reduce((s, x) => s + x, 0)).toBeCloseTo(2 * Math.PI, 12);
    expect(a[3]).toBeGreaterThan(Math.PI);
    const clockwise = interiorAngles([...dart].reverse())!;
    expect(clockwise.reduce((s, x) => s + x, 0)).toBeCloseTo(2 * Math.PI, 12);
    const pentagon = regularPolygon(5, { x: 0, y: 0 }, 1);
    for (const x of interiorAngles(pentagon)!) expect(x).toBeCloseTo(108 * DEG, 12);
  });

  it('a crossed or collapsed quadrilateral has no interior angles', () => {
    const bow: [Vec, Vec, Vec, Vec] = [{ x: 0, y: 0 }, { x: 2, y: 2 }, { x: 2, y: 0 }, { x: 0, y: 2 }];
    expect(oppositeAngleSums(bow)).toBeNull();
    expect(interiorAngles([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }])).toBeNull();
    expect(interiorAngles([{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 2 }])).toBeNull();
  });
});

describe('power of a point', () => {
  it('PA × PB is the same for every line through P, inside and outside, and equals |OP² − r²|', () => {
    const rand = rng(4);
    let inside = 0;
    let outside = 0;
    for (let k = 0; k < 2000; k++) {
      const circle = { c: { x: rand() * 4 - 2, y: rand() * 4 - 2 }, r: 0.5 + rand() * 3 };
      const P = { x: circle.c.x + (rand() * 2 - 1) * 3 * circle.r, y: circle.c.y + (rand() * 2 - 1) * 3 * circle.r };
      const pw = power(P, circle);
      if (Math.abs(pw) < 1e-3) continue;
      const l1 = secantThrough(P, { x: P.x + Math.cos(rand() * 7), y: P.y + Math.sin(rand() * 7) }, circle);
      const l2 = secantThrough(P, { x: P.x + Math.cos(rand() * 7), y: P.y + Math.sin(rand() * 7) }, circle);
      if (!l1 || !l2 || l1.tangent || l2.tangent) continue;
      const tol = 1e-9 * Math.max(1, Math.abs(pw));
      expect(Math.abs(l1.product - l2.product)).toBeLessThan(tol);
      expect(Math.abs(l1.product - Math.abs(pw))).toBeLessThan(tol);
      expect(l1.nearDistance).toBeLessThanOrEqual(l1.farDistance);
      if (pw < 0) inside++;
      else outside++;
    }
    expect(inside).toBeGreaterThan(100);
    expect(outside).toBeGreaterThan(100);
  });

  it('the tangent squared equals the product along any secant (III.36)', () => {
    const rand = rng(5);
    for (let k = 0; k < 500; k++) {
      const circle = { c: { x: 0, y: 0 }, r: 0.5 + rand() * 3 };
      const P = polar(circle.r * (1.05 + rand() * 3), rand() * 7);
      const touching = tangentPoints(P, circle);
      expect(touching).toHaveLength(2);
      const t1 = dist(P, touching[0]);
      const t2 = dist(P, touching[1]);
      expect(Math.abs(t1 - t2)).toBeLessThan(1e-9);
      const along = secantThrough(P, touching[0], circle)!;
      expect(along.tangent).toBe(true);
      expect(Math.abs(along.product - t1 * t1)).toBeLessThan(1e-7 * Math.max(1, t1 * t1));
      // Radius ⊥ tangent.
      expect(Math.abs(angleAt(circle.c, touching[0], P) - Math.PI / 2)).toBeLessThan(1e-9);
      const secant = secantThrough(P, circle.c, circle)!;
      expect(Math.abs(secant.product - t1 * t1)).toBeLessThan(1e-9 * Math.max(1, t1 * t1));
    }
  });

  it('a line that misses the circle, or has no direction, gives null', () => {
    const circle = { c: { x: 0, y: 0 }, r: 1 };
    expect(secantThrough({ x: 3, y: 0 }, { x: 3, y: 1 }, circle)).toBeNull();
    expect(secantThrough({ x: 3, y: 0 }, { x: 3, y: 0 }, circle)).toBeNull();
  });
});

describe('the radius of an arch', () => {
  it('matches the circle through the chord’s ends and the top of the arc', () => {
    const rand = rng(6);
    for (let k = 0; k < 500; k++) {
      const c = 0.1 + rand() * 20;
      const h = 0.01 + rand() * 20; // includes arcs of more than a semicircle
      const circle = circleThrough({ x: -c / 2, y: 0 }, { x: c / 2, y: 0 }, { x: 0, y: h })!;
      expect(Math.abs(archRadius(c, h)! - circle.r)).toBeLessThan(1e-9 * Math.max(1, circle.r));
    }
  });

  it('a semicircle has h = r, and nonsense inputs give null', () => {
    expect(archRadius(4, 2)).toBeCloseTo(2, 12);
    expect(archRadius(4, 0)).toBeNull();
    expect(archRadius(0, 1)).toBeNull();
    expect(archRadius(-1, 1)).toBeNull();
    expect(archRadius(Number.NaN, 1)).toBeNull();
  });
});

describe('Archimedes and π', () => {
  const rows = archimedes(9); // 6 … 3072

  it('the recursion matches the measured perimeters of the polygons from 6 to 3072 sides', () => {
    expect(rows.map((r) => r.n)).toEqual([6, 12, 24, 48, 96, 192, 384, 768, 1536, 3072]);
    for (const row of rows) {
      const direct = polygonBounds(row.n)!;
      expect(Math.abs(row.lower - direct.lower)).toBeLessThan(1e-12);
      expect(Math.abs(row.upper - direct.upper)).toBeLessThan(1e-12);
      expect(Math.abs(row.lower - row.n * Math.sin(Math.PI / row.n))).toBeLessThan(1e-12);
      expect(Math.abs(row.upper - row.n * Math.tan(Math.PI / row.n))).toBeLessThan(1e-12);
    }
  });

  it('brackets π at every step, and the gap shrinks by about 4 each doubling', () => {
    for (let i = 0; i < rows.length; i++) {
      expect(rows[i].lower).toBeLessThan(Math.PI);
      expect(rows[i].upper).toBeGreaterThan(Math.PI);
      if (i > 0) {
        const ratio = (rows[i - 1].upper - rows[i - 1].lower) / (rows[i].upper - rows[i].lower);
        expect(ratio).toBeGreaterThan(3.99);
        expect(ratio).toBeLessThan(4.25);
      }
    }
  });

  it('at 96 sides the bounds lie inside Archimedes’ 3 10/71 and 3 1/7', () => {
    const at96 = rows.find((r) => r.n === 96)!;
    expect(at96.lower).toBeGreaterThan(ARCHIMEDES_LOWER);
    expect(at96.upper).toBeLessThan(ARCHIMEDES_UPPER);
    expect(ARCHIMEDES_LOWER).toBeLessThan(Math.PI);
    expect(ARCHIMEDES_UPPER).toBeGreaterThan(Math.PI);
    expect(sharedDecimals(at96.lower, at96.upper)).toBe(2);
  });

  it('Liu Hui’s 3072-gon pins π to 3.1415…', () => {
    const last = rows[rows.length - 1];
    expect(last.lower.toFixed(4)).toBe('3.1416');
    expect(sharedDecimals(last.lower, last.upper)).toBe(5);
  });

  it('polygon bounds bracket π for every n from 3 to 200 and reject nonsense', () => {
    for (let n = 3; n <= 200; n++) {
      const b = polygonBounds(n)!;
      expect(b.lower).toBeLessThan(Math.PI);
      expect(b.upper).toBeGreaterThan(Math.PI);
      expect(Number.isFinite(b.upper)).toBe(true);
    }
    expect(polygonBounds(2)).toBeNull();
    expect(polygonBounds(3.5)).toBeNull();
    expect(polygonBounds(3)!.upper).toBeCloseTo(3 * Math.sqrt(3), 12);
    expect(perimeter(regularPolygon(4, { x: 0, y: 0 }, 0.5))).toBeCloseTo(2 * Math.sqrt(2), 12);
  });

  it('counts shared decimals by cutting off, not rounding', () => {
    expect(sharedDecimals(3.1, 3.2)).toBe(0);
    expect(sharedDecimals(3.14, 3.15)).toBe(1);
    expect(sharedDecimals(3.1410, 3.1427)).toBe(2);
    expect(sharedDecimals(3.2, 3.1)).toBe(0);
    expect(sharedDecimals(Number.NaN, 4)).toBe(0);
    expect(sharedDecimals(Math.PI, Math.PI)).toBe(15);
  });
});

describe('a rolling wheel', () => {
  it('one turn of a wheel of diameter 1 lays down π, and the marker is back at the bottom', () => {
    const end = rollingWheel(1, Math.PI);
    expect(end.turned).toBeCloseTo(2 * Math.PI, 12);
    expect(end.marker.x).toBeCloseTo(Math.PI, 12);
    expect(end.marker.y).toBeCloseTo(0, 12);
    const start = rollingWheel(1, 0);
    expect(start.marker.x).toBeCloseTo(0, 12);
    expect(start.marker.y).toBeCloseTo(0, 12);
    const half = rollingWheel(1, Math.PI / 2);
    expect(half.marker.x).toBeCloseTo(Math.PI / 2, 12);
    expect(half.marker.y).toBeCloseTo(1, 12);
    // The marker is always on the rim.
    for (let s = 0; s <= Math.PI; s += 0.1) {
      const w = rollingWheel(1, s);
      expect(dist(w.marker, w.centre)).toBeCloseTo(0.5, 12);
    }
    expect(rollingWheel(0, 1).turned).toBe(0);
  });
});
