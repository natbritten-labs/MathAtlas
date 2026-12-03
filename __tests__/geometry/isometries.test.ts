import { describe, expect, it } from 'vitest';
import {
  DEG,
  type Line,
  type Vec,
  add,
  apply,
  classifyIsometry,
  compose,
  determinant,
  dilation,
  dist,
  distanceToLine,
  intersectLines,
  length,
  perimeter,
  polar,
  polygonArea,
  regularPolygon,
  rotation,
  scale,
  sub,
  vec,
} from '@/lib/geometry/core';
import {
  angleBetweenMirrors,
  areParallel,
  cayleyTable,
  composeReflections,
  cornersOf,
  elementWithPerm,
  enlargementFrom,
  findSymmetries,
  glideReflection,
  mapPoints,
  mirrorsFor,
  mirrorsMeetAt,
  predictThreeMirrors,
  predictTwoMirrors,
  reflectionChain,
  sameMap,
  spiralChain,
  spiralSimilarity,
  thenPerm,
} from '@/lib/geometry/isometries';

/** A small seeded generator, so failures repeat. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
const rand = rng(20261126);
const between = (lo: number, hi: number) => lo + (hi - lo) * rand();
const randomPoint = (r = 5): Vec => vec(between(-r, r), between(-r, r));
const lineThrough = (p: Vec, angle: number): Line => ({ a: p, b: add(p, polar(1.7, angle)) });
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

describe('two mirrors', () => {
  it('crossing at angle φ make a rotation about the crossing by 2φ', () => {
    for (let i = 0; i < 300; i++) {
      const P = randomPoint();
      const alpha = between(-Math.PI, Math.PI);
      const phi = between(0.05, Math.PI - 0.05);
      const l1 = lineThrough(add(P, polar(between(-3, 3), alpha)), alpha);
      const l2 = lineThrough(add(P, polar(between(-3, 3), alpha + phi)), alpha + phi);
      const iso = classifyIsometry(composeReflections([l1, l2]));
      expect(iso?.kind).toBe('rotation');
      if (iso?.kind !== 'rotation') continue;
      expect(dist(iso.centre, P)).toBeLessThan(1e-7);
      expect(Math.abs(wrap(iso.angle - 2 * phi))).toBeLessThan(1e-9);
      expect(angleBetweenMirrors(l1, l2)).toBeCloseTo(phi, 9);
      const predicted = predictTwoMirrors(l1, l2);
      expect(predicted?.kind).toBe('rotation');
      if (predicted?.kind === 'rotation') {
        expect(dist(predicted.centre, P)).toBeLessThan(1e-7);
        expect(Math.abs(wrap(predicted.angle - iso.angle))).toBeLessThan(1e-9);
      }
    }
  });

  it('parallel at gap d make a translation by 2d at right angles to them', () => {
    for (let i = 0; i < 300; i++) {
      const alpha = between(-Math.PI, Math.PI);
      const normal = polar(1, alpha + Math.PI / 2);
      const d = between(-4, 4);
      const P = randomPoint();
      const l1 = lineThrough(P, alpha);
      // The second line is given with its points the other way round: it is the same line.
      const Q = add(add(P, scale(normal, d)), polar(between(-3, 3), alpha));
      const l2: Line = { a: add(Q, polar(1.3, alpha)), b: Q };
      expect(areParallel(l1, l2)).toBe(true);
      const iso = classifyIsometry(composeReflections([l1, l2]));
      expect(iso?.kind).toBe('translation');
      if (iso?.kind !== 'translation') continue;
      expect(dist(iso.by, scale(normal, 2 * d))).toBeLessThan(1e-9);
      const predicted = predictTwoMirrors(l1, l2);
      expect(predicted?.kind).toBe('translation');
      if (predicted?.kind === 'translation') expect(dist(predicted.by, iso.by)).toBeLessThan(1e-9);
    }
  });

  it('the same mirror twice is the identity, and a degenerate mirror gives null', () => {
    const l: Line = { a: vec(1, 2), b: vec(3, -1) };
    expect(classifyIsometry(composeReflections([l, { a: l.b, b: l.a }]))?.kind).toBe('identity');
    expect(predictTwoMirrors(l, l)?.kind).toBe('identity');
    const point: Line = { a: vec(1, 1), b: vec(1, 1) };
    expect(predictTwoMirrors(l, point)).toBeNull();
    expect(angleBetweenMirrors(point, l)).toBeNull();
    expect(predictThreeMirrors(l, l, point)).toBeNull();
  });

  it('the chain of partial composites ends at the full composite', () => {
    const mirrors = [lineThrough(vec(0, 0), 0.3), lineThrough(vec(1, 2), 1.1), lineThrough(vec(-2, 1), 2)];
    const chain = reflectionChain(mirrors);
    expect(chain).toHaveLength(3);
    expect(sameMap(chain[2], composeReflections(mirrors))).toBe(true);
    expect(determinant(chain[0])).toBeCloseTo(-1, 12);
    expect(determinant(chain[1])).toBeCloseTo(1, 12);
    expect(sameMap(composeReflections([]), { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 })).toBe(true);
  });
});

describe('three mirrors', () => {
  it('always reverse orientation, and make a glide unless they meet in a point or are parallel', () => {
    for (let i = 0; i < 300; i++) {
      const mirrors = [0, 1, 2].map(() => lineThrough(randomPoint(), between(-Math.PI, Math.PI)));
      const m = composeReflections(mirrors);
      expect(determinant(m)).toBeCloseTo(-1, 9);
      const iso = classifyIsometry(m, 1e-7);
      const predicted = predictThreeMirrors(mirrors[0], mirrors[1], mirrors[2], 1e-7);
      expect(iso?.kind).toBe(predicted);
    }
  });

  it('through one point give a reflection in a line through that point', () => {
    for (let i = 0; i < 200; i++) {
      const X = randomPoint();
      const mirrors = [0, 1, 2].map(() => {
        const a = between(-Math.PI, Math.PI);
        return lineThrough(add(X, polar(between(-2, 2), a)), a);
      });
      expect(predictThreeMirrors(mirrors[0], mirrors[1], mirrors[2])).toBe('reflection');
      const meet = mirrorsMeetAt(mirrors[0], mirrors[1], mirrors[2]);
      expect(meet && dist(meet, X)).toBeLessThan(1e-7);
      const iso = classifyIsometry(composeReflections(mirrors), 1e-7);
      expect(iso?.kind).toBe('reflection');
      if (iso?.kind === 'reflection') expect(distanceToLine(X, iso.through, add(iso.through, iso.direction))).toBeLessThan(1e-7);
    }
  });

  it('all parallel give a reflection', () => {
    for (let i = 0; i < 100; i++) {
      const a = between(-Math.PI, Math.PI);
      const mirrors = [0, 1, 2].map(() => lineThrough(randomPoint(), a));
      expect(predictThreeMirrors(mirrors[0], mirrors[1], mirrors[2])).toBe('reflection');
      expect(mirrorsMeetAt(mirrors[0], mirrors[1], mirrors[2])).toBeNull();
      expect(classifyIsometry(composeReflections(mirrors), 1e-7)?.kind).toBe('reflection');
    }
  });
});

describe('mirrors for a motion', () => {
  it('compose back to the motion, with the expected number of mirrors', () => {
    for (let i = 0; i < 200; i++) {
      const near = randomPoint(3);
      const P = randomPoint(3);
      const Q = add(P, polar(1, between(-Math.PI, Math.PI)));
      const motions = [
        { m: { a: 1, b: 0, c: 0, d: 1, e: between(-3, 3), f: between(-3, 3) }, count: 2 },
        { m: rotation(between(-3, 3), P), count: 2 },
        { m: compose(rotation(0), glideReflection(P, Q, 0)), count: 1 },
        { m: glideReflection(P, Q, between(0.5, 3)), count: 3 },
      ];
      for (const { m, count } of motions) {
        const iso = classifyIsometry(m);
        expect(iso).not.toBeNull();
        const mirrors = mirrorsFor(iso!, near);
        expect(mirrors).toHaveLength(count);
        expect(sameMap(composeReflections(mirrors), m, 1e-7)).toBe(true);
      }
    }
    expect(mirrorsFor({ kind: 'identity' }, vec(0, 0))).toHaveLength(0);
  });

  it('a glide reflection is a reflection followed by a slide along the mirror', () => {
    const g = glideReflection(vec(0, 1), vec(2, 1), 1.5);
    expect(apply(g, vec(0, 3)).x).toBeCloseTo(1.5, 12);
    expect(apply(g, vec(0, 3)).y).toBeCloseTo(-1, 12);
    const iso = classifyIsometry(g);
    expect(iso?.kind).toBe('glide');
    if (iso?.kind === 'glide') expect(length(iso.by)).toBeCloseTo(1.5, 12);
  });
});

describe('symmetries of a polygon', () => {
  it('a regular n-gon has exactly 2n symmetries: the dihedral group Dₙ', () => {
    for (let n = 3; n <= 12; n++) {
      const poly = regularPolygon(n, randomPoint(2), between(1, 4), between(0, 6));
      const group = findSymmetries(poly)!;
      expect(group.elements).toHaveLength(2 * n);
      expect(group.family).toBe('D');
      expect(group.n).toBe(n);
      expect(group.elements[0].name).toBe('r_0');
      expect(group.elements[0].angle).toBe(0);
      group.elements.slice(1, n).forEach((s, k) => expect(s.angle).toBeCloseTo((2 * Math.PI * (k + 1)) / n, 9));
    }
  });

  it('a pinwheel has only its n rotations, a rectangle 4, a kite 2, a Z 2, a scalene triangle 1', () => {
    const pinwheel: Vec[] = [];
    for (let k = 0; k < 4; k++) {
      const t = (k * Math.PI) / 2;
      pinwheel.push(polar(1, t), polar(2.4, t + 0.35), polar(1, t + Math.PI / 2));
    }
    const pw = findSymmetries(pinwheel)!;
    expect(pw.elements).toHaveLength(4);
    expect(pw.family).toBe('C');

    const rect = findSymmetries([vec(-2, -1), vec(2, -1), vec(2, 1), vec(-2, 1)])!;
    expect(rect.elements).toHaveLength(4);
    expect(rect.family).toBe('D');
    expect(rect.n).toBe(2);

    const kite = findSymmetries([vec(0, 2), vec(-1, 0.5), vec(0, -2), vec(1, 0.5)])!;
    expect(kite.elements).toHaveLength(2);
    expect(kite.reflections).toBe(1);

    const z = findSymmetries([vec(-2, 2), vec(2, 2), vec(-1, -1.4), vec(2, -1.4), vec(2, -2), vec(-2, -2), vec(1, 1.4), vec(-2, 1.4)])!;
    expect(z.elements).toHaveLength(2);
    expect(z.family).toBe('C');

    const scalene = findSymmetries([vec(0, 0), vec(4, 0), vec(1, 2)])!;
    expect(scalene.elements).toHaveLength(1);
    expect(scalene.family).toBe('C');
    expect(scalene.n).toBe(1);
  });

  it('ignores extra vertices on a straight edge and repeated vertices', () => {
    const square = [vec(0, 0), vec(1, 0), vec(2, 0), vec(2, 2), vec(2, 2), vec(0, 2)];
    expect(cornersOf(square)).toHaveLength(4);
    expect(findSymmetries(square)!.elements).toHaveLength(8);
  });

  it('degenerate figures give null', () => {
    expect(findSymmetries([vec(0, 0), vec(1, 1)])).toBeNull();
    expect(findSymmetries([vec(1, 1), vec(1, 1), vec(1, 1)])).toBeNull();
    expect(findSymmetries([vec(0, 0), vec(1, 0), vec(2, 0)])).toBeNull();
    expect(findSymmetries([vec(0, 0), vec(NaN, 0), vec(2, 0)])).toBeNull();
  });

  it('the composition table is closed, has an identity and inverses, and matches composing the maps', () => {
    const shapes = [
      regularPolygon(3, vec(0, 0), 2),
      regularPolygon(4, vec(1, -1), 2),
      regularPolygon(6, vec(0, 0), 2, 0.2),
      [vec(-2, -1), vec(2, -1), vec(2, 1), vec(-2, 1)],
    ];
    for (const poly of shapes) {
      const g = findSymmetries(poly)!;
      const table = cayleyTable(g);
      const size = g.elements.length;
      for (let i = 0; i < size; i++) {
        expect(table[0][i]).toBe(i);
        expect(table[i][0]).toBe(i);
        expect(table[i].filter((j) => j === 0)).toHaveLength(1);
        expect(new Set(table[i]).size).toBe(size);
        for (let j = 0; j < size; j++) {
          const k = table[i][j];
          expect(k).toBeGreaterThanOrEqual(0);
          const composed = compose(g.elements[j].map, g.elements[i].map);
          expect(sameMap(composed, g.elements[k].map, 1e-7)).toBe(true);
        }
      }
      // Associativity, which a group table must have.
      for (let i = 0; i < size; i++)
        for (let j = 0; j < size; j++) for (let k = 0; k < size; k++) expect(table[table[i][j]][k]).toBe(table[i][table[j][k]]);
    }
  });

  it('in D₃ two reflections make a rotation, and the order matters', () => {
    const g = findSymmetries(regularPolygon(3, vec(0, 0), 2))!;
    const table = cayleyTable(g);
    const s1 = 3;
    const s2 = 4;
    expect(g.elements[table[s1][s2]].kind).toBe('rotation');
    expect(table[s1][s2]).not.toBe(table[s2][s1]);
    expect(elementWithPerm(g, thenPerm(g.elements[s1].perm, g.elements[s1].perm))).toBe(0);
  });
});

describe('enlargements and spiral similarities', () => {
  it('multiply lengths by |k| and areas by k², and k = −1 is a half-turn', () => {
    for (let i = 0; i < 200; i++) {
      const poly = [randomPoint(), randomPoint(), randomPoint(), randomPoint()];
      const O = randomPoint();
      const k = between(-3, 3);
      const image = mapPoints(dilation(k, O), poly);
      expect(perimeter(image)).toBeCloseTo(Math.abs(k) * perimeter(poly), 9);
      expect(Math.abs(polygonArea(image))).toBeCloseTo(k * k * Math.abs(polygonArea(poly)), 8);
      expect(sameMap(dilation(-1, O), rotation(Math.PI, O), 1e-12)).toBe(true);
    }
    const crushed = mapPoints(dilation(0, vec(1, 2)), [vec(0, 0), vec(3, 0), vec(0, 3)]);
    expect(polygonArea(crushed)).toBe(0);
  });

  it('the n-th image of a spiral similarity has size kⁿ and has turned nθ', () => {
    for (let i = 0; i < 100; i++) {
      const O = randomPoint(2);
      const theta = between(-Math.PI, Math.PI);
      const k = between(0.5, 1.4);
      const tri = [randomPoint(), randomPoint(), randomPoint()];
      const chain = spiralChain(tri, O, theta, k, 8);
      expect(chain).toHaveLength(9);
      const side0 = sub(tri[1], tri[0]);
      chain.forEach((img, n) => {
        const side = sub(img[1], img[0]);
        expect(length(side)).toBeCloseTo(k ** n * length(side0), 9);
        const expected = apply(compose(rotation(n * theta, O), dilation(k ** n, O)), tri[2]);
        expect(dist(img[2], expected)).toBeLessThan(1e-8);
      });
      expect(sameMap(spiralSimilarity(O, theta, k), compose(dilation(k, O), rotation(theta, O)), 1e-12)).toBe(true);
    }
  });

  it('the lines joining matching points of two enlarged figures meet at the true centre', () => {
    for (let i = 0; i < 300; i++) {
      const O = randomPoint();
      let k = between(-3, 3);
      if (Math.abs(k) < 0.1 || Math.abs(k - 1) < 0.05) k = 2;
      const tri = [randomPoint(), randomPoint(), randomPoint()];
      const img = mapPoints(dilation(k, O), tri);
      const found = enlargementFrom(tri[0], img[0], tri[1], img[1]);
      expect(found?.kind).toBe('enlargement');
      if (found?.kind !== 'enlargement') continue;
      expect(found.k).toBeCloseTo(k, 9);
      expect(dist(found.centre, O)).toBeLessThan(1e-7 * (1 + dist(O, tri[0])));
      const meet = intersectLines(tri[0], img[0], tri[1], img[1]);
      if (meet) {
        expect(dist(meet, O)).toBeLessThan(1e-5);
        expect(distanceToLine(meet, tri[2], img[2])).toBeLessThan(1e-5);
      }
    }
  });

  it('equal-sized copies are a translation, and pairs that do not fit give null', () => {
    const v = vec(2, -1);
    const t = enlargementFrom(vec(0, 0), v, vec(1, 1), add(vec(1, 1), v));
    expect(t?.kind).toBe('translation');
    if (t?.kind === 'translation') expect(dist(t.by, v)).toBeLessThan(1e-12);
    expect(enlargementFrom(vec(0, 0), vec(1, 0), vec(1, 0), vec(1, 2))).toBeNull();
    expect(enlargementFrom(vec(0, 0), vec(1, 0), vec(0, 0), vec(2, 0))).toBeNull();
    expect(enlargementFrom(vec(0, 0), vec(1, 1), vec(1, 0), vec(1, 1))).toBeNull();
  });

  it('rotations and enlargements about the same centre commute; about different centres they need not', () => {
    const r = rotation(40 * DEG, vec(1, 0));
    const d = dilation(2, vec(1, 0));
    expect(sameMap(compose(r, d), compose(d, r), 1e-12)).toBe(true);
    const d2 = dilation(2, vec(0, 3));
    expect(sameMap(compose(r, d2), compose(d2, r), 1e-6)).toBe(false);
  });
});
