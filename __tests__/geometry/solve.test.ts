import { describe, expect, it } from 'vitest';
import { DEG, circleThrough, heron, vec } from '@/lib/geometry/core';
import { type Facts, type Measures, type Triangle, candidates, congruent, measure, solve } from '@/lib/geometry/congruence';
import {
  type Given,
  type Outcome,
  angleFromSides,
  cosineLaw,
  deg,
  euclidSquares,
  num,
  place,
  sineLaw,
  solveTriangle,
  ssaCases,
  ssaCount,
} from '@/lib/geometry/solve';

/** A small seeded generator so failures can be reproduced. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** A random proper triangle, with no angle under 3°. */
function randomTriangle(r: () => number): Triangle {
  for (;;) {
    const t = { A: vec(r() * 10 - 5, r() * 10 - 5), B: vec(r() * 10 - 5, r() * 10 - 5), C: vec(r() * 10 - 5, r() * 10 - 5) };
    const m = measure(t);
    if (Math.min(m.A, m.B, m.C) > 3 * DEG && Math.min(m.a, m.b, m.c) > 0.3) return t;
  }
}

function factsOf(kind: Given['kind'], m: Measures): Given {
  switch (kind) {
    case 'SSS':
      return { kind, a: m.a, b: m.b, c: m.c };
    case 'SAS':
      return { kind, b: m.b, A: m.A, c: m.c };
    case 'ASA':
      return { kind, A: m.A, c: m.c, B: m.B };
    case 'AAS':
      return { kind, A: m.A, B: m.B, a: m.a };
    case 'SSA':
      return { kind, A: m.A, b: m.b, a: m.a };
  }
}

const KINDS: Given['kind'][] = ['SSS', 'SAS', 'ASA', 'AAS', 'SSA'];

const solutions = (o: Outcome) => (o.kind === 'solved' ? o.solutions : []);

function allFinite(o: Outcome): boolean {
  return solutions(o).every((s) => [s.m.a, s.m.b, s.m.c, s.m.A, s.m.B, s.m.C, s.heron, s.halfAbSinC, s.height].every(Number.isFinite));
}

function close(m: Measures, n: Measures, tol: number): boolean {
  const size = Math.max(1, m.a, m.b, m.c);
  return (
    Math.abs(m.a - n.a) <= tol * size &&
    Math.abs(m.b - n.b) <= tol * size &&
    Math.abs(m.c - n.c) <= tol * size &&
    Math.abs(m.A - n.A) <= tol &&
    Math.abs(m.B - n.B) <= tol &&
    Math.abs(m.C - n.C) <= tol
  );
}

describe('solving from three facts', () => {
  it('recovers the other three measurements of random triangles to 1e-9', () => {
    const r = rng(1);
    for (let i = 0; i < 400; i++) {
      const m = measure(randomTriangle(r));
      for (const kind of KINDS) {
        const out = solveTriangle(factsOf(kind, m));
        expect(out.kind).toBe('solved');
        const found = solutions(out);
        expect(found.some((s) => close(s.m, m, 1e-9))).toBe(true);
        for (const s of found) {
          expect(Math.abs(s.m.A + s.m.B + s.m.C - Math.PI)).toBeLessThan(1e-12);
          expect(s.steps.length).toBeGreaterThanOrEqual(3);
          for (const step of s.steps) {
            expect(Number.isFinite(step.value)).toBe(true);
            expect(step.text).not.toMatch(/NaN|Infinity/);
            expect(Math.abs(step.value - s.m[step.finds])).toBeLessThan(1e-12 * Math.max(1, s.m[step.finds]));
          }
        }
        if (kind !== 'SSA') expect(found).toHaveLength(1);
      }
    }
  });

  it('finds the same triangles as the geometric constructions in congruence.ts, in number and shape', () => {
    const r = rng(2);
    for (let i = 0; i < 400; i++) {
      const m = measure(randomTriangle(r));
      for (const kind of KINDS) {
        const facts = factsOf(kind, m);
        const trig = solutions(solveTriangle(facts)).map((s) => s.m);
        const geo = candidates(solve(facts as Facts)).map(measure);
        expect(trig.length).toBe(geo.length);
        for (const g of geo) expect(trig.some((t) => congruent(t, g, 1e-7))).toBe(true);
      }
    }
  });

  it('agrees with congruence.ts on SSA counts across the whole range of the opposite side', () => {
    for (const A of [20, 45, 70, 90, 110, 150]) {
      for (let a = 0.05; a < 8; a += 0.0731) {
        const facts = { kind: 'SSA' as const, A: A * DEG, b: 4, a };
        expect(ssaCount(facts.A, facts.b, a)).toBe(candidates(solve(facts)).length);
      }
    }
  });

  it('places a solution with the measured sides and angles', () => {
    const out = solveTriangle({ kind: 'ASA', A: 50 * DEG, c: 5, B: 60 * DEG });
    const s = solutions(out)[0];
    expect(close(measure(place(s.m)), s.m, 1e-12)).toBe(true);
  });

  it('writes the steps in words with the numbers put in', () => {
    const s = solutions(solveTriangle({ kind: 'AAS', A: 40 * DEG, B: 65 * DEG, a: 5 }))[0];
    expect(s.steps[0].text).toBe('The angles add to 180°, so C = 180° − 40° − 65° = 75°.');
    expect(s.steps[1].rule).toBe('sines');
    expect(s.steps[1].text).toContain(`${num(s.m.b)} units`);
    const metres = solutions(solveTriangle({ kind: 'ASA', A: 62 * DEG, c: 500, B: 71 * DEG }, { unit: 'm', sideDigits: 1 }))[0];
    expect(metres.steps[1].text).toContain(`${num(metres.m.a, 1)} m`);
  });
});

