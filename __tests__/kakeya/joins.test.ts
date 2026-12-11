import { describe, expect, it } from 'vitest';
import { type Point, unionArea } from '@/lib/kakeya/geometry';
import { twoTreeCover } from '@/lib/kakeya/besicovitch';
import {
  joinAreaAt,
  motionPolygons,
  palJoin,
  phaseTimes,
  poseAt,
  poseInPhase,
  sectorPolygon,
  stations,
  treeMotion,
} from '@/lib/kakeya/joins';

const len = ([a, b]: [Point, Point]) => Math.hypot(b[0] - a[0], b[1] - a[1]);

describe('a Pál join', () => {
  it('sweeps exactly arcsin(d/L), as two disjoint sectors', () => {
    for (const [d, L] of [
      [0.5, 2],
      [0.5, 20],
      [-0.3, 7],
      [2, 3],
    ]) {
      const j = palJoin(0, [0, 0], [4, d], L);
      expect(j.d).toBeCloseTo(d, 12);
      expect(j.area).toBeCloseTo(Math.asin(Math.abs(d) / L), 12);
      // Two sectors of θ/2 each, which overlap nowhere: their union has the full area.
      const u = unionArea(j.sectors.map((s) => sectorPolygon(s, 800)));
      expect(u).toBeCloseTo(j.area, 5);
    }
  });

  it('really carries the needle from the first line to the target', () => {
    const start: Point = [0.2, 0.1];
    const target: Point = [-1, 1.4];
    const phi = Math.atan2(1, 2);
    // Put the target on a parallel line: move along the needle's direction by any amount.
    const j = palJoin(phi, start, target, 12);
    const first = poseInPhase(j.phases[0], 0);
    const last = poseInPhase(j.phases[j.phases.length - 1], 1);
    expect(first[0][0]).toBeCloseTo(start[0], 12);
    expect(last[0][0]).toBeCloseTo(target[0], 12);
    expect(last[0][1]).toBeCloseTo(target[1], 12);
    // The needle keeps unit length throughout.
    for (const p of j.phases) for (const f of [0, 0.3, 0.7, 1]) expect(len(poseInPhase(p, f))).toBeCloseTo(1, 12);
    // Consecutive phases join up.
    for (let i = 1; i < j.phases.length; i++) {
      const a = poseInPhase(j.phases[i - 1], 1);
      const b = poseInPhase(j.phases[i], 0);
      expect(Math.hypot(a[0][0] - b[0][0], a[0][1] - b[0][1])).toBeLessThan(1e-9);
      expect(Math.hypot(a[1][0] - b[1][0], a[1][1] - b[1][1])).toBeLessThan(1e-9);
    }
  });

  it('needs no turning when the lines coincide, and copes with silly excursions', () => {
    const j = palJoin(0, [0, 0], [5, 0], 10);
    expect(j.area).toBe(0);
    expect(j.phases).toHaveLength(1);
    const k = palJoin(0, [0, 0], [0, 0.4], 0.01);
    expect(k.L).toBe(1);
    expect(Number.isFinite(k.area)).toBe(true);
    const far = palJoin(0, [0, 0], [0, 5], Number.NaN);
    expect(far.theta).toBeCloseTo(Math.PI / 2, 12);
  });

  it('shrinks like d/L as the excursion grows', () => {
    const d = 0.7;
    const a1 = palJoin(0, [0, 0], [0, d], 100).area;
    const a2 = palJoin(0, [0, 0], [0, d], 1000).area;
    expect(a1 / a2).toBeCloseTo(10, 2);
  });
});

describe('animation timing', () => {
  it('runs from start to finish', () => {
    const j = palJoin(0, [0, 0], [3, 0.5], 30);
    const times = phaseTimes(j.phases);
    expect(times[times.length - 1]).toBe(1);
    for (let i = 1; i < times.length; i++) expect(times[i]).toBeGreaterThanOrEqual(times[i - 1]);
    expect(poseAt(j.phases, times, 0).pose[0]).toEqual([0, 0]);
    const end = poseAt(j.phases, times, 1).pose[0];
    expect(end[0]).toBeCloseTo(3, 12);
    expect(poseAt(j.phases, times, Number.NaN).phase).toBe(0);
    expect(poseAt([], [], 0.5).pose).toHaveLength(2);
  });
});

describe('turning the needle inside two Perron trees', () => {
  it('turns through 180° in order, each turn inside its triangle', () => {
    const cover = twoTreeCover(3, 0.8);
    const st = stations(cover);
    expect(st).toHaveLength(16);
    for (let i = 1; i < st.length; i++) expect(st[i].from).toBeCloseTo(st[i - 1].to, 9);
    const m = treeMotion(cover, 25);
    expect(m.turned).toBeCloseTo(Math.PI, 9);
    expect(m.joins).toHaveLength(15);
    expect(m.joinArea).toBeCloseTo(joinAreaAt(m.joins.map((j) => j.d), 25), 12);
  });

  it('sweeps no more than the trees plus the joins', () => {
    for (const k of [2, 4]) {
      const cover = twoTreeCover(k, 0.75);
      const m = treeMotion(cover, 40);
      const swept = unionArea(motionPolygons(m, 8));
      expect(swept).toBeLessThanOrEqual(unionArea(cover.triangles) + m.joinArea + 1e-9);
      expect(swept).toBeGreaterThan(m.joinArea);
    }
  });

  it('makes the join area as small as you like by travelling further', () => {
    const cover = twoTreeCover(4, 0.8);
    const near = treeMotion(cover, 5);
    const far = treeMotion(cover, 5000);
    expect(far.joinArea).toBeLessThan(near.joinArea / 100);
    expect(far.diameter).toBeGreaterThan(near.diameter * 100);
  });

  it('has zero join area at L = ∞ in the limit formula', () => {
    expect(joinAreaAt([0.1, 0, -0.2], 1e12)).toBeLessThan(1e-11);
    expect(joinAreaAt([], 3)).toBe(0);
  });
});
