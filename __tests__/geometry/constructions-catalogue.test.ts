import { describe, expect, it } from 'vitest';
import { type Vec, angleAt, cross, dist, distanceToLine, lerp, sub, toDegrees, vec } from '@/lib/geometry/core';
import { type Evaluated, evaluate, freePoints, toolCount } from '@/lib/geometry/construction';
import {
  CATALOGUE,
  type CatalogueId,
  build,
  type Construction,
  centresReport,
  locate,
  startPositions,
  whyMissing,
} from '@/lib/geometry/constructions-catalogue';

/** A small deterministic generator, so a failure can be replayed. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const byId = (id: CatalogueId) => CATALOGUE.find((c) => c.id === id) as Construction;

const at = (ev: Evaluated, id: string): Vec => {
  const s = ev[id];
  if (!s || s.type !== 'point') throw new Error(`${id} is not a point`);
  return s.p;
};

const degAt = (p: Vec, v: Vec, q: Vec) => toDegrees(angleAt(p, v, q));

/** Relative closeness: |x − y| ≤ 1e-9 × max(1, |y|). */
const close = (x: number, y: number, rel = 1e-9) => Math.abs(x - y) <= rel * Math.max(1, Math.abs(y));

/**
 * Walk a construction's free points from where it starts to a random
 * placement, re-evaluating at every step with the previous evaluation (as a
 * reader's drag does). Returns the final evaluation, or null if the walk
 * passed through a degenerate figure (where an intersection may change branch).
 */
function walk(c: Construction, random: () => number, steps = 40): { ev: Evaluated; points: Record<string, Vec> } | null {
  const start = startPositions(c);
  const target: Record<string, Vec> = {};
  for (const id of Object.keys(start)) target[id] = vec(-4 + 8 * random(), -3 + 6 * random());
  let prev: Evaluated | undefined;
  let points = start;
  for (let k = 1; k <= steps; k++) {
    points = {};
    for (const id of Object.keys(start)) points[id] = lerp(start[id], target[id], k / steps);
    const ev = build(c, points, prev);
    const m = c.measure(ev);
    if (m.problem) return null;
    // Stay clear of near-degenerate figures, where two crossings come close together.
    const ids = Object.keys(points);
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (dist(points[ids[i]], points[ids[j]]) < 0.2) return null;
    prev = ev;
  }
  return prev ? { ev: prev, points } : null;
}

/** Run a check over many random placements, and insist most of them were usable. */
function overPlacements(c: Construction, check: (ev: Evaluated, p: Record<string, Vec>) => void, seed: number) {
  const random = rng(seed);
  let used = 0;
  for (let trial = 0; trial < 150; trial++) {
    const w = walk(c, random);
    if (!w) continue;
    used++;
    check(w.ev, w.points);
  }
  expect(used).toBeGreaterThan(60);
}

describe('every catalogue construction at its starting position', () => {
  for (const c of CATALOGUE) {
    it(`${c.title} builds completely, with finite readings and no problem`, () => {
      const ev = evaluate(c.steps, startPositions(c));
      for (const s of c.steps) expect(ev[s.id], `${c.id}: ${s.id}`).not.toBeNull();
      const m = c.measure(ev);
      expect(m.problem).toBeNull();
      expect(m.note).toBeNull();
      for (const r of m.readings) expect(Number.isFinite(r.value), `${c.id}: ${r.label}`).toBe(true);
      // Every stage names objects that exist, and every drawn object is in a stage or given.
      const drawn = new Set([...c.given, ...c.stages.flatMap((s) => s.ids)]);
      for (const id of drawn) expect(c.steps.some((s) => s.id === id), `${c.id}: ${id}`).toBe(true);
      for (const s of c.steps) if (s.kind !== 'point') expect(drawn.has(s.id), `${c.id}: ${s.id} is never drawn`).toBe(true);
      expect(toolCount(c.steps)).toBeGreaterThan(0);
    });
  }
});

