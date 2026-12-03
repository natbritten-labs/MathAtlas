import { describe, expect, it } from 'vitest';
import {
  DEG,
  type Vec,
  angleAt,
  angles,
  apply,
  centroid,
  circleThrough,
  circumcentre,
  classifyIsometry,
  collinear,
  compose,
  determinant,
  dilation,
  dist,
  distanceToLine,
  distanceToSegment,
  heron,
  incircle,
  insidePolygon,
  intersectCircles,
  intersectLineCircle,
  intersectLines,
  intersectSegments,
  invert,
  isConvex,
  isSimplePolygon,
  midpoint,
  ninePointCircle,
  normalizeAngle,
  orientedAngle,
  orthocentre,
  perimeter,
  polygonArea,
  polygonCentroid,
  power,
  reflectInLine,
  reflection,
  regularPolygon,
  rotate,
  rotation,
  side,
  sides,
  signedArea2,
  tangentPoints,
  translation,
  vec,
  altitudeFoot,
  toDegrees,
  heading,
  unit,
} from '@/lib/geometry/core';

const close = (p: Vec, q: Vec, digits = 9) => {
  expect(p.x).toBeCloseTo(q.x, digits);
  expect(p.y).toBeCloseTo(q.y, digits);
};

/** A deterministic scatter of triangles, none degenerate. */
function triangles(count: number): [Vec, Vec, Vec][] {
  let s = 12345;
  const rnd = () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return (s / 2147483648) * 10 - 5;
  };
  const out: [Vec, Vec, Vec][] = [];
  while (out.length < count) {
    const t: [Vec, Vec, Vec] = [vec(rnd(), rnd()), vec(rnd(), rnd()), vec(rnd(), rnd())];
    if (Math.abs(signedArea2(...t)) > 0.5) out.push(t);
  }
  return out;
}

describe('angles', () => {
  it('measures unsigned and oriented angles', () => {
    expect(angleAt(vec(1, 0), vec(0, 0), vec(0, 1))).toBeCloseTo(Math.PI / 2, 12);
    expect(orientedAngle(vec(1, 0), vec(0, 1))).toBeCloseTo(Math.PI / 2, 12);
    expect(orientedAngle(vec(0, 1), vec(1, 0))).toBeCloseTo(-Math.PI / 2, 12);
    expect(angleAt(vec(1, 0), vec(0, 0), vec(-1, 0))).toBeCloseTo(Math.PI, 12);
    expect(angleAt(vec(0, 0), vec(0, 0), vec(1, 0))).toBe(0);
    expect(normalizeAngle(-Math.PI / 2)).toBeCloseTo(1.5 * Math.PI, 12);
    expect(toDegrees(Math.PI)).toBeCloseTo(180, 12);
    expect(heading(vec(0, 0), vec(-1, 0))).toBeCloseTo(Math.PI, 12);
    expect(unit(vec(0, 0))).toBeNull();
  });

  it('the angles of every triangle add up to 180°', () => {
    for (const t of triangles(200)) {
      const a = angles(...t);
      expect(a.A + a.B + a.C).toBeCloseTo(Math.PI, 10);
    }
  });

  it('rotates about a centre', () => {
    close(rotate(vec(2, 1), Math.PI / 2, vec(1, 1)), vec(1, 2));
  });
});

