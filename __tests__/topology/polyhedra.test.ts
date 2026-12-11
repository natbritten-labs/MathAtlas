import { describe, expect, it } from 'vitest';
import { SOLIDS, type SolidName, counts, drillTunnel, makeSolid, raisePyramid, truncateVertex, vertexDegrees } from '@/lib/topology/polyhedra';

const EXPECTED: Record<SolidName, [number, number, number]> = {
  tetrahedron: [4, 6, 4],
  cube: [8, 12, 6],
  octahedron: [6, 12, 8],
  prism: [6, 9, 5],
  pyramid: [5, 8, 5],
  dodecahedron: [20, 30, 12],
  icosahedron: [12, 30, 20],
};

describe('polyhedra and V − E + F', () => {
  it('builds each solid with the textbook counts and χ = 2', () => {
    for (const name of Object.keys(SOLIDS) as SolidName[]) {
      const c = counts(makeSolid(name));
      expect([c.V, c.E, c.F]).toEqual(EXPECTED[name]);
      expect(c.chi).toBe(2);
      expect(c.closedSurface).toBe(true);
    }
  });

  it('cutting a corner of degree d adds d − 1 vertices, d edges and one face', () => {
    const cube = makeSolid('cube');
    const cut = truncateVertex(cube, 0);
    const c = counts(cut);
    expect([c.V, c.E, c.F]).toEqual([10, 15, 7]);
    expect(c.closedSurface).toBe(true);
    // Truncating every corner of the cube gives the truncated cube: 24, 36, 14.
    let p = cube;
    for (let v = 0; v < 8; v++) p = truncateVertex(p, v);
    const t = counts(p);
    expect([t.V, t.E, t.F, t.chi]).toEqual([24, 36, 14, 2]);
  });

  it('raising a pyramid keeps χ = 2', () => {
    const p = raisePyramid(makeSolid('cube'), 0);
    const c = counts(p);
    expect([c.V, c.E, c.F, c.chi]).toEqual([9, 16, 9, 2]);
    expect(c.closedSurface).toBe(true);
  });

  it('drilling a tunnel lowers χ by 2, to 0 for one tunnel', () => {
    for (const name of ['cube', 'octahedron', 'prism', 'dodecahedron', 'icosahedron'] as SolidName[]) {
      const solid = makeSolid(name);
      const drilled = drillTunnel(solid);
      const c = counts(drilled);
      expect(drilled.tunnels).toBe(1);
      expect(c.closedSurface).toBe(true);
      expect(c.chi).toBe(0);
    }
    const cube = counts(drillTunnel(makeSolid('cube')));
    expect([cube.V, cube.E, cube.F]).toEqual([16, 32, 16]);
  });

  it('cannot drill a tetrahedron, which has no pair of opposite faces', () => {
    const t = makeSolid('tetrahedron');
    expect(drillTunnel(t)).toBe(t);
  });

  it('keeps counting after mixing operations', () => {
    let p = drillTunnel(makeSolid('cube'));
    p = truncateVertex(p, 3);
    p = raisePyramid(p, 2);
    const c = counts(p);
    expect(c.closedSurface).toBe(true);
    expect(c.chi).toBe(0);
    expect(Math.min(...vertexDegrees(p).values())).toBeGreaterThanOrEqual(3);
  });
});