describe('the constructions do what they claim, wherever the free points are dragged', () => {
  it('I.1: three equal sides and 60° angles', () => {
    overPlacements(
      byId('equilateral'),
      (ev) => {
        const [A, B, C] = ['A', 'B', 'C'].map((id) => at(ev, id));
        expect(close(dist(B, C), dist(A, B))).toBe(true);
        expect(close(dist(C, A), dist(A, B))).toBe(true);
        expect(close(degAt(A, C, B), 60)).toBe(true);
      },
      1,
    );
  });

  it('the perpendicular bisector: M is the midpoint and the angle is 90°', () => {
    overPlacements(
      byId('bisector'),
      (ev) => {
        const [A, B, M, Pp] = ['A', 'B', 'M', 'P'].map((id) => at(ev, id));
        expect(close(dist(A, M), dist(M, B))).toBe(true);
        expect(close(degAt(Pp, M, B), 90)).toBe(true);
      },
      2,
    );
  });

  it('I.9: the two half-angles are equal, and halve the angle or its reflex', () => {
    overPlacements(
      byId('angle'),
      (ev) => {
        const [O, A, B, F] = ['O', 'A', 'B', 'F'].map((id) => at(ev, id));
        const h1 = degAt(A, O, F);
        const h2 = degAt(F, O, B);
        const whole = degAt(A, O, B);
        expect(close(h1, h2)).toBe(true);
        expect(close(h1 + h2, whole) || close(h1 + h2, 360 - whole)).toBe(true);
      },
      3,
    );
  });

  it('I.9 starting position bisects the angle itself, not the reflex angle', () => {
    const c = byId('angle');
    const ev = evaluate(c.steps, startPositions(c));
    const [O, A, B, F] = ['O', 'A', 'B', 'F'].map((id) => at(ev, id));
    expect(close(degAt(A, O, F) * 2, degAt(A, O, B))).toBe(true);
  });

  it('I.12: PM is perpendicular to the line and as long as the distance to it', () => {
    overPlacements(
      byId('perpendicular'),
      (ev) => {
        const [A, B, Pp, M] = ['A', 'B', 'P', 'M'].map((id) => at(ev, id));
        const far = dist(A, M) > dist(B, M) ? A : B;
        expect(close(degAt(Pp, M, far), 90)).toBe(true);
        expect(close(dist(Pp, M), distanceToLine(Pp, A, B))).toBe(true);
      },
      4,
    );
  });

  it('I.23: the copied angle equals the original', () => {
    overPlacements(
      byId('copy'),
      (ev) => {
        const [O, A, B, O2, A2, Y2] = ['O', 'A', 'B', 'O2', 'A2', 'Y2'].map((id) => at(ev, id));
        expect(close(degAt(A2, O2, Y2), degAt(A, O, B))).toBe(true);
      },
      5,
    );
  });

  it('I.31: PQ is parallel to AB (cross product 0, equal distances)', () => {
    overPlacements(
      byId('parallel'),
      (ev) => {
        const [A, B, Pp, Q] = ['A', 'B', 'P', 'Q'].map((id) => at(ev, id));
        const u = sub(Q, Pp);
        const v = sub(B, A);
        expect(Math.abs(cross(u, v)) / (Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y))).toBeLessThan(1e-9);
        expect(close(distanceToLine(Q, A, B), distanceToLine(Pp, A, B))).toBe(true);
        expect(dist(Q, A)).toBeGreaterThan(1e-6);
      },
      6,
    );
  });

  it('I.31 keeps Q off A when P is dragged across the line, on either side of A', () => {
    const c = byId('parallel');
    const A = vec(0, 0);
    const B = vec(3, 0);
    for (const x of [-2, 2]) {
      let prev: Evaluated | undefined;
      for (let k = 0; k <= 100; k++) {
        const Pp = vec(x, 1.5 - (3 * k) / 100 + 1e-4);
        const ev = build(c, { A, B, P: Pp }, prev);
        prev = ev;
        if (c.measure(ev).problem) continue;
        const Q = at(ev, 'Q');
        expect(dist(Q, A)).toBeGreaterThan(1e-6);
        expect(Math.abs(Q.y - Pp.y)).toBeLessThan(1e-9);
      }
    }
  });

  it('I.46: four equal sides and four right angles', () => {
    overPlacements(
      byId('square'),
      (ev) => {
        const [A, B, C, D] = ['A', 'B', 'C', 'D'].map((id) => at(ev, id));
        const s = dist(A, B);
        for (const [p, q] of [[B, C], [C, D], [D, A]]) expect(close(dist(p, q), s)).toBe(true);
        for (const [p, v, q] of [[D, A, B], [A, B, C], [B, C, D], [C, D, A]]) expect(close(degAt(p, v, q), 90)).toBe(true);
      },
      7,
    );
  });

  it('IV.15: six sides, each equal to the radius, going once round', () => {
    overPlacements(
      byId('hexagon'),
      (ev) => {
        const O = at(ev, 'O');
        const pts = ['A', 'B', 'C', 'D', 'E', 'F'].map((id) => at(ev, id));
        const r = dist(O, pts[0]);
        for (let i = 0; i < 6; i++) {
          expect(close(dist(pts[i], pts[(i + 1) % 6]), r)).toBe(true);
          expect(close(dist(O, pts[i]), r)).toBe(true);
        }
        // Six distinct vertices: the polygon is the hexagon, not a doubled triangle.
        expect(close(dist(pts[0], pts[3]), 2 * r)).toBe(true);
      },
      8,
    );
  });
});