describe('lines and circles', () => {
  it('intersects lines and segments, and reports parallels', () => {
    close(intersectLines(vec(0, 0), vec(2, 2), vec(0, 2), vec(2, 0))!, vec(1, 1));
    expect(intersectLines(vec(0, 0), vec(1, 1), vec(0, 1), vec(1, 2))).toBeNull();
    expect(intersectSegments(vec(0, 0), vec(1, 1), vec(3, 0), vec(2, 1))).toBeNull();
    close(intersectSegments(vec(0, 0), vec(2, 0), vec(1, -1), vec(1, 1))!, vec(1, 0));
  });

  it('meets a circle in two points ordered along the line, one when tangent, none when it misses', () => {
    const c = { c: vec(0, 0), r: 1 };
    const two = intersectLineCircle(vec(-3, 0), vec(3, 0), c);
    expect(two).toHaveLength(2);
    close(two[0], vec(-1, 0));
    close(two[1], vec(1, 0));
    expect(intersectLineCircle(vec(-3, 1), vec(3, 1), c)).toHaveLength(1);
    expect(intersectLineCircle(vec(-3, 1.01), vec(3, 1.01), c)).toHaveLength(0);
  });

  it('meets another circle with the left-hand point first', () => {
    const pts = intersectCircles({ c: vec(0, 0), r: 1 }, { c: vec(1, 0), r: 1 });
    expect(pts).toHaveLength(2);
    close(pts[0], vec(0.5, Math.sqrt(3) / 2));
    close(pts[1], vec(0.5, -Math.sqrt(3) / 2));
    expect(intersectCircles({ c: vec(0, 0), r: 1 }, { c: vec(2, 0), r: 1 })).toHaveLength(1);
    expect(intersectCircles({ c: vec(0, 0), r: 1 }, { c: vec(3, 0), r: 1 })).toHaveLength(0);
    expect(intersectCircles({ c: vec(0, 0), r: 3 }, { c: vec(0.5, 0), r: 1 })).toHaveLength(0);
    expect(intersectCircles({ c: vec(0, 0), r: 1 }, { c: vec(0, 0), r: 1 })).toHaveLength(0);
  });

  it('finds the tangents from an outside point at right angles to the radius', () => {
    const circle = { c: vec(1, 2), r: 1.5 };
    const p = vec(5, 3);
    const touch = tangentPoints(p, circle);
    expect(touch).toHaveLength(2);
    for (const t of touch) {
      expect(dist(t, circle.c)).toBeCloseTo(circle.r, 10);
      expect(angleAt(p, t, circle.c)).toBeCloseTo(Math.PI / 2, 10);
      // Tangent length squared is the power of the point.
      expect(dist(p, t) ** 2).toBeCloseTo(power(p, circle), 10);
    }
    expect(tangentPoints(vec(1, 2.5), circle)).toHaveLength(0);
  });

  it('projects, reflects and measures distances', () => {
    expect(distanceToLine(vec(0, 3), vec(-1, 0), vec(1, 0))).toBeCloseTo(3, 12);
    expect(distanceToSegment(vec(3, 4), vec(-1, 0), vec(0, 0))).toBeCloseTo(5, 12);
    close(reflectInLine(vec(1, 0), vec(0, 0), vec(1, 1)), vec(0, 1));
    expect(side(vec(0, 1), vec(0, 0), vec(1, 0))).toBe(1);
    expect(side(vec(0, -1), vec(0, 0), vec(1, 0))).toBe(-1);
    expect(side(vec(2, 0), vec(0, 0), vec(1, 0))).toBe(0);
  });

  it('the intersecting chords theorem: PA·PB is the same for every chord through P', () => {
    const circle = { c: vec(0, 0), r: 2 };
    const P = vec(0.7, -0.4);
    for (let k = 0; k < 12; k++) {
      const d = vec(Math.cos(k * 0.5), Math.sin(k * 0.5));
      const [A, B] = intersectLineCircle(P, vec(P.x + d.x, P.y + d.y), circle);
      expect(dist(P, A) * dist(P, B)).toBeCloseTo(-power(P, circle), 10);
    }
  });
});

