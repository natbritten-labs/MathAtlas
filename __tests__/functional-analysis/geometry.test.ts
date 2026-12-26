import { describe, expect, it } from 'vitest';
import { makeRng } from '@/lib/mechanics/numerics';
import { angle, family, GRID, gramSchmidt, inner, mix, N, project, push, sample, shape, size, stroke, type Curve } from '@/lib/functional-analysis/curves';
import { allowedAt, between, dot2, ellipseNorm, hull, nearestOnLine, parallelogram, plus, pNormOf, polygonNorm, shortestRegion, stretchOf, type Vec } from '@/lib/functional-analysis/planes';
import { LEAST, MOST, polar, SOLIDS, symmetricHull } from '@/lib/functional-analysis/solids';
import { cornerTest, heavyRope, pingPong, ropeEnergy, ropeOver, SETS, type SetId } from '@/lib/functional-analysis/shadows';
import { ballCrowd, ballVolume, catalogue, entryAt, fits, lookUp, obeyLimit, roomLeft } from '@/lib/functional-analysis/crowds';

const rng = makeRng(5);
const wild = (): Curve => sample(() => rng.gaussian());

describe('curves', () => {
  it('has families that are orthonormal on the grid', () => {
    for (const id of ['sines', 'steps', 'polynomials'] as const) {
      const f = family(id, id === 'polynomials' ? 24 : 40);
      expect(f.length).toBe(id === 'polynomials' ? 24 : 40);
      f.forEach((a, i) => f.forEach((b, j) => expect(inner(a, b)).toBeCloseTo(i === j ? 1 : 0, 8)));
    }
    const all = family('sines', N);
    expect(inner(all[N - 1], all[N - 1])).toBeCloseTo(1, 10);
  });
  it('projects to the nearest point, with the error at right angles', () => {
    const f = shape('mixed');
    const list = [shape('hill'), shape('step'), shape('wave')];
    const e = gramSchmidt(list);
    const { shadow, parts } = project(f, e);
    const error = mix(1, f, -1, shadow);
    for (const g of list) expect(inner(error, g)).toBeCloseTo(0, 10);
    expect(size(shadow, 'two') ** 2 + size(error, 'two') ** 2).toBeCloseTo(size(f, 'two') ** 2, 10);
    expect(parts.reduce((s, c) => s + c * c, 0)).toBeCloseTo(size(shadow, 'two') ** 2, 10);
    expect(gramSchmidt([list[0], list[0], list[1]])[1]).toBeNull();
  });
  it('measures lengths and angles that are known', () => {
    expect(size(shape('step'), 'one')).toBeCloseTo(0.7, 12);
    expect(size(sample((x) => Math.sin(2 * Math.PI * x)), 'two')).toBeCloseTo(Math.SQRT1_2, 10);
    expect(size(sample((x) => Math.cos(Math.PI * x)), 'slope')).toBeCloseTo(Math.sqrt((1 + Math.PI ** 2) / 2), 2);
    expect(angle(sample((x) => Math.sin(Math.PI * x)), sample((x) => Math.sin(2 * Math.PI * x)))).toBeCloseTo(90, 8);
    expect(angle(shape('hill'), new Float64Array(N))).toBeNull();
  });
  it('is drawn on with a pen or with keys', () => {
    const f = stroke(new Float64Array(N), 0.25, 0, 0.75, 1);
    expect(f[32]).toBe(0);
    expect(f[96]).toBe(1);
    expect(f[64]).toBeCloseTo(0.5, 10);
    expect(stroke(f, 0.1, 0.3, 0.1, 0.4)[12]).toBe(0.4);
    expect(push(f, 0.5, 0.2)[64] - f[64]).toBeCloseTo(0.2, 2);
    expect(GRID[0]).toBe(0.5 / N);
  });
});

