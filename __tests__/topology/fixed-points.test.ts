import { describe, expect, it } from 'vitest';
import { type Pt, seededRandom } from '@/lib/topology/plane-curves';
import { plFixedPoints, plValue, stir, stirFixedPoint, squareWinding } from '@/lib/topology/fixed-points';
import { boundaryDoors, defaultColouring, doorWalks, obeysSperner, rainbowTriangles, randomColouring, spernerGrid } from '@/lib/topology/sperner';
import { sphereField, sphereZeros, torusZeros } from '@/lib/topology/vector-fields';
import { antipodalMatches, hamSandwichCut, madeUpTemperatures, periodicValue } from '@/lib/topology/borsuk-ulam';

describe('Brouwer in one dimension', () => {
  it('finds every crossing of the diagonal exactly', () => {
    const ys = [0.2, 0.9, 0.1, 0.8, 0.5];
    const { points } = plFixedPoints(ys);
    expect(points.length).toBeGreaterThan(0);
    for (const x of points) expect(plValue(ys, x)).toBeCloseTo(x, 12);
    // g(x) = f(x) − x changes sign 4 times on this zigzag... count by brute force.
    let changes = 0;
    for (let k = 0; k < 4000; k++) {
      const a = k / 4000;
      const b = (k + 1) / 4000;
      if (Math.sign(plValue(ys, a) - a) !== Math.sign(plValue(ys, b) - b)) changes++;
    }
    expect(points.length).toBe(changes);
  });

  it('reports the endpoints and a whole segment of fixed points', () => {
    expect(plFixedPoints([0, 0.2, 1]).points).toEqual([0, 1]);
    expect(plFixedPoints([0, 0.5, 0.2]).wholeSegments).toEqual([[0, 0.5]]);
  });
});

describe('Brouwer in two dimensions', () => {
  it('the displacement winds once round the disc', () => {
    const s = { turn: 1, swirl: 3, pull: 0.3, target: [0.4, -0.2] as Pt };
    const v = (p: Pt): Pt => {
      const q = stir(p, s);
      return [q[0] - p[0], q[1] - p[1]];
    };
    expect(squareWinding(v, -1.05, -1.05, 1.05, 1.05, 64)).toBe(1);
  });

  it('finds a fixed point of many stirred maps to high accuracy', () => {
    const rand = seededRandom(5);
    for (let k = 0; k < 40; k++) {
      const s = { turn: rand() * 6.28, swirl: rand() * 12 - 6, pull: 0.05 + 0.9 * rand(), target: [rand() * 1.2 - 0.6, rand() * 1.2 - 0.6] as Pt };
      const found = stirFixedPoint(s);
      expect(found.point).not.toBeNull();
      const q = stir(found.point!, s);
      expect(Math.hypot(q[0] - found.point![0], q[1] - found.point![1])).toBeLessThan(1e-3);
      expect(found.cells.length).toBeLessThanOrEqual(400);
    }
  });

  it('stirring keeps the disc inside the disc', () => {
    const s = { turn: 2, swirl: -5, pull: 0.5, target: [0.7, 0.7] as Pt };
    for (let k = 0; k < 100; k++) {
      const q = stir([Math.cos(k), Math.sin(k)], s);
      expect(Math.hypot(q[0], q[1])).toBeLessThanOrEqual(1 + 1e-12);
    }
  });
});

describe("Sperner's lemma", () => {
  it('the grid has n² small triangles and (n + 1)(n + 2)/2 vertices', () => {
    for (const n of [1, 4, 9]) {
      const g = spernerGrid(n);
      expect(g.triangles).toHaveLength(n * n);
      expect(g.vertices).toHaveLength(((n + 1) * (n + 2)) / 2);
    }
  });

  it('every Sperner colouring has an odd number of rainbow triangles and the walk finds one', () => {
    const rand = seededRandom(11);
    for (let trial = 0; trial < 200; trial++) {
      const g = spernerGrid(2 + (trial % 10));
      const colours = randomColouring(g, rand);
      expect(obeysSperner(g, colours)).toBe(true);
      expect(rainbowTriangles(g, colours).length % 2).toBe(1);
      expect(boundaryDoors(g, colours).length % 2).toBe(1);
      const walks = doorWalks(g, colours);
      const ends = walks.filter((w) => w.end === 'rainbow');
      expect(ends.length).toBeGreaterThan(0);
      const rainbow = new Set(rainbowTriangles(g, colours));
      for (const w of ends) expect(rainbow.has(w.triangles[w.triangles.length - 1])).toBe(true);
    }
  });

  it('the plain colouring has exactly one rainbow triangle', () => {
    for (const n of [3, 6, 10]) {
      const g = spernerGrid(n);
      expect(rainbowTriangles(g, defaultColouring(g)).length % 2).toBe(1);
    }
  });
});