describe('triangle centres', () => {
  it('the circumcentre is equidistant from the vertices, the incentre from the sides', () => {
    for (const [A, B, C] of triangles(100)) {
      const O = circumcentre(A, B, C)!;
      expect(dist(O, A)).toBeCloseTo(dist(O, B), 8);
      expect(dist(O, A)).toBeCloseTo(dist(O, C), 8);
      const I = incircle(A, B, C)!;
      expect(distanceToLine(I.c, A, B)).toBeCloseTo(I.r, 8);
      expect(distanceToLine(I.c, B, C)).toBeCloseTo(I.r, 8);
      expect(distanceToLine(I.c, C, A)).toBeCloseTo(I.r, 8);
    }
  });

  it('the orthocentre lies on every altitude', () => {
    for (const [A, B, C] of triangles(100)) {
      const H = orthocentre(A, B, C)!;
      const scaleOf = Math.max(1, dist(H, A), dist(H, B), dist(H, C));
      for (const [P, Q, R] of [
        [A, B, C],
        [B, C, A],
        [C, A, B],
      ] as const) {
        // H − P is perpendicular to QR.
        const u = { x: H.x - P.x, y: H.y - P.y };
        const v = { x: R.x - Q.x, y: R.y - Q.y };
        expect((u.x * v.x + u.y * v.y) / (scaleOf * Math.hypot(v.x, v.y))).toBeCloseTo(0, 8);
      }
    }
  });

  it('Euler line: centroid, circumcentre and orthocentre are collinear with HG = 2GO', () => {
    for (const [A, B, C] of triangles(100)) {
      const G = centroid(A, B, C);
      const O = circumcentre(A, B, C)!;
      const H = orthocentre(A, B, C)!;
      close({ x: H.x - G.x, y: H.y - G.y }, { x: 2 * (G.x - O.x), y: 2 * (G.y - O.y) }, 7);
    }
  });

  it('the nine-point circle passes through the midpoints of the sides and the feet of the altitudes', () => {
    for (const [A, B, C] of triangles(60)) {
      const N = ninePointCircle(A, B, C)!;
      for (const p of [midpoint(A, B), midpoint(B, C), midpoint(C, A), altitudeFoot(A, B, C), altitudeFoot(B, C, A), altitudeFoot(C, A, B)]) {
        expect(dist(p, N.c) / N.r).toBeCloseTo(1, 7);
      }
    }
  });

  it('Heron’s formula agrees with the shoelace area, and is 0 for impossible sides', () => {
    for (const t of triangles(100)) {
      const { a, b, c } = sides(...t);
      expect(heron(a, b, c)).toBeCloseTo(Math.abs(polygonArea(t)), 8);
    }
    expect(heron(1, 2, 3)).toBe(0);
    expect(heron(1, 1, 5)).toBe(0);
    expect(heron(3, 4, 5)).toBeCloseTo(6, 12);
  });

  it('refuses degenerate triangles', () => {
    expect(circumcentre(vec(0, 0), vec(1, 1), vec(2, 2))).toBeNull();
    expect(incircle(vec(0, 0), vec(1, 1), vec(2, 2))).toBeNull();
    expect(collinear(vec(0, 0), vec(1, 1), vec(3, 3))).toBe(true);
    expect(circleThrough(vec(1, 0), vec(0, 1), vec(-1, 0))!.r).toBeCloseTo(1, 12);
  });
});

describe('polygons', () => {
  it('shoelace area, perimeter and centroid of a square and a regular polygon', () => {
    const square = [vec(0, 0), vec(2, 0), vec(2, 2), vec(0, 2)];
    expect(polygonArea(square)).toBeCloseTo(4, 12);
    expect(polygonArea([...square].reverse())).toBeCloseTo(-4, 12);
    expect(perimeter(square)).toBeCloseTo(8, 12);
    close(polygonCentroid(square), vec(1, 1));
    const hex = regularPolygon(6, vec(0, 0), 1);
    expect(polygonArea(hex)).toBeCloseTo((3 * Math.sqrt(3)) / 2, 12);
    // Archimedes: the 96-gon's half-perimeter squeezes π.
    expect(perimeter(regularPolygon(96, vec(0, 0), 1)) / 2).toBeLessThan(Math.PI);
    expect(perimeter(regularPolygon(96, vec(0, 0), 1)) / 2).toBeGreaterThan(3 + 10 / 71);
  });

  it('tells simple from self-crossing and convex from not', () => {
    const bow = [vec(0, 0), vec(2, 2), vec(2, 0), vec(0, 2)];
    expect(isSimplePolygon(bow)).toBe(false);
    const dart = [vec(0, 0), vec(2, 1), vec(4, 0), vec(2, 3)];
    expect(isSimplePolygon(dart)).toBe(true);
    expect(isConvex(dart)).toBe(false);
    expect(isConvex(regularPolygon(7, vec(0, 0), 1))).toBe(true);
    expect(insidePolygon(vec(2, 2), dart)).toBe(true);
    expect(insidePolygon(vec(2, 0.5), dart)).toBe(false);
  });
});