describe('SSA: none, one or two', () => {
  const A = 30 * DEG;
  const b = 6;
  const h = b * Math.sin(A);

  it('gives one right-angled triangle when a is exactly b sin A', () => {
    const out = solveTriangle({ kind: 'SSA', A, b, a: h });
    const s = solutions(out);
    expect(s).toHaveLength(1);
    expect(s[0].m.B).toBe(Math.PI / 2);
    expect(Math.abs(s[0].m.c - b * Math.cos(A))).toBeLessThan(1e-12);
  });

  it('gives none just below the height, two just above, two up to b, and one from b on', () => {
    expect(ssaCount(A, b, h * (1 - 1e-6))).toBe(0);
    expect(ssaCount(A, b, h * (1 + 1e-6))).toBe(2);
    expect(ssaCount(A, b, (h + b) / 2)).toBe(2);
    expect(ssaCount(A, b, b * (1 - 1e-6))).toBe(2);
    expect(ssaCount(A, b, b)).toBe(1);
    expect(ssaCount(A, b, b * (1 + 1e-6))).toBe(1);
    expect(ssaCount(A, b, 3 * b)).toBe(1);
    expect(ssaCount(A, b, 0.5)).toBe(0);
  });

  it('gives two triangles whose angles at B add to 180°, the acute one first', () => {
    const s = solutions(solveTriangle({ kind: 'SSA', A, b, a: 4 }));
    expect(s).toHaveLength(2);
    expect(s[0].m.B).toBeLessThan(Math.PI / 2);
    expect(Math.abs(s[0].m.B + s[1].m.B - Math.PI)).toBeLessThan(1e-12);
    expect(s[0].steps[0].text).toContain('Two angles have that sine');
  });

  it('needs a longer than b when the given angle is 90° or more', () => {
    for (const angle of [90, 120, 170]) {
      expect(ssaCount(angle * DEG, 4, 3.9)).toBe(0);
      expect(ssaCount(angle * DEG, 4, 4)).toBe(0);
      expect(ssaCount(angle * DEG, 4, 4.1)).toBe(1);
    }
  });

  it('reports the boundaries', () => {
    expect(ssaCases(A, b)).toEqual({ height: h, upper: b, acute: true });
    expect(ssaCases(100 * DEG, b).acute).toBe(false);
  });
});

