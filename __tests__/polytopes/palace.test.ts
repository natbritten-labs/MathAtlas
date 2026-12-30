import { describe, expect, it } from 'vitest';
import { cellShells, cellSteps, dihedral, regular4, sameLength, toSpace } from '@/lib/polytopes/four';
import { CIRCUMRADIUS, FACE_AXES, faceAngle, INRADIUS, conjugate, leftTurn, lift, nearestCell, palaceCells, ringOf, thirteen, throughCells, times } from '@/lib/polytopes/palace';
import { apply, dist, dot, mean, mix, norm, random, scale, unit } from '@/lib/polytopes/vec';

const shape = regular4('120');
const cells = palaceCells();
/** The library's cell with the same middle as each of ours */
const twin = cells.map((c) => shape.cells.findIndex((k) => dot(k.normal, c) > 1 - 1e-9));
const share = (a: number, b: number) => shape.cells[twin[a]].faces.filter((f) => shape.cells[twin[b]].faces.includes(f)).length;

describe('the palace of 120 cells', () => {
  it('is the 120-cell, with all its parts and equal edges', () => {
    expect([shape.points.length, shape.edges.length, shape.faces.length, shape.cells.length]).toEqual([600, 1200, 720, 120]);
    expect(sameLength(shape)).toBe(true);
    expect(new Set(twin).size).toBe(120);
    expect(twin).not.toContain(-1);
    shape.cells.forEach((c) => expect([c.faces.length, c.corners.length]).toEqual([12, 20]));
  });
  it('comes in shells of 1, 12, 20, 12, 30, 12, 20, 12 and 1', () => {
    for (const from of [0, 47]) expect(cellShells(shape, from).map((s) => s.length)).toEqual([1, 12, 20, 12, 30, 12, 20, 12, 1]);
    expect(Math.max(...cellSteps(shape))).toBe(5);
  });
  it('has middles that form a group, so one set of twelve walls serves every cell', () => {
    for (const a of cells) for (const b of cells.slice(0, 40)) expect(Math.max(...cells.map((c) => dot(c, times(a, b))))).toBeCloseTo(1, 9);
    expect(apply(leftTurn(cells[7]), cells[20])).toEqual(times(cells[7], cells[20]).map((v) => expect.closeTo(v, 12)));
    const step = cells.filter((c) => Math.abs(c[3] - Math.cos(Math.PI / 5)) < 1e-9);
    expect(step).toHaveLength(12);
    cells.forEach((_, i) => step.forEach((g) => expect(share(i, nearestCell(times(cells[i], g)))).toBe(1)));
  });
  it('reaches as far to faces and corners as the real cells do', () => {
    const c = shape.cells[0];
    for (const f of c.faces) expect(Math.acos(dot(unit(mean(shape.faces[f].map((i) => shape.points[i]))), c.normal))).toBeCloseTo(INRADIUS, 9);
    for (const i of c.corners) expect(Math.acos(dot(shape.points[i], c.normal))).toBeCloseTo(CIRCUMRADIUS, 9);
    expect(FACE_AXES).toHaveLength(6);
  });
  it('has films that are the flat faces, carried to the sphere and spread out in space', () => {
    const rnd = random(4);
    shape.faces.forEach((face, f) => {
      const [a, b] = shape.cells.flatMap((c) => (c.faces.includes(f) ? [c.normal] : []));
      const wall = a.map((v, k) => v - b[k]);
      for (let n = 0; n < 4; n++) {
        // A point of the flat pentagon, straight from its corners
        const weights = face.map(() => rnd());
        const total = weights.reduce((s, w) => s + w, 0);
        const flat = [0, 1, 2, 3].map((k) => face.reduce((s, i, j) => s + (weights[j] / total) * shape.points[i][k], 0));
        // The library spreads the sphere out from w = 1, the room from w = −1
        const x = toSpace(unit([flat[0], flat[1], flat[2], -flat[3]]), 'stereographic');
        const back = lift(x);
        expect(dist(scale(back, 1 / norm(back)), unit(flat))).toBeLessThan(1e-9);
        // It satisfies the equation of the wall that the picture draws, a sphere or a plane of our space
        expect(Math.abs(wall[3] * dot(x, x) - 2 * dot(x, wall) - wall[3])).toBeLessThan(1e-9 * (1 + dot(x, x)));
      }
    });
  });
  it('follows a line through the same cells as looking up the nearest middle at every step', () => {
    const rnd = random(11);
    for (let n = 0; n < 40; n++) {
      const o = [0, 1, 2].map(() => 3 * (rnd() - 0.5));
      const d = unit([0, 1, 2].map(() => rnd() - 0.5));
      const passed = throughCells(o, d);
      expect(passed.length).toBeLessThan(20);
      expect(passed.at(-1)!.leave).toBe(Infinity);
      for (const p of passed) {
        if (p.leave - p.enter < 1e-7) continue;
        const t = p.leave === Infinity ? p.enter + 50 : (p.enter + p.leave) / 2;
        const q = lift(o.map((v, i) => v + t * d[i]));
        const best = shape.cells.map((c) => dot(c.normal, q));
        expect(best.indexOf(Math.max(...best))).toBe(twin[p.cell]);
      }
    }
  });
  it('meets as soap foam does: three films at 120° on every edge, four edges at about 109.5° at every corner', () => {
    shape.edges.forEach(([a, b]) => expect(shape.faces.filter((f) => f.includes(a) && f.includes(b))).toHaveLength(3));
    shape.points.slice(0, 60).forEach((p, i) => {
      // Directions along the sphere, whose angles the picture keeps
      const ways = shape.edges.filter((e) => e.includes(i)).map(([a, b]) => shape.points[a === i ? b : a]).map((q) => unit(q.map((v, k) => v - dot(p, q) * p[k])));
      expect(ways).toHaveLength(4);
      ways.forEach((u, j) => ways.slice(j + 1).forEach((v) => expect(dot(u, v)).toBeCloseTo(-1 / 3, 9)));
    });
  });
  it('follows a line through the shape after a turn', () => {
    const turn = leftTurn(cells[31]);
    const back = turn[0].map((_, i) => turn.map((row) => row[i]));
    const plain = throughCells([0.3, 0.2, 1.4], [0.1, -0.2, -1]).map((p) => cells[p.cell]);
    throughCells([0.3, 0.2, 1.4], [0.1, -0.2, -1], back).forEach((p, i) => expect(dot(apply(turn, cells[p.cell]), plain[i])).toBeCloseTo(1, 9));
  });
  it('divides into twelve rings of ten, each closing after ten faces', () => {
    const seen = new Set<string>();
    cells.forEach((_, i) => {
      const ring = ringOf(i, 2);
      expect(new Set(ring).size).toBe(10);
      ring.forEach((c, k) => {
        const [before, after] = [ring[(k + 9) % 10], ring[(k + 1) % 10]];
        expect(share(c, after)).toBe(1);
        // Straight on: the middles before and after lie in one plane with this one
        expect(dist(mix(cells[before], cells[after], 0.5), scale(cells[c], Math.cos(Math.PI / 5)))).toBeLessThan(1e-9);
      });
      seen.add(ring.slice().sort((a, b) => a - b).join());
    });
    expect(seen.size).toBe(12);
    // The ring linked with a ring lies in the plane at right angles to it, and is one of the twelve
    const ring = ringOf(5, 2);
    const linked = cells.flatMap((c, i) => (ring.every((k) => Math.abs(dot(c, cells[k])) < 1e-9) ? [i] : []));
    expect(seen.has(linked.join())).toBe(true);
  });
  it('closes the gaps between thirteen dodecahedra only when they are bent far enough', () => {
    expect(faceAngle(1e-5)).toBeCloseTo(dihedral(5, 3), 6);
    expect(3 * faceAngle(1e-5)).toBeLessThan(2 * Math.PI - 0.17);
    expect(3 * faceAngle(INRADIUS)).toBeCloseTo(2 * Math.PI, 9);
    const found = thirteen(INRADIUS).map((m) => nearestCell(m[3]));
    expect(new Set(found).size).toBe(13);
    thirteen(INRADIUS).forEach((m, i) => expect(dot(m[3], cells[found[i]])).toBeCloseTo(1, 9));
    // Held back, a neighbour only slides away along the line from the first
    thirteen(0.1, () => 0.05).slice(1).forEach((m) => expect(Math.acos(m[3][3])).toBeCloseTo(0.25, 9));
    expect(times(conjugate(cells[3]), cells[3])[3]).toBeCloseTo(1, 12);
  });
});
