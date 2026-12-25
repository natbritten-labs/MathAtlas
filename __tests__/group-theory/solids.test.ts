import { describe as suite, expect, it } from 'vitest';
import { describe } from '@/lib/group-theory/catalogue';
import { classes, orders, times } from '@/lib/group-theory/finite';
import { seeded } from '@/lib/group-theory/perm';
import { SOLID_NAMES, UPRIGHT, angleBetween, apply, axisAngle, between, describeTurn, hull, length, nearestTurn, pointOrbit, solid, sub, combine, tidy, turn, turnGroup, undo, unit, type Vec } from '@/lib/group-theory/solids';

const close = (a: readonly number[], b: readonly number[], d = 9) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i], d));
const random = seeded(5);
const anyVec = (): Vec => unit([random() - 0.5, random() - 0.5, random() - 0.5]);

suite('turns', () => {
  it('compose from left to right', () => {
    // A quarter-turn about z takes x to y; then one about x takes y to z.
    const m = combine(turn([0, 0, 1], Math.PI / 2), turn([1, 0, 0], Math.PI / 2));
    close(apply(m, [1, 0, 0]), [0, 0, 1]);
  });
  it('are recovered from their matrices, half-turns included', () => {
    for (let i = 0; i < 200; i++) {
      const axis = anyVec();
      const angle = i % 5 === 0 ? Math.PI : random() * Math.PI;
      const m = turn(axis, angle);
      const r = axisAngle(m);
      close(turn(r.axis, r.angle), m, 6);
      expect(angleBetween(UPRIGHT, m)).toBeCloseTo(angle, 5);
      close(combine(m, undo(m)), UPRIGHT);
      const b = turn(anyVec(), random() * 3);
      close(between(m, b, 1), b, 5);
      close(between(m, b, 0), m, 5);
      close(tidy(m), m);
    }
  });
});

suite('solids', () => {
  const COUNTS: Record<string, [number, number, number, number, string]> = {
    tetrahedron: [4, 6, 4, 12, 'A_4'], cube: [8, 12, 6, 24, 'S_4'], octahedron: [6, 12, 8, 24, 'S_4'], dodecahedron: [20, 30, 12, 60, 'A_5'], icosahedron: [12, 30, 20, 60, 'A_5'],
    brick: [8, 12, 6, 4, 'Z_2 × Z_2'], prism: [6, 9, 5, 6, 'S_3'], pyramid: [5, 8, 5, 4, 'Z_4'],
  };
  it.each(SOLID_NAMES)('%s has the right corners, edges, faces and turns', (name) => {
    const s = solid(name);
    const { turns, group } = turnGroup(name);
    expect([s.corners.length, s.edges.length, s.faces.length, turns.length, describe(group)]).toEqual(COUNTS[name]);
    close(turns[0], UPRIGHT);
    // Outward faces.
    for (const f of s.faces) {
      const [a, b, c] = f.map((i) => s.corners[i]);
      const n = [(b[1] - a[1]) * (c[2] - b[2]) - (b[2] - a[2]) * (c[1] - b[1]), (b[2] - a[2]) * (c[0] - b[0]) - (b[0] - a[0]) * (c[2] - b[2]), (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])];
      expect(n[0] * a[0] + n[1] * a[1] + n[2] * a[2]).toBeGreaterThan(0);
    }
    // The table and the matrices compose the same way round.
    for (let a = 0; a < turns.length; a += 5) for (let b = 0; b < turns.length; b += 3) close(combine(turns[a], turns[b]), turns[times(group, a, b)], 6);
    const ord = orders(group);
    turns.forEach((m, i) => {
      const { angle, through } = describeTurn(s, m);
      if (i === 0) expect(angle).toBe(0);
      else {
        expect((angle * ord[i]) % 360).toBe(0);
        expect(through).not.toBeNull();
      }
    });
  });
  it('sorts the turns of a cube into its five kinds', () => {
    const { turns, group } = turnGroup('cube');
    const kinds = classes(group).map((c) => new Set(c.map((i) => {
      const { angle, through } = describeTurn(solid('cube'), turns[i]);
      return `${angle} ${through}`;
    })));
    expect(kinds.every((k) => k.size === 1)).toBe(true);
    expect(kinds.map((k) => [...k][0]).sort()).toEqual(['0 null', '120 corner', '180 edge', '180 face', '90 face']);
  });
  it('finds the nearest turn', () => {
    const { turns } = turnGroup('icosahedron');
    turns.forEach((m, i) => expect(nearestTurn(turns, combine(m, turn(anyVec(), 0.2)))).toMatchObject({ index: i }));
  });
  it('wraps the orbit of any point in a solid that satisfies Euler’s formula', () => {
    for (const name of ['tetrahedron', 'cube', 'icosahedron'] as const) for (let k = 0; k < 40; k++) {
      const { turns } = turnGroup(name);
      const pts = pointOrbit(turns, anyVec());
      expect(pts.length).toBe(turns.length);
      const h = hull(pts);
      expect(new Set(h.faces.flat()).size).toBe(pts.length);
      expect(pts.length - h.edges.length + h.faces.length).toBe(2);
    }
    // A corner of the cube has only seven others to go to.
    expect(pointOrbit(turnGroup('cube').turns, unit([1, 1, 1]))).toHaveLength(8);
    expect(pointOrbit(turnGroup('icosahedron').turns, solid('icosahedron').corners[0]).every((p) => solid('icosahedron').corners.some((c) => length(sub(p, c)) < 1e-6))).toBe(true);
  });
  it('gives nothing for points in one plane', () => expect(hull([[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0.5, 0.2, 0]]).faces.length).toBeLessThanOrEqual(2));
});
