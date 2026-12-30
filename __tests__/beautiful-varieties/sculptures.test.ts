import { describe, expect, it } from 'vitest';
import { RECORD_SURFACES, kummerImplicit, kummerNodes } from '@/lib/beautiful-varieties/record-surfaces';
import { alongLine, cubicLines, KUMMER_MU2, realRoots, SCULPTURES, valueAt, type Vec3 } from '@/lib/beautiful-varieties/sculptures';

const [cubic, kummer, barth, endrass] = SCULPTURES;
const at = (p: Vec3, axis: number, h: number): Vec3 => p.map((v, i) => v + (i === axis ? h : 0)) as Vec3;
const axis = (i: number): Vec3 => [0, 1, 2].map((j) => +(i === j)) as Vec3;
/** The coefficient of t along an axis is the partial derivative, exactly */
const gradient = (s: (typeof SCULPTURES)[number], p: Vec3) => [0, 1, 2].map((i) => alongLine(s, p, axis(i))[1]);
const SAMPLES: Vec3[] = [[0.3, -0.7, 1.1], [1.4, 0.2, -0.6], [-0.9, -1.3, 0.4], [0.05, 0.6, 1.9]];

describe('the sculptures', () => {
  it('agree with the equations used in the lesson', () => {
    const named = (name: string) => RECORD_SURFACES.find((s) => s.name.startsWith(name))!.implicit;
    for (const [x, y, z] of SAMPLES) {
      expect(valueAt(cubic, [x, y, z]) - 1).toBeCloseTo(named('Cayley')(x, y, z), 9);
      expect(valueAt(kummer, [x, y, z])).toBeCloseTo(kummerImplicit(KUMMER_MU2)(x, y, z), 9);
      expect(valueAt(barth, [x, y, z])).toBeCloseTo(-named('Barth sextic')(x, y, z), 9);
    }
  });

  it.each(SCULPTURES.map((s) => [s.id, s] as const))('%s has true nodes where it says', (_, s) => {
    for (const p of s.points) {
      const size = Math.hypot(...SAMPLES.map((q) => valueAt(s, q)));
      expect(Math.abs(valueAt(s, p) - s.level) / size).toBeLessThan(1e-10);
      expect(Math.hypot(...gradient(s, p)) / size).toBeLessThan(1e-9);
      // An ordinary double point: the second derivatives do not degenerate
      const h = 1e-4;
      const H = [0, 1, 2].map((i) => {
        const [a, b] = [gradient(s, at(p, i, h)), gradient(s, at(p, i, -h))];
        return a.map((v, j) => (v - b[j]) / (2 * h));
      });
      const det = H[0][0] * (H[1][1] * H[2][2] - H[1][2] * H[2][1]) - H[0][1] * (H[1][0] * H[2][2] - H[1][2] * H[2][0]) + H[0][2] * (H[1][0] * H[2][1] - H[1][1] * H[2][0]);
      // Negative: two ways up and one down, so raising the level joins the two cones of stone by a neck
      expect(det).toBeLessThan(-1);
    }
    const distinct = new Set(s.points.map((p) => p.map((v) => (v + 1e-9).toFixed(5)).join()));
    expect(distinct.size).toBe(s.points.length);
  });

  it('show the known number of nodes', () => {
    // Fifteen of Barth's are at infinity, and twenty-four of this form of Endraß's
    expect(SCULPTURES.map((s) => s.points.length)).toEqual([4, 16, 65 - 15, 168 - 24]);
    const known = kummerNodes(KUMMER_MU2);
    for (const p of kummer.points) expect(Math.min(...known.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])))).toBeLessThan(1e-9);
  });

  it('has Endraß’s eight planes and quartic squared, so its double lines meet the quartic in nodes', () => {
    // Swapping the sign of √2 in the quartic gives the form drawn in the lesson; both have the same planes
    const lesson = RECORD_SURFACES.find((s) => s.degree === 8)!.implicit;
    for (const y of [0.3, 1.7]) for (const z of [0, 0.8]) expect(valueAt(endrass, [1, y, z])).toBeGreaterThanOrEqual(0);
    // On a plane the product vanishes in both, leaving minus a square in the lesson and plus one here
    for (const y of [0.3, 1.7]) expect(lesson(1, y, 0.8)).toBeLessThanOrEqual(0);
  });
});

describe('the lines on the cubic', () => {
  it.each([5, 3.2, 1.4])('lie on the surface at level %d, and there are 24 different ones', (c) => {
    const lines = cubicLines(c);
    for (const { at: p, dir } of lines) {
      alongLine(cubic, p, dir).forEach((v, i) => expect(v).toBeCloseTo(i ? 0 : c, 10));
      expect(Math.hypot(...dir)).toBeCloseTo(1, 12);
    }
    const names = new Set(lines.map(({ at: p, dir }) => {
      const k = p.reduce((s, v, i) => s + v * dir[i], 0);
      const lead = Math.sign(dir.find((v) => Math.abs(v) > 1e-9)!);
      return [...p.map((v, i) => v - k * dir[i]), ...dir.map((v) => v * lead)].map((v) => (v + 1e-9).toFixed(6)).join();
    }));
    expect(names.size).toBe(24);
  });

  it('is Clebsch’s diagonal cubic at level 5', () => {
    for (const [x, y, z] of SAMPLES) {
      const five = [1 + x + y + z, 1 + x - y - z, 1 - x + y - z, 1 - x - y + z, -4];
      expect(five.reduce((s, v) => s + v, 0)).toBeCloseTo(0, 12);
      expect(five.reduce((s, v) => s + v ** 3, 0)).toBeCloseTo(12 * (valueAt(cubic, [x, y, z]) - 5), 9);
    }
  });

  it('fold in fours onto the edges between the nodes at level 1', () => {
    const [p, q] = cubic.points;
    const along = q.map((v, i) => v - p[i]) as Vec3;
    alongLine(cubic, p, along).forEach((v, i) => expect(v).toBeCloseTo(i ? 0 : 1, 12));
  });
});

describe('crossings of a straight line', () => {
  it('finds every root, however close', () => {
    // (t − 1)(t − 1.001)(t + 2)(t² + 1)
    const product = [[-1, 1], [-1.001, 1], [2, 1], [1, 0, 1]].reduce((a, b) => {
      const out = new Array(a.length + b.length - 1).fill(0);
      a.forEach((u, i) => b.forEach((v, j) => { out[i + j] += u * v; }));
      return out;
    }, [1]);
    const roots = realRoots(product, -5, 5);
    expect(roots).toHaveLength(3);
    [-2, 1, 1.001].forEach((r, i) => expect(roots[i]).toBeCloseTo(r, 9));
  });

  it('never meets a surface more often than its degree', () => {
    for (const s of SCULPTURES) {
      let most = 0;
      for (let k = 0; k < 400; k++) {
        const dir: Vec3 = [Math.sin(k), Math.cos(2.3 * k), Math.sin(1.7 * k + 1)];
        const p: Vec3 = [0.5 * Math.sin(5.1 * k), 0.5 * Math.cos(3.3 * k), 0.5 * Math.sin(2.9 * k)];
        const poly = alongLine(s, p, dir);
        poly[0] -= s.level;
        expect(poly.length).toBe(s.degree + 1);
        most = Math.max(most, realRoots(poly, -50, 50).length);
      }
      expect(most).toBe(s.degree);
    }
  });
});