describe('the laws themselves', () => {
  it('law of sines: each ratio equals the circumcircle’s diameter 2R', () => {
    const r = rng(3);
    for (let i = 0; i < 300; i++) {
      const t = randomTriangle(r);
      const law = sineLaw(t.A, t.B, t.C);
      expect(law).not.toBeNull();
      if (!law) continue;
      const R = circleThrough(t.A, t.B, t.C)!.r;
      for (const k of ['a', 'b', 'c'] as const) expect(Math.abs(law.ratios[k] - 2 * R)).toBeLessThan(1e-9 * R);
      expect(Math.abs(law.diameter - 2 * R)).toBeLessThan(1e-9 * R);
    }
  });

  it('law of sines proof: angle BCB′ is 90° and the angle at B′ is A or 180° − A', () => {
    const r = rng(4);
    let obtuse = 0;
    for (let i = 0; i < 300; i++) {
      const t = randomTriangle(r);
      const law = sineLaw(t.A, t.B, t.C)!;
      const m = measure(t);
      const w = law.witness;
      if (w.angleAtBprime === null || w.angleAtC === null) continue;
      expect(Math.abs(w.angleAtC - Math.PI / 2)).toBeLessThan(1e-7);
      const expected = w.sameSide ? m.A : Math.PI - m.A;
      expect(Math.abs(w.angleAtBprime - expected)).toBeLessThan(1e-7);
      expect(w.sameSide).toBe(m.A < Math.PI / 2);
      if (!w.sameSide) obtuse++;
      expect(Math.abs(law.diameter * Math.sin(w.angleAtBprime) - m.a)).toBeLessThan(1e-9 * law.diameter);
    }
    expect(obtuse).toBeGreaterThan(10);
  });

  it('law of sines: B′ is C when A is a right angle, and points in a line give null', () => {
    const law = sineLaw(vec(0, 0), vec(4, 0), vec(0, 3))!;
    expect(law.witness.angleAtBprime).toBeNull();
    expect(Math.abs(law.ratios.a - 5)).toBeLessThan(1e-12);
    expect(sineLaw(vec(0, 0), vec(1, 1), vec(2, 2))).toBeNull();
    expect(sineLaw(vec(0, 0), vec(0, 0), vec(2, 2))).toBeNull();
  });

  it('law of cosines reduces to Pythagoras at 90° and matches the coordinates at every angle', () => {
    const right = cosineLaw(3, 4, 90 * DEG);
    expect(Math.abs(right.c2 - 25)).toBeLessThan(1e-12);
    expect(Math.abs(right.correction)).toBeLessThan(1e-12);
    for (let C = 1; C < 180; C += 7) {
      const law = cosineLaw(3, 5, C * DEG);
      const direct = (3 * Math.cos(C * DEG) - 5) ** 2 + (3 * Math.sin(C * DEG)) ** 2;
      expect(Math.abs(law.c2 - direct)).toBeLessThan(1e-12 * direct + 1e-13);
      expect(Math.abs(law.c2 - (law.sumOfSquares - law.correction))).toBeLessThan(1e-12);
    }
  });

  it('finds an angle from three sides, and refuses sides that cannot meet', () => {
    const r = angleFromSides(3, 4, 5)!;
    expect(Math.abs(r.C - Math.PI / 2)).toBeLessThan(1e-12);
    expect(Math.abs(r.cosC)).toBeLessThan(1e-12);
    const e = angleFromSides(2, 2, 2)!;
    expect(Math.abs(e.C - 60 * DEG)).toBeLessThan(1e-12);
    expect(angleFromSides(1, 2, 3)).toBeNull();
    expect(angleFromSides(1, 2, 4)).toBeNull();
  });

  it('finds a tiny angle accurately where arccos would not', () => {
    // A needle: sides 1, 1 and 1e-7 between them, so C is about 1e-7 radians.
    const c = 2 * Math.sin(0.5e-7);
    const s = solutions(solveTriangle({ kind: 'SSS', a: 1, b: 1, c }))[0];
    expect(Math.abs(s.m.C - 1e-7) / 1e-7).toBeLessThan(1e-8);
    const viaArccos = Math.acos((1 + 1 - c * c) / 2);
    expect(Math.abs(viaArccos - 1e-7) / 1e-7).toBeGreaterThan(1e-4);
  });

  it('Euclid’s rectangles: the pieces match in pairs, and fill the squares', () => {
    const r = rng(5);
    for (let i = 0; i < 300; i++) {
      const t = randomTriangle(r);
      const m = measure(t);
      const sq = euclidSquares(t.A, t.B, t.C)!;
      const area = (k: 'a' | 'b' | 'c', near: 'A' | 'B' | 'C') => sq[k].pieces.find((p) => p.near === near)!.area;
      const size = Math.max(m.a, m.b, m.c) ** 2;
      expect(Math.abs(area('a', 'C') - m.a * m.b * Math.cos(m.C))).toBeLessThan(1e-9 * size);
      expect(Math.abs(area('b', 'C') - m.a * m.b * Math.cos(m.C))).toBeLessThan(1e-9 * size);
      expect(Math.abs(area('a', 'B') - area('c', 'B'))).toBeLessThan(1e-9 * size);
      expect(Math.abs(area('b', 'A') - area('c', 'A'))).toBeLessThan(1e-9 * size);
      for (const k of ['a', 'b', 'c'] as const) expect(Math.abs(sq[k].pieces[0].area + sq[k].pieces[1].area - m[k] ** 2)).toBeLessThan(1e-9 * size);
      // The squares are drawn outwards, away from the triangle.
      const G = vec((t.A.x + t.B.x + t.C.x) / 3, (t.A.y + t.B.y + t.C.y) / 3);
      const outer = sq.c.corners[2];
      expect(Math.hypot(outer.x - G.x, outer.y - G.y)).toBeGreaterThan(m.c * 0.9);
    }
    expect(euclidSquares(vec(0, 0), vec(1, 0), vec(2, 0))).toBeNull();
  });
});