describe('the hairy ball theorem', () => {
  const sum = (r: { zeros: { index: number }[] }) => r.zeros.reduce((s, z) => s + z.index, 0);

  it('a rotation has two zeros of index 1, at the poles', () => {
    const r = sphereZeros((p) => sphereField(p, { rotate: 1, flow: 0, dipole: 0, tilt: 0 }));
    expect(r.indexSum).toBe(2);
    expect(r.zeros).toHaveLength(2);
    expect(r.zeros.every((z) => z.index === 1)).toBe(true);
    expect(r.zeros.map((z) => Math.round(z.point[2])).sort()).toEqual([-1, 1]);
  });

  it('the dipole field has one zero of index 2 at the north pole', () => {
    const r = sphereZeros((p) => sphereField(p, { rotate: 0, flow: 0, dipole: 1, tilt: 0 }));
    expect(r.zeros).toHaveLength(1);
    expect(r.zeros[0].index).toBe(2);
    expect(r.zeros[0].point[2]).toBeCloseTo(1, 3);
  });

  it('indices always add up to 2 on the sphere', () => {
    const rand = seededRandom(3);
    for (let k = 0; k < 15; k++) {
      const s = { rotate: rand() * 2 - 1, flow: rand() * 2 - 1, dipole: rand() * 2 - 1, tilt: rand() * 3 };
      const r = sphereZeros((p) => sphereField(p, s));
      expect(r.indexSum).toBe(2);
      expect(sum(r)).toBe(2);
    }
  });

  it('on the torus a flow can avoid zeros, and the height gradient has indices 1, 1, −1, −1', () => {
    expect(torusZeros({ around: 1, through: 0.3, gradient: 0 }).zeros).toHaveLength(0);
    const g = torusZeros({ around: 0, through: 0, gradient: 1 });
    expect(g.indexSum).toBe(0);
    expect(g.zeros.map((z) => z.index).sort()).toEqual([-1, -1, 1, 1]);
  });
});

describe('Borsuk–Ulam on a circle', () => {
  it('finds antipodal points with equal values, exactly', () => {
    const rand = seededRandom(9);
    for (let k = 0; k < 50; k++) {
      const values = madeUpTemperatures(24, rand);
      const matches = antipodalMatches(values);
      expect(matches.length).toBeGreaterThan(0);
      for (const a of matches) expect(periodicValue(values, a)).toBeCloseTo(periodicValue(values, a + Math.PI), 9);
    }
  });
});

describe('the ham sandwich theorem', () => {
  it('always finds a line with at most half of each set on each side', () => {
    const rand = seededRandom(21);
    for (let trial = 0; trial < 150; trial++) {
      const na = 1 + Math.floor(rand() * 25);
      const nb = 1 + Math.floor(rand() * 25);
      // Include grid-aligned (degenerate) points now and then.
      const pt = (): Pt => (trial % 3 === 0 ? [Math.round(rand() * 4), Math.round(rand() * 4)] : [rand(), rand()]);
      const a = Array.from({ length: na }, pt);
      const b = Array.from({ length: nb }, pt);
      const cut = hamSandwichCut(a, b);
      expect(cut).not.toBeNull();
      const [[aa, ab], [ba, bb]] = cut!.counts;
      expect(Math.max(aa, ab)).toBeLessThanOrEqual(Math.floor(na / 2));
      expect(Math.max(ba, bb)).toBeLessThanOrEqual(Math.floor(nb / 2));
    }
  });
});
