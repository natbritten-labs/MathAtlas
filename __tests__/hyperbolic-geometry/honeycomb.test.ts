import { describe, expect, it } from 'vitest';
import {
  across, CORNER, EDGE, HOME, mdot, MIRRORS, reflect, tangent, unit, wallAhead, wallCentre, WALLS, type Vec4,
} from '@/lib/hyperbolic-geometry/honeycomb';

describe('the honeycomb of right-angled dodecahedra', () => {
  it('has mirrors that meet at the angles of the group [5,3,4]', () => {
    const angles = [[0, 1, 5], [1, 2, 3], [2, 3, 4], [0, 2, 2], [0, 3, 2], [1, 3, 2]];
    MIRRORS.forEach((m) => expect(mdot(m, m)).toBeCloseTo(1, 12));
    angles.forEach(([i, j, n]) => expect(mdot(MIRRORS[i], MIRRORS[j])).toBeCloseTo(-Math.cos(Math.PI / n), 12));
  });

  it('has a cell with twelve walls, each at right angles to its five neighbours', () => {
    expect(WALLS).toHaveLength(12);
    for (const wall of WALLS) {
      expect(WALLS.filter((w) => Math.abs(mdot(w, wall)) < 1e-9)).toHaveLength(5);
      expect(mdot(HOME, wall)).toBeGreaterThan(0);
    }
  });

  it('fits exactly four cells around an edge', () => {
    // Going round an edge, each new cell is the last one reflected in the next wall
    const [first, second] = [WALLS[0], WALLS.find((w) => Math.abs(mdot(w, WALLS[0])) < 1e-9)!];
    let middle = HOME;
    const seen: Vec4[] = [];
    do {
      seen.push(middle);
      middle = reflect(middle, seen.length % 2 ? first : second);
    } while (Math.hypot(...middle.map((v, i) => v - HOME[i])) > 1e-9 && seen.length < 20);
    expect(seen).toHaveLength(4);
  });

  it('puts the edge and the corner on their mirrors', () => {
    expect(mdot(CORNER, CORNER)).toBeCloseTo(-1, 12);
    MIRRORS.slice(1).forEach((m) => expect(mdot(CORNER, m)).toBeCloseTo(0, 12));
    expect(mdot(EDGE[0], EDGE[1])).toBeCloseTo(0, 12);
    EDGE.forEach((e) => expect(mdot(CORNER, e)).toBeCloseTo(0, 12));
  });

  it('finds the wall you look at, and the one behind you', () => {
    WALLS.forEach((wall, i) => {
      const ahead = unit(tangent(wallCentre(wall), HOME));
      expect(mdot(wallCentre(wall), wall)).toBeCloseTo(0, 12);
      expect(wallAhead(HOME, ahead)).toBe(i);
      expect(wallAhead(HOME, ahead.map((v) => -v) as Vec4)).toBe(across(i));
      expect(across(across(i))).toBe(i);
    });
  });
});
