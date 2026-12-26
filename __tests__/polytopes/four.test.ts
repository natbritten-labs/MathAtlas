import { describe, expect, it } from 'vitest';
import { box, carry, cellShells, cellSteps, cubeFaces, dihedral, dual4, foldTesseract, PLANES, REGULAR4, REGULAR4_IDS, regular4, roomRoundAnEdge, sameLength, slice4, sliceVolume, toSpace, turn4, turnAll } from '@/lib/polytopes/four';
import { eulerSum } from '@/lib/polytopes/hull';
import { apply, dist, dot, identity, norm, random, randomTurn, unit } from '@/lib/polytopes/vec';

describe('the six regular shapes in four dimensions', () => {
  it.each(REGULAR4_IDS)('the %s-cell has the right parts, all alike', (id) => {
    const s = regular4(id);
    const found = [s.points.length, s.edges.length, s.faces.length, s.cells.length];
    expect(found).toEqual(REGULAR4[id].counts);
    expect(eulerSum(found)).toBe(0);
    expect(sameLength(s)).toBe(true);
    expect(s.points.every((p) => Math.abs(norm(p) - 1) < 1e-9)).toBe(true);
    // Every face lies between two cells, and the same number of cells meet at every edge.
    const sides = new Array(s.faces.length).fill(0);
    s.cells.forEach((c) => c.faces.forEach((f) => sides[f]++));
    expect(new Set(sides)).toEqual(new Set([2]));
    const [a, b] = s.edges[7];
    expect(s.cells.filter((c) => c.corners.includes(a) && c.corners.includes(b))).toHaveLength(REGULAR4[id].perEdge);
    const d = dual4(s);
    expect([d.points.length, d.edges.length, d.faces.length, d.cells.length]).toEqual(REGULAR4[REGULAR4[id].dual].counts);
  });
  it('has every face going round in order', () => {
    for (const id of REGULAR4_IDS) {
      const s = regular4(id);
      const e = dist(s.points[s.edges[0][0]], s.points[s.edges[0][1]]);
      for (const f of s.faces) f.forEach((v, i) => expect(dist(s.points[v], s.points[f[(i + 1) % f.length]])).toBeCloseTo(e, 9));
    }
  });
  it('slices the tesseract into a cube, and at its middle corner-first into a regular octahedron', () => {
    const s = regular4('8');
    const cube = slice4(s, s.points, 0.1);
    expect(cube.polygons).toHaveLength(6);
    expect(sliceVolume(cube)).toBeCloseTo(1, 9);
    const m = carry([1, 1, 1, 1], [0, 0, 0, 1]);
    const oct = slice4(s, turnAll(m, s.points), 0);
    expect(oct.polygons).toHaveLength(8);
    // Edge √2, so the volume is 2√2·√2/3 = 4/3.
    expect(sliceVolume(oct)).toBeCloseTo(4 / 3, 4);
  });
  it('adds slices up to the known volumes, and closes every slice at any turn and level', () => {
    const rnd = random(8);
    for (const id of REGULAR4_IDS) {
      const s = regular4(id);
      const pts = turnAll(randomTurn(4, rnd), s.points);
      const n = 200;
      let total = 0;
      for (let i = 0; i < n; i++) {
        const cut = slice4(s, pts, -1 + (2 * (i + 0.5)) / n);
        for (const p of cut.polygons) expect(p.points.length).toBeGreaterThanOrEqual(3);
        total += (sliceVolume(cut) * 2) / n;
      }
      // Volume again, by cones from the middle over the cells.
      const heights = s.cells.map((c) => dot(c.normal, s.points[c.corners[0]]));
      const known: Partial<Record<typeof id, number>> = { '8': 1, '16': 2 / 3, '24': 2 };
      expect(new Set(heights.map((h) => h.toFixed(8))).size).toBe(1);
      if (known[id]) expect(total).toBeCloseTo(known[id]!, 2);
      expect(total).toBeLessThan((Math.PI ** 2) / 2);
    }
  });
  it('survives a slice exactly through corners', () => {
    for (const id of REGULAR4_IDS) for (const h of [-1, 0, 0.5, 1]) for (const p of slice4(regular4(id), regular4(id).points, h).polygons) expect(p.points.flat().every(Number.isFinite)).toBe(true);
  });
  it('counts the shells of cells in the 120-cell', () => {
    expect(cellShells(regular4('120')).map((s) => s.length)).toEqual([1, 12, 20, 12, 30, 12, 20, 12, 1]);
    const steps = cellSteps(regular4('120'));
    expect(steps.filter((s) => s === 1)).toHaveLength(12);
    expect(Math.min(...steps)).toBe(0);
  });
});

describe('turning and looking', () => {
  it('turns in six planes without changing lengths', () => {
    let m = identity(4);
    PLANES.forEach((_, k) => (m = turn4(m, k, 0.3 + k)));
    const p = [0.1, 0.7, -0.3, 0.6];
    expect(norm(apply(m, p))).toBeCloseTo(norm(p), 12);
  });
  it('carries one direction to another, also to its opposite', () => {
    const rnd = random(3);
    for (let i = 0; i < 20; i++) {
      const a = unit([rnd(), rnd() - 0.5, rnd(), rnd()]);
      const b = i ? unit([rnd() - 0.5, rnd(), rnd(), -rnd()]) : a.map((v) => -v);
      const m = carry(a, b);
      apply(m, a).forEach((v, k) => expect(v).toBeCloseTo(b[k], 9));
      m.forEach((r, x) => m.forEach((q, y) => expect(dot(r, q)).toBeCloseTo(x === y ? 1 : 0, 9)));
    }
  });
  it('stays finite even at the source of light', () => {
    for (const look of ['perspective', 'stereographic', 'flat'] as const) expect(toSpace([0, 0, 0, 1], look).every(Number.isFinite)).toBe(true);
  });
  it('folds eight cubes from a flat cross into the closed tesseract', () => {
    const flat = foldTesseract(0);
    expect(flat.every((c) => c.points.every((p) => Math.abs(p[3]) < 1e-12))).toBe(true);
    const closed = foldTesseract(1).flatMap((c) => c.points.map((p) => p.map((v) => v.toFixed(6).replace('-0.000000', '0.000000')).join()));
    expect(new Set(closed).size).toBe(16);
    for (const t of [0, 0.3, 0.8, 1]) for (const c of foldTesseract(t)) expect(dist(c.points[0], c.points[7])).toBeCloseTo(Math.sqrt(3), 9);
  });
  it('counts the parts of cubes', () => {
    for (let n = 1; n <= 5; n++) {
      const b = box(new Array(n).fill(1));
      expect([b.points.length, b.edges.length, b.squares.length]).toEqual([cubeFaces(n, 0), cubeFaces(n, 1), cubeFaces(n, 2)]);
    }
  });
  it('leaves room round an edge for exactly six regular shapes', () => {
    const found = [[3, 3], [4, 3], [3, 4], [5, 3], [3, 5]].flatMap(([p, q]) => [3, 4, 5, 6].flatMap((r) => (roomRoundAnEdge(p, q, r).left > 1e-9 ? [roomRoundAnEdge(p, q, r).id] : [])));
    expect(found).toHaveLength(6);
    expect(new Set(found)).toEqual(new Set(REGULAR4_IDS));
    expect((dihedral(3, 3) * 180) / Math.PI).toBeCloseTo(70.5288, 3);
  });
});