describe('degenerate placements', () => {
  it('putting any two free points on top of each other gives null readings or finite ones, never NaN', () => {
    for (const c of CATALOGUE) {
      const start = startPositions(c);
      const ids = freePoints(c.steps);
      for (const i of ids)
        for (const j of ids) {
          if (i === j) continue;
          const ev = evaluate(c.steps, { ...start, [i]: start[j] });
          const m = c.measure(ev);
          for (const r of m.readings) expect(r.value === null || Number.isFinite(r.value), `${c.id} ${i}→${j} ${r.label}`).toBe(true);
          for (const s of Object.values(ev)) {
            if (s?.type === 'point') expect(Number.isFinite(s.p.x) && Number.isFinite(s.p.y)).toBe(true);
            if (s?.type === 'circle') expect(Number.isFinite(s.circle.r)).toBe(true);
          }
        }
    }
  });

  it('I.1 with A on B is reported, and C does not exist', () => {
    const c = byId('equilateral');
    const ev = evaluate(c.steps, { A: vec(1, 1), B: vec(1, 1) });
    expect(ev.C).toBeNull();
    const m = c.measure(ev);
    expect(m.problem).toMatch(/same point/);
    expect(m.readings.every((r) => r.value === null)).toBe(true);
    expect(whyMissing(c.steps, ev, 'C')).toMatch(/circles do not meet/);
  });

  it('I.12 with P on the line, or D on the near side, says so', () => {
    const c = byId('perpendicular');
    const start = startPositions(c);
    const onLine = c.measure(evaluate(c.steps, { ...start, P: lerp(start.A, start.B, 0.3) }));
    expect(onLine.problem).toMatch(/P is on the line/);
    expect(onLine.readings.every((r) => r.value === null)).toBe(true);
    const near = evaluate(c.steps, { ...start, D: vec(0.8, 2) });
    expect(c.measure(near).problem).toMatch(/misses the line/);
    expect(whyMissing(c.steps, near, 'M')).toMatch(/misses the circle/);
  });

  it('I.9 with a straight angle still bisects it (the perpendicular); a zero angle is reported', () => {
    const c = byId('angle');
    const straight = evaluate(c.steps, { O: vec(0, 0), A: vec(2, 0), B: vec(-3, 0) });
    const F = at(straight, 'F');
    expect(close(degAt(vec(2, 0), vec(0, 0), F), 90)).toBe(true);
    const zero = c.measure(evaluate(c.steps, { O: vec(0, 0), A: vec(2, 0), B: vec(3, 0) }));
    expect(zero.problem).toMatch(/0°/);
  });

  it('I.31 with P on the line says the parallel is the line itself', () => {
    const c = byId('parallel');
    const start = startPositions(c);
    const m = c.measure(evaluate(c.steps, { ...start, P: lerp(start.A, start.B, 1.4) }));
    expect(m.problem).toMatch(/on the line already/);
  });

  it('whyMissing explains parallel lines and coincident points', () => {
    const steps = [
      { id: 'A', kind: 'point' as const, at: vec(0, 0) },
      { id: 'B', kind: 'point' as const, at: vec(1, 0) },
      { id: 'C', kind: 'point' as const, at: vec(0, 1) },
      { id: 'D', kind: 'point' as const, at: vec(1, 1) },
      { id: 'l', kind: 'line' as const, through: ['A', 'B'] as [string, string] },
      { id: 'm', kind: 'line' as const, through: ['C', 'D'] as [string, string] },
      { id: 'X', kind: 'intersect' as const, of: ['l', 'm'] as [string, string] },
    ];
    expect(whyMissing(steps, evaluate(steps), 'X')).toMatch(/parallel/);
    const same = evaluate(steps, { B: vec(0, 0) });
    expect(whyMissing(steps, same, 'X')).toMatch(/same point/);
    expect(whyMissing(steps, evaluate(steps), 'A')).toBeNull();
  });
});