describe('transformations', () => {
  const P = [vec(0.3, 0.1), vec(2, -1), vec(-1.5, 0.7)];

  it('compose applies the first map first, and invert undoes', () => {
    const m = compose(translation(vec(1, 0)), rotation(Math.PI / 2));
    close(apply(m, vec(1, 0)), vec(1, 1));
    const inv = invert(m)!;
    for (const p of P) close(apply(inv, apply(m, p)), p);
    expect(invert(dilation(0))).toBeNull();
    expect(determinant(dilation(3))).toBeCloseTo(9, 12);
  });

  it('a reflection fixes its mirror and has determinant −1', () => {
    const r = reflection(vec(0, 1), vec(2, 2));
    close(apply(r, vec(0, 1)), vec(0, 1));
    close(apply(r, vec(4, 3)), vec(4, 3));
    expect(determinant(r)).toBeCloseTo(-1, 12);
    for (const p of P) close(apply(r, apply(r, p)), p);
  });

  it('two reflections in crossing mirrors make a rotation by twice the angle between them', () => {
    const O = vec(1, -0.5);
    const first = reflection(O, vec(O.x + 1, O.y));
    const second = reflection(O, vec(O.x + Math.cos(25 * DEG), O.y + Math.sin(25 * DEG)));
    const kind = classifyIsometry(compose(second, first))!;
    expect(kind.kind).toBe('rotation');
    if (kind.kind === 'rotation') {
      expect(kind.angle).toBeCloseTo(50 * DEG, 10);
      close(kind.centre, O);
    }
  });

  it('two reflections in parallel mirrors make a translation by twice the gap', () => {
    const kind = classifyIsometry(compose(reflection(vec(1.5, 0), vec(1.5, 1)), reflection(vec(0, 0), vec(0, 1))))!;
    expect(kind.kind).toBe('translation');
    if (kind.kind === 'translation') close(kind.by, vec(3, 0));
  });

  it('a reflection followed by a translation along its mirror is a glide; across it, a reflection', () => {
    const mirror = reflection(vec(0, 1), vec(1, 1));
    const glide = classifyIsometry(compose(translation(vec(2, 0)), mirror))!;
    expect(glide.kind).toBe('glide');
    if (glide.kind === 'glide') {
      close(glide.by, vec(2, 0));
      expect(glide.through.y).toBeCloseTo(1, 10);
    }
    const shifted = classifyIsometry(compose(translation(vec(0, 2)), mirror))!;
    expect(shifted.kind).toBe('reflection');
    if (shifted.kind === 'reflection') expect(shifted.through.y).toBeCloseTo(2, 10);
    expect(classifyIsometry(dilation(2))).toBeNull();
    expect(classifyIsometry(rotation(0))!.kind).toBe('identity');
  });

  it('classification reproduces the map it names', () => {
    const maps = [rotation(1.1, vec(2, -1)), compose(translation(vec(0.4, 2)), reflection(vec(1, 0), vec(2, 3))), translation(vec(-1, 2))];
    for (const m of maps) {
      const k = classifyIsometry(m)!;
      let rebuilt;
      if (k.kind === 'rotation') rebuilt = rotation(k.angle, k.centre);
      else if (k.kind === 'translation') rebuilt = translation(k.by);
      else if (k.kind === 'reflection') rebuilt = reflection(k.through, { x: k.through.x + k.direction.x, y: k.through.y + k.direction.y });
      else if (k.kind === 'glide')
        rebuilt = compose(translation(k.by), reflection(k.through, { x: k.through.x + k.direction.x, y: k.through.y + k.direction.y }));
      else rebuilt = rotation(0);
      for (const p of P) close(apply(rebuilt, p), apply(m, p), 9);
    }
  });
});
