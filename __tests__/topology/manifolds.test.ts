import { describe, expect, it } from 'vitest';
import { ATLASES, covers, stereoNorth, stereoSouth, transition } from '@/lib/topology/charts';
import { SHAPES, analyseShape, armsAt, segmentsOf, snapStroke } from '@/lib/topology/localArms';
import { ARM, OBSTACLE_SETS, collides, configGrid, gridPath, joints } from '@/lib/topology/robotArm';

describe('charts on the circle', () => {
  it('every atlas covers the circle, and no single chart does', () => {
    for (const charts of Object.values(ATLASES)) {
      expect(covers(charts)).toBe(true);
      for (const c of charts) expect(covers([c])).toBe(false);
    }
  });

  it('charts are inverse to their coordinates', () => {
    for (const charts of Object.values(ATLASES)) {
      for (const c of charts) {
        for (let k = 0; k < 24; k++) {
          const t = -Math.PI + (2 * Math.PI * (k + 0.3)) / 24;
          if (!c.contains(t)) continue;
          const back = c.inverse(c.coord(t));
          expect(Math.cos(back)).toBeCloseTo(Math.cos(t), 9);
          expect(Math.sin(back)).toBeCloseTo(Math.sin(t), 9);
        }
      }
    }
  });

  it('the stereographic transition map is t ↦ 1/t on two pieces', () => {
    const pieces = transition(stereoNorth, stereoSouth);
    expect(pieces.length).toBe(2);
    for (const piece of pieces) for (const [a, b] of piece) expect(a * b).toBeCloseTo(1, 9);
  });

  it('the angle charts differ by 0 on one arc and by 2π on the other', () => {
    const [A, B] = ATLASES.angle;
    const diffs = new Set(transition(A, B).flatMap((p) => p.map(([a, b]) => Math.round((b - a) / Math.PI))));
    expect([...diffs].sort()).toEqual([0, 2]);
  });
});

describe('the local test for 1-manifolds', () => {
  const report = (id: string) => analyseShape(segmentsOf(SHAPES.find((s) => s.id === id)!.lines));

  it('passes the circle, the segment and the corner, and finds the ends', () => {
    expect(report('circle')).toMatchObject({ closed: true, manifold: true, ends: 0 });
    expect(report('segment')).toMatchObject({ manifold: true, ends: 2, closed: false });
    expect(report('vee')).toMatchObject({ manifold: true, ends: 2, junctions: 0 });
  });

  it('fails the figure eight, cross, branch, A, P and theta at the right points', () => {
    const arms = (id: string) =>
      report(id)
        .points.filter((p) => p.kind === 'junction')
        .map((p) => p.arms)
        .sort();
    expect(arms('eight')).toEqual([4]);
    expect(arms('cross')).toEqual([4]);
    expect(arms('branch')).toEqual([3]);
    expect(arms('A')).toEqual([3, 3]);
    expect(arms('P')).toEqual([3]);
    expect(arms('theta')).toEqual([3, 3]);
  });

  it('a big circle sees arms that a small one does not', () => {
    const eight = segmentsOf(SHAPES.find((s) => s.id === 'eight')!.lines);
    expect(armsAt(eight, [0.1, 0.03], 0.02).count).toBe(2);
  });

  it('snaps a stroke onto the shape so that a T-junction is found', () => {
    const base = segmentsOf([[[-0.8, 0], [0.8, 0]]]);
    const stroke = snapStroke(
      [
        [0, 0.8],
        [0, 0.04],
      ],
      base,
    );
    const shape = [...base, ...segmentsOf([stroke])];
    expect(analyseShape(shape).junctions).toBe(1);
  });
});

describe('the robot arm’s configuration space', () => {
  it('is the whole torus with no obstacles, one component', () => {
    const g = configGrid(ARM, [], 36);
    expect(g.components).toBe(1);
    expect(g.sizes[0]).toBe(36 * 36);
  });

  it('puts the hand where the angles say', () => {
    const { hand } = joints(ARM, 0, Math.PI / 2);
    expect(hand[0]).toBeCloseTo(ARM.l1, 12);
    expect(hand[1]).toBeCloseTo(ARM.l2, 12);
  });

  it('paths stay inside one component of free cells', () => {
    for (const set of OBSTACLE_SETS) {
      const g = configGrid(ARM, set.discs, 48);
      expect(g.components).toBeGreaterThanOrEqual(1);
      // Any path found joins cells of one component through free cells.
      const free = [...g.free.keys()].filter((k) => g.free[k]);
      const a = free[0];
      const b = free[free.length - 1];
      const path = gridPath(g, [Math.floor(a / 48), a % 48], [Math.floor(b / 48), b % 48]);
      if (g.component[a] === g.component[b]) {
        expect(path).not.toBeNull();
        for (const [i, j] of path!) expect(g.free[i * 48 + j]).toBe(1);
      } else expect(path).toBeNull();
    }
    // The post touches the upper arm for a band of shoulder angles, whatever the elbow does.
    const close = OBSTACLE_SETS.find((s) => s.id === 'close')!.discs;
    expect(collides(ARM, -Math.PI / 2, 0, close)).toBe(true);
    expect(collides(ARM, -Math.PI / 2, 2, close)).toBe(true);
  });

  it('one post by the shoulder cuts the torus open into a band; posts either side cut it in two', () => {
    expect(configGrid(ARM, OBSTACLE_SETS.find((s) => s.id === 'close')!.discs, 72).components).toBe(1);
    expect(configGrid(ARM, OBSTACLE_SETS.find((s) => s.id === 'pair')!.discs, 72).components).toBe(2);
  });

  it('builds the grid quickly', () => {
    const t = performance.now();
    configGrid(ARM, OBSTACLE_SETS.find((s) => s.id === 'two')!.discs, 72);
    expect(performance.now() - t).toBeLessThan(100);
  });
});