describe('the four centres', () => {
  it('HG = 2·GO and the nine points lie on a circle of half the circumradius, for random triangles', () => {
    const random = rng(11);
    let tested = 0;
    for (let k = 0; k < 400; k++) {
      const A = vec(-5 + 10 * random(), -5 + 10 * random());
      const B = vec(-5 + 10 * random(), -5 + 10 * random());
      const C = vec(-5 + 10 * random(), -5 + 10 * random());
      const area = Math.abs(cross(sub(B, A), sub(C, A)));
      if (area < 0.5) continue;
      const rep = centresReport(A, B, C);
      expect(rep).not.toBeNull();
      if (!rep) continue;
      tested++;
      expect(rep.hgOverGo).not.toBeNull();
      expect(Math.abs((rep.hgOverGo as number) - 2)).toBeLessThan(1e-7);
      expect(Math.abs(rep.nineOverR - 0.5)).toBeLessThan(1e-9);
      expect(rep.nineSpread).toBeLessThan(1e-9);
      // O, G, H collinear.
      expect(Math.abs(cross(sub(rep.G, rep.O), sub(rep.H, rep.O))) / (rep.R * rep.R)).toBeLessThan(1e-9);
      // r ≤ R/2 (Euler's inequality).
      expect(rep.r).toBeLessThanOrEqual(rep.R / 2 + 1e-12);
    }
    expect(tested).toBeGreaterThan(300);
  });

  it('equilateral: all centres coincide and the Euler line is undefined', () => {
    const rep = centresReport(vec(-2, 0), vec(2, 0), vec(0, 2 * Math.sqrt(3)));
    expect(rep?.hgOverGo).toBeNull();
    expect(rep?.incentreOffEuler).toBeNull();
    expect(dist(rep!.O, rep!.I)).toBeLessThan(1e-9);
  });

  it('right-angled: H at the right-angle vertex, O at the midpoint of the hypotenuse, both on the triangle', () => {
    const A = vec(0, 0);
    const B = vec(4, 0);
    const C = vec(0, 3);
    const rep = centresReport(A, B, C)!;
    expect(dist(rep.H, A)).toBeLessThan(1e-12);
    expect(dist(rep.O, vec(2, 1.5))).toBeLessThan(1e-12);
    expect(rep.where).toEqual({ O: 'on', H: 'on' });
  });

  it('acute: O and H inside; obtuse: both outside', () => {
    expect(centresReport(vec(-2, 0), vec(2.5, 0), vec(0.4, 3))!.where).toEqual({ O: 'inside', H: 'inside' });
    expect(centresReport(vec(-3, 0), vec(3, 0), vec(-1.8, 1))!.where).toEqual({ O: 'outside', H: 'outside' });
  });

  it('the incentre is on the Euler line for an isosceles triangle, and off it otherwise', () => {
    expect(centresReport(vec(-2, 0), vec(2, 0), vec(0, 5))!.incentreOffEuler!).toBeLessThan(1e-12);
    expect(centresReport(vec(-2, 0), vec(3, 0), vec(0, 3.3))!.incentreOffEuler!).toBeGreaterThan(1e-3);
  });

  it('three points in a line give null, and locate handles a point at a vertex', () => {
    expect(centresReport(vec(0, 0), vec(1, 1), vec(2, 2))).toBeNull();
    expect(locate(vec(0, 0), vec(0, 0), vec(1, 0), vec(0, 1))).toBe('on');
  });
});