describe('area', () => {
  it('Heron’s formula equals ½ab sin C', () => {
    const r = rng(6);
    for (let i = 0; i < 300; i++) {
      const m = measure(randomTriangle(r));
      for (const s of solutions(solveTriangle(factsOf('SAS', m)))) {
        expect(Math.abs(s.heron - s.halfAbSinC)).toBeLessThan(1e-9 * Math.max(1, s.heron));
        expect(Math.abs(s.height * s.m.c * 0.5 - s.heron)).toBeLessThan(1e-9 * Math.max(1, s.heron));
      }
    }
    expect(heron(3, 4, 5)).toBe(6);
  });

  it('the surveyors’ tree across the river', () => {
    const s = solutions(solveTriangle({ kind: 'ASA', A: 62 * DEG, c: 500, B: 71 * DEG }))[0];
    expect(deg(s.m.C)).toBe('47°');
    expect(s.m.b).toBeCloseTo((500 * Math.sin(71 * DEG)) / Math.sin(47 * DEG), 9);
    expect(s.m.a).toBeCloseTo((500 * Math.sin(62 * DEG)) / Math.sin(47 * DEG), 9);
    expect(num(s.m.b, 1)).toBe('646.4');
    expect(num(s.m.a, 1)).toBe('603.6');
    expect(num(s.height, 1)).toBe('570.8');
  });
});

describe('invalid facts give no solution, never NaN', () => {
  const bad: Given[] = [
    { kind: 'SSS', a: 1, b: 2, c: 3 },
    { kind: 'SSS', a: 1, b: 2, c: 5 },
    { kind: 'SSS', a: 0, b: 2, c: 2 },
    { kind: 'SSS', a: -1, b: 2, c: 2 },
    { kind: 'SSS', a: NaN, b: 2, c: 2 },
    { kind: 'SSS', a: Infinity, b: 2, c: 2 },
    { kind: 'SAS', b: 2, A: Math.PI, c: 3 },
    { kind: 'SAS', b: 2, A: 0, c: 3 },
    { kind: 'SAS', b: 0, A: 1, c: 3 },
    { kind: 'ASA', A: 100 * DEG, c: 3, B: 80 * DEG },
    { kind: 'ASA', A: 100 * DEG, c: 3, B: 90 * DEG },
    { kind: 'ASA', A: 40 * DEG, c: 0, B: 30 * DEG },
    { kind: 'AAS', A: 90 * DEG, B: 90 * DEG, a: 3 },
    { kind: 'AAS', A: 0, B: 90 * DEG, a: 3 },
    { kind: 'SSA', A: 30 * DEG, b: 6, a: 2 },
    { kind: 'SSA', A: 120 * DEG, b: 6, a: 5 },
    { kind: 'SSA', A: Math.PI, b: 6, a: 8 },
    { kind: 'SSA', A: 30 * DEG, b: 6, a: 0 },
  ];
  it.each(bad.map((g) => [JSON.stringify(g), g] as const))('%s', (_, g) => {
    const out = solveTriangle(g);
    expect(out.kind).toBe('none');
    if (out.kind === 'none') expect(out.message).not.toMatch(/NaN|Infinity/);
  });

  it('stays finite over a grid of extreme inputs', () => {
    const lengths = [1e-9, 1e-4, 0.5, 1, 2, 7.999, 8, 1e4, 1e9];
    const anglesDeg = [1e-7, 0.01, 1, 5, 45, 89.9999, 90, 90.0001, 135, 170, 179.99, 179.9999999];
    for (const x of lengths)
      for (const y of lengths) {
        for (const z of lengths) expect(allFinite(solveTriangle({ kind: 'SSS', a: x, b: y, c: z }))).toBe(true);
        for (const t of anglesDeg) {
          const A = t * DEG;
          for (const o of [
            solveTriangle({ kind: 'SAS', b: x, A, c: y }),
            solveTriangle({ kind: 'SSA', A, b: x, a: y }),
            solveTriangle({ kind: 'ASA', A, c: x, B: A / 2 }),
            solveTriangle({ kind: 'AAS', A, B: (180 - t) * DEG * 0.5, a: y }),
          ]) {
            expect(allFinite(o)).toBe(true);
            for (const s of solutions(o)) for (const step of s.steps) expect(step.text).not.toMatch(/NaN|Infinity/);
          }
        }
      }
  });
});
