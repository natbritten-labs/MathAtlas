import { describe, expect, it } from 'vitest';
import { countBelow, drumSound, folded, hearShape, lowestOfRound, makeDrum, pitch, ROUND_LOWEST, SHAPES, SPACING, sides, strike, transplant, weyl } from '@/lib/pdes/drums';
import { area, delaunay, inside, meshOf, outline, perimeter, valueAt, type P2 } from '@/lib/pdes/mesh';
import { GWW_DRUMS } from '@/lib/fourier/drums';
import { besselZero } from '@/lib/fourier/bessel';

const shape = (id: string, s = SPACING) => SHAPES.find((q) => q.id === id)!.shape(s);

describe('meshes', () => {
  it('triangulates without gaps', () => {
    for (const { id } of SHAPES) {
      const p = shape(id);
      const m = meshOf(p, SPACING);
      const total = m.triangles.reduce((s, t) => s + area(t.map((i) => [m.x[i], m.y[i]] as P2)), 0);
      expect(total / area(p)).toBeCloseTo(1, 9);
      expect(m.x.length).toBeLessThan(1500);
    }
    expect(delaunay([[0, 0], [1, 0], [0, 1], [1, 1.1]])).toHaveLength(2);
  });
  it('says what is wrong with an outline', () => {
    expect(typeof outline([[0, 0], [0.01, 0]], 0.1)).toBe('string');
    expect(outline([[-1, -1], [1, 1], [1, -1], [-1, 1]], 0.1)).toMatch(/crosses/);
    const ok = outline([[1, 1], [1, -1], [-1, -1], [-1, 1]], 0.1) as P2[];
    expect(area(ok)).toBeGreaterThan(3.8);
  });
});

describe('the modes of a drum', () => {
  it('finds the zeros of Bessel functions in a round drum, both of each pair', () => {
    const d = makeDrum(shape('round'), 40);
    const exact = [besselZero(0, 1), besselZero(1, 1), besselZero(1, 1), besselZero(2, 1), besselZero(2, 1), besselZero(0, 2), besselZero(3, 1), besselZero(3, 1), besselZero(1, 2), besselZero(1, 2)];
    exact.forEach((z, i) => expect(Math.sqrt(d.values[i]) / z).toBeCloseTo(1, 2));
    expect(exact[0] ** 2).toBeCloseTo(ROUND_LOWEST, 9);
    for (const k of [5, 17, 38]) expect(countBelow(d, (d.values[k] + d.values[k + 1]) / 2)).toBe(k + 1);
    expect(pitch(ROUND_LOWEST)).toBeCloseTo(110, 9);
  });
  it('comes closer by about four each time the triangles are halved', () => {
    const exact = (Math.PI / 1.8) ** 2 * 2;
    const error = [0.2, 0.1].map((s) => Math.abs(makeDrum(shape('square', s), 1, s).values[0] - exact));
    expect(error[0] / error[1]).toBeGreaterThan(3);
    expect(error[1] / exact).toBeLessThan(0.003);
  });
  it('misses no mode in any of the shapes, and none is lower than the round drum of the same area', () => {
    for (const { id } of SHAPES) {
      const d = makeDrum(shape(id), 40);
      expect(d.values).toHaveLength(40);
      expect(countBelow(d, (d.values[38] + d.values[39]) / 2)).toBe(39);
      expect(d.values[0]).toBeGreaterThan(0.995 * lowestOfRound(area(d.shape)));
      const h = hearShape(d.values);
      expect(h.area / area(d.shape)).toBeGreaterThan(0.85);
      expect(h.area / area(d.shape)).toBeLessThan(1.15);
      expect(Math.abs(weyl(area(d.shape), perimeter(d.shape), d.values[39]) - 39.5)).toBeLessThan(3);
    }
  });
  it('makes a sound of the right notes', () => {
    const d = makeDrum(shape('square'), 12, 0.15);
    const centre = strike(d, 0, 0);
    // The second and third modes have a still line through the middle.
    expect(Math.abs(centre[1]) + Math.abs(centre[2])).toBeLessThan(0.05 * Math.abs(centre[0]));
    const s = drumSound(d.values, centre, 0.5, 8000);
    expect(Math.max(...s)).toBeLessThanOrEqual(0.901);
    const power = (f: number) => Math.hypot(...[Math.cos, Math.sin].map((g) => s.reduce((q, v, i) => q + v * g((2 * Math.PI * f * i) / 8000), 0)));
    expect(power(pitch(d.values[0]))).toBeGreaterThan(5 * power(pitch(d.values[0]) * 1.2));
  });
});

describe('two drums that sound the same', () => {
  const { a, b, recipe } = transplant();
  it('cuts both drums into the same seven triangles', () => {
    for (const t of [a, b]) {
      expect(t.tiles).toHaveLength(7);
      t.next.forEach((row, i) => row.forEach((j, s) => j >= 0 && expect(t.next[j][s]).toBe(i)));
    }
    recipe.forEach((r) => expect(r.filter(Boolean).map(Math.abs)).toEqual([1, 1, 1]));
  });
  it('turns every mode of one into a mode of the other', () => {
    const [d1, d2] = GWW_DRUMS.map((g) => makeDrum(sides(g.vertices, 0.2), 6, 0.2));
    d1.values.forEach((v, i) => expect(d2.values[i] / v).toBeCloseTo(1, 2));
    // Driscoll 1997 has 2.53794 for the lowest.
    expect(d1.values[0]).toBeGreaterThan(2.5);
    expect(d1.values[0]).toBeLessThan(2.58);
    for (const k of [0, 1, 2]) {
      let [cross, own, theirs] = [0, 0, 0];
      for (let x = -2.9; x < 3; x += 0.2)
        for (let y = -2.9; y < 3; y += 0.2) {
          const i = b.tiles.findIndex((t) => inside(t, x, y));
          if (i < 0) continue;
          let v = 0;
          recipe[i].forEach((c, j) => c && (v += c * (valueAt(d1.mesh, d1.modes[k], ...folded(b.tiles[i], a.tiles[j], x, y)) ?? 0)));
          const w = valueAt(d2.mesh, d2.modes[k], x, y) ?? 0;
          cross += v * w;
          own += v * v;
          theirs += w * w;
        }
      expect(Math.abs(cross) / Math.sqrt(own * theirs)).toBeGreaterThan(0.99);
    }
  });
});