describe('norms of the plane', () => {
  const some = (): Vec => [rng.gaussian(), rng.gaussian()];
  const norms = [pNormOf(1), pNormOf(1.5), pNormOf(2), pNormOf(7), pNormOf(Infinity), polygonNorm([[1, 0.2], [0.3, 1], [-0.8, 0.7]])!, ellipseNorm(1.6, 0.5)];
  it('are norms, with the dual measured as the largest value on the ball', () => {
    for (const n of norms)
      for (let i = 0; i < 40; i++) {
        const [a, b] = [some(), some()];
        expect(n.size(plus(a, b))).toBeLessThanOrEqual(n.size(a) + n.size(b) + 1e-9);
        expect(n.size([-3 * a[0], -3 * a[1]])).toBeCloseTo(3 * n.size(a), 9);
        const direct = Math.max(...n.edge.map((v) => dot2(a, v)));
        expect(n.dual(a)).toBeGreaterThanOrEqual(direct - 1e-9);
        expect(n.dual(a)).toBeLessThan(direct * 1.002);
        n.edge.forEach((v) => expect(n.size(v)).toBeCloseTo(1, 8));
        n.dualEdge.forEach((v) => expect(n.dual(v)).toBeCloseTo(1, 8));
      }
  });
  it('fails the triangle inequality below p = 1', () => {
    const n = pNormOf(0.5);
    expect(n.convex).toBe(false);
    expect(n.size([1, 1])).toBeCloseTo(4, 10);
  });
  it('obeys the parallelogram law only for ellipses', () => {
    for (let i = 0; i < 20; i++) expect(parallelogram(ellipseNorm(1.7, 0.4), some(), some())).toBeCloseTo(1, 9);
    for (const p of [1, 1.5, 3, 8]) expect(parallelogram(pNormOf(p), [1, 0], [0, 1])).toBeCloseTo(2 ** (2 / p - 1), 9);
    expect(parallelogram(pNormOf(Infinity), [1, 0], [0, 1])).toBeCloseTo(0.5, 10);
  });
  it('drops flat hulls and points inside a side', () => {
    expect(polygonNorm([[1, 1], [2, 2]])).toBeNull();
    expect(hull([[0, 0], [1, 0], [2, 0], [2, 2], [0, 2], [1, 1]])).toHaveLength(4);
  });
  it('finds every shortest way', () => {
    const taxi = pNormOf(1);
    const region = shortestRegion(taxi, [0, 0], [2, 1]);
    expect(region).toHaveLength(4);
    for (const p of region) expect(taxi.size(p) + taxi.size(plus([2, 1], p, -1))).toBeCloseTo(3, 9);
    expect(shortestRegion(taxi, [0, 0], [2, 0])).toHaveLength(2);
    expect(shortestRegion(pNormOf(2), [0, 0], [2, 1])).toHaveLength(2);
  });
  it('finds a stretch of nearest points where the ball is flat, and one where it is round', () => {
    const flat = nearestOnLine(pNormOf(Infinity), [0, 1], [0, 0], [1, 0]);
    expect([flat.value, flat.from, flat.to]).toEqual([expect.closeTo(1, 8), expect.closeTo(-1, 5), expect.closeTo(1, 5)]);
    const round = nearestOnLine(pNormOf(2), [0.3, 1], [0, 0], [1, 0]);
    expect(round.from).toBeCloseTo(0.3, 3);
    expect(round.to).toBeCloseTo(0.3, 3);
  });
  it('knows operator norms with closed forms', () => {
    const [a, b]: Vec[] = [[1, -2], [3, 0.5]];
    expect(stretchOf(pNormOf(1), a, b).value).toBeCloseTo(3.5, 9);
    expect(stretchOf(pNormOf(Infinity), a, b).value).toBeCloseTo(4, 9);
    const s = 1 + 4 + 9 + 0.25;
    const det = 0.5 + 6;
    expect(stretchOf(pNormOf(2), a, b).value).toBeCloseTo(Math.sqrt((s + Math.sqrt(s * s - 4 * det * det)) / 2), 8);
  });
  it('has log-convex norms in 1⁄p (Riesz–Thorin)', () => {
    const [a, b]: Vec[] = [[1, -2], [3, 0.5]];
    const at = (t: number) => Math.log(stretchOf(pNormOf(t === 0 ? Infinity : 1 / t), a, b).value);
    for (let t = 0.1; t < 0.95; t += 0.1) expect(at(t)).toBeLessThanOrEqual((at(t - 0.1) + at(Math.min(1, t + 0.1))) / 2 + 1e-6);
  });
  it('allows exactly the extensions of norm at most 1', () => {
    for (const n of norms) {
      const [u, v]: Vec[] = [[1, 0.3], [-0.2, 1]];
      const c = 0.7 * n.size(u);
      const { from, to } = allowedAt(n, u, c, v);
      expect(from).toBeLessThanOrEqual(to + 1e-9);
      const functional = (d: number): Vec => { const k = u[0] * v[1] - u[1] * v[0]; return [(c * v[1] - d * u[1]) / k, (d * u[0] - c * v[0]) / k]; };
      expect(n.dual(functional(from))).toBeCloseTo(1, 4);
      expect(n.dual(functional(to))).toBeCloseTo(1, 4);
      expect(n.dual(functional((from + to) / 2))).toBeLessThanOrEqual(1 + 1e-6);
      expect(n.dual(functional(to + 0.1))).toBeGreaterThan(1);
    }
  });
  it('leaves one extension at the edge of a round ball and many at a corner', () => {
    const round = allowedAt(pNormOf(2), [1, 0], 1, [0, 1]);
    expect(round.to - round.from).toBeLessThan(0.05);
    const corner = allowedAt(pNormOf(1), [1, 0], 1, [0, 1]);
    expect(corner.from).toBeCloseTo(-1, 6);
    expect(corner.to).toBeCloseTo(1, 6);
  });
  it('finds the gap between convex shapes', () => {
    const box = (x: number, y: number): Vec[] => [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
    expect(between(box(0, 0), box(3, 0.5))!.distance).toBeCloseTo(2, 12);
    expect(between(box(0, 0), box(2, 2))!.distance).toBeCloseTo(Math.SQRT2, 12);
    expect(between(box(0, 0), box(0.5, 0.5))).toBeNull();
    expect(between([[-2, 0.4], [2, 0.4], [2, 0.6], [-2, 0.6]], [[0.4, -2], [0.6, -2], [0.6, 2], [0.4, 2]])).toBeNull();
  });
});

describe('solids', () => {
  it('knows the cube and its dual', () => {
    const cube = symmetricHull(SOLIDS.cube.points)!;
    expect([cube.corners.length, cube.faces.length]).toEqual([8, 6]);
    expect(cube.volume).toBeCloseTo(8, 9);
    const dual = polar(cube)!;
    expect([dual.corners.length, dual.faces.length]).toEqual([6, 8]);
    expect(cube.volume * dual.volume).toBeCloseTo(LEAST, 9);
  });
  it('keeps the volume product between its bounds, and is its own double dual', () => {
    for (const s of Object.values(SOLIDS)) {
      const a = symmetricHull(s.points)!;
      const b = polar(a)!;
      const c = polar(b)!;
      expect(a.volume * b.volume).toBeGreaterThan(LEAST - 1e-6);
      expect(a.volume * b.volume).toBeLessThan(MOST);
      expect(c.volume).toBeCloseTo(a.volume, 6);
      expect(b.corners.length).toBe(a.faces.length);
      // Euler: corners − edges + faces = 2.
      expect(a.corners.length - a.faces.reduce((t, f) => t + f.loop.length, 0) / 2 + a.faces.length).toBe(2);
    }
    expect(symmetricHull([[1, 0, 0], [0, 1, 0], [1, 1, 0]])).toBeNull();
  });
});

describe('nearest points', () => {
  it('passes the corner test in every convex set', () => {
    for (const id of Object.keys(SETS) as SetId[])
      for (let i = 0; i < 5; i++) {
        const f = wild();
        const p = SETS[id].to(f);
        expect(size(mix(1, SETS[id].to(p), -1, p), 'sup')).toBeLessThan(1e-9);
        for (let j = 0; j < 5; j++) expect(cornerTest(f, p, SETS[id].to(wild()))).toBeLessThan(1e-9);
      }
  });
  it('comes ever nearer to every point both sets share', () => {
    const f = wild();
    const path = pingPong(f, 'rising', 'balanced', 30);
    const shared = sample((x) => x - 0.5);
    for (let i = 1; i < path.length; i++) expect(size(mix(1, path[i], -1, shared), 'two')).toBeLessThanOrEqual(size(mix(1, path[i - 1], -1, shared), 'two') + 1e-12);
  });
  it('stretches a rope the same way two ways', () => {
    const o = mix(1, shape('mixed'), 0.1, shape('saw'));
    const a = ropeOver(o);
    const b = heavyRope(o, 0, 3000, new Float64Array(N).fill(2));
    a.forEach((v, i) => {
      expect(v).toBeGreaterThanOrEqual(o[i] - 1e-12);
      expect(b[i]).toBeCloseTo(v, 4);
    });
    expect(ropeEnergy(a, 0)).toBeLessThan(ropeEnergy(o.map((v) => Math.max(0, v)), 0));
  });
  it('hangs as a parabola where nothing is in the way', () => {
    const u = heavyRope(new Float64Array(N).fill(-9), 4, 3000, new Float64Array(N));
    expect(u[63]).toBeCloseTo(-0.5, 3);
  });
});

describe('crowds', () => {
  it('knows volumes, and the spread of points in a ball', () => {
    expect(ballVolume(2)).toBeCloseTo(Math.PI, 12);
    expect(ballVolume(3)).toBeCloseTo((4 / 3) * Math.PI, 12);
    expect(ballVolume(5)).toBeCloseTo((8 * Math.PI ** 2) / 15, 12);
    const mean = (a: Float64Array) => a.reduce((s, v) => s + v, 0) / a.length;
    for (const n of [2, 20, 200]) {
      const c = ballCrowd(n, 2000);
      expect(mean(c.radius)).toBeCloseTo(n / (n + 1), 1);
      expect(mean(c.first.map((v) => v * v))).toBeCloseTo(1 / (n + 2), 1);
    }
    expect(mean(ballCrowd(500, 400).apart)).toBeCloseTo(Math.SQRT2, 2);
  });
  it('fits seven pebbles in the disc and never more', () => {
    const seven: [number, number][] = [[0, 0], ...[0, 1, 2, 3, 4, 5].map((k): [number, number] => [Math.cos((k * Math.PI) / 3), Math.sin((k * Math.PI) / 3)])];
    seven.forEach((p, i) => expect(fits(seven.slice(0, i), ...p)).toBe(true));
    expect(roomLeft(seven)).toBeNull();
    expect(roomLeft(seven.slice(0, 5))).not.toBeNull();
    // Six at the edge leave a single place, the middle; whatever else is there, no place is missed.
    expect(roomLeft(seven.slice(1))).toEqual([expect.closeTo(0, 9), expect.closeTo(0, 9)]);
    for (let t = 0; t < 200; t++) {
      const list: [number, number][] = [];
      for (let q = 0; q < 60; q++) {
        const [r, a] = [Math.sqrt(rng.uniform()), 2 * Math.PI * rng.uniform()];
        if (fits(list, r * Math.cos(a), r * Math.sin(a))) list.push([r * Math.cos(a), r * Math.sin(a)]);
      }
      const spot = roomLeft(list);
      if (spot) expect(fits(list, ...spot)).toBe(true);
      else for (let i = -20; i <= 20; i++) for (let j = -20; j <= 20; j++) expect(fits(list, i / 20, j / 20)).toBe(false);
    }
  });
  it('has an entry within ε of every curve that obeys the slope limit', () => {
    for (const K of [1, 3, 6])
      for (const e of [0.5, 0.25, 0.1]) {
        const c = catalogue(K, e);
        for (let t = 0; t < 12; t++) {
          const f = obeyLimit(wild(), K);
          for (let i = 1; i < N; i++) expect(Math.abs(f[i] - f[i - 1])).toBeLessThanOrEqual(K / N + 1e-12);
          const entry = lookUp(f, c);
          expect(Math.max(...entry.map(Math.abs))).toBeLessThanOrEqual(Math.ceil(1 / e));
          f.forEach((v, i) => expect(Math.abs(v - entryAt(entry, c, GRID[i]))).toBeLessThanOrEqual(e + 1e-9));
        }
      }
  });
  it('counts the catalogue', () => {
    // Heights −1, 0, 1 and one step: 3 + 2 + 2.
    expect(10 ** catalogue(1, 1).tens).toBeCloseTo(7, 8);
  });
});
