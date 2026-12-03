import { describe, expect, it } from 'vitest';
import { angleAt, dist, vec } from '@/lib/geometry/core';
import {
  type Shape,
  type Step,
  equilateralSteps,
  evaluate,
  freePoints,
  perpendicularBisectorSteps,
  pointAlong,
  toolCount,
} from '@/lib/geometry/construction';

const pointOf = (s: Shape | null) => {
  if (!s || s.type !== 'point') throw new Error('not a point');
  return s.p;
};

const base: Step[] = [
  { id: 'A', kind: 'point', at: vec(0, 0) },
  { id: 'B', kind: 'point', at: vec(4, 0) },
];

describe('constructions', () => {
  it('Euclid I.1 makes an equilateral triangle wherever A and B are dragged', () => {
    const steps = [...base, ...equilateralSteps('A', 'B')];
    for (const B of [vec(4, 0), vec(-1, 3), vec(0.2, -5)]) {
      const out = evaluate(steps, { B });
      const C = pointOf(out['eq.C']);
      expect(dist(C, vec(0, 0))).toBeCloseTo(dist(B, vec(0, 0)), 10);
      expect(dist(C, B)).toBeCloseTo(dist(B, vec(0, 0)), 10);
    }
    expect(toolCount(steps)).toBe(4);
    expect(freePoints(steps)).toEqual(['A', 'B']);
  });

  it('the perpendicular bisector meets AB at its midpoint, at right angles', () => {
    const out = evaluate([...base, ...perpendicularBisectorSteps('A', 'B')], { A: vec(1, 2), B: vec(5, -1) });
    const M = pointOf(out['pb.M']);
    expect(M.x).toBeCloseTo(3, 10);
    expect(M.y).toBeCloseTo(0.5, 10);
    expect(angleAt(pointOf(out['pb.P']), M, vec(5, -1))).toBeCloseTo(Math.PI / 2, 10);
  });

  it('missing intersections are null, and so is everything built on them', () => {
    const steps: Step[] = [
      ...base,
      { id: 'C', kind: 'point', at: vec(10, 0) },
      { id: 'c1', kind: 'circle', centre: 'A', through: 'B' },
      { id: 'c2', kind: 'compass', centre: 'C', radiusFrom: ['A', 'B'] },
      { id: 'X', kind: 'intersect', of: ['c1', 'c2'] },
      { id: 'l', kind: 'line', through: ['X', 'A'] },
    ];
    const far = evaluate(steps);
    expect(far.X).toBeNull();
    expect(far.l).toBeNull();
    const near = evaluate(steps, { C: vec(6, 0) });
    expect(pointOf(near.X).x).toBeCloseTo(3, 10);
  });

  it('segments and rays only meet within their extent', () => {
    const steps: Step[] = [
      ...base,
      { id: 'P', kind: 'point', at: vec(2, 1) },
      { id: 'Q', kind: 'point', at: vec(2, 3) },
      { id: 's', kind: 'segment', through: ['A', 'B'] },
      { id: 'r', kind: 'ray', through: ['P', 'Q'] },
      { id: 'l', kind: 'line', through: ['P', 'Q'] },
      { id: 'X', kind: 'intersect', of: ['s', 'r'] },
      { id: 'Y', kind: 'intersect', of: ['s', 'l'] },
    ];
    const out = evaluate(steps);
    expect(out.X).toBeNull();
    expect(pointOf(out.Y).x).toBeCloseTo(2, 12);
  });

  it('with the previous evaluation, an intersection follows its own branch', () => {
    const steps = [...base, ...equilateralSteps('A', 'B')];
    let prev = evaluate(steps);
    expect(pointOf(prev['eq.C']).y).toBeGreaterThan(0);
    // Swing B round A through half a turn in small steps: the apex stays on the same side of the moving segment.
    for (let k = 1; k <= 36; k++) {
      const angle = (Math.PI * k) / 36;
      prev = evaluate(steps, { B: vec(4 * Math.cos(angle), 4 * Math.sin(angle)) }, prev);
    }
    const C = pointOf(prev['eq.C']);
    // B is now at (−4, 0); the left-hand apex (seen from A towards B) is below the axis.
    expect(C.y).toBeLessThan(0);
    expect(Math.abs(C.x + 2)).toBeLessThan(1e-9);
  });

  it('points along shapes', () => {
    const out = evaluate([...base, { id: 'c', kind: 'circle', centre: 'A', through: 'B' }, { id: 's', kind: 'segment', through: ['A', 'B'] }]);
    expect(pointAlong(out.s!, 0.25)!.x).toBeCloseTo(1, 12);
    expect(pointAlong(out.c!, 0.25)!.y).toBeCloseTo(4, 12);
    expect(pointAlong(out.A!, 0.7)).toEqual(vec(0, 0));
  });
});
