import { describe, expect, it, vi } from 'vitest';
import { genusMesh, standardLoopPoints, torusLoopPoints, torusMesh, type Mesh } from '@/lib/hodge/mesh';
import { d0, harmonicBasis, hodgeStars, integrate, loopThroughPoints, seededRandom, wedgeIntegral } from '@/lib/hodge/dec';
import {
  type P2, bilinearFromPeriods, bumpGradient, bumpPotential, constantCurl, distanceToPolygon, harmonicWithPeriods, lineIntegral,
  periodVector, refineBasis, shoelaceArea, source, sumFields, tubeLoopPoints, tubeShiftRange, whirl, windingNumber,
} from '@/lib/hodge/periods';

vi.setConfig({ testTimeout: 30_000 });

const O: P2 = { x: 0, y: 0 };
const regular = (n: number, r: number, c: P2 = O, clockwise = false): P2[] =>
  Array.from({ length: n }, (_, k) => {
    const t = ((clockwise ? -1 : 1) * 2 * Math.PI * k) / n + 0.1;
    return { x: c.x + r * Math.cos(t), y: c.y + r * Math.sin(t) };
  });
/** Eight vertices going twice round the origin, on alternating radii. */
const twice: P2[] = Array.from({ length: 8 }, (_, k) => {
  const t = (k * Math.PI) / 2 + 0.2;
  const r = k < 4 ? 1 : 1.6;
  return { x: r * Math.cos(t), y: r * Math.sin(t) };
});
/** A figure eight: anticlockwise round (−1.5, 0), clockwise round (1.5, 0). */
const eight: P2[] = [
  { x: 0, y: 0 }, { x: -1, y: 1 }, { x: -2.5, y: 0.6 }, { x: -2.5, y: -0.6 }, { x: -1, y: -1 },
  { x: 0, y: 0.02 }, { x: 1, y: 1 }, { x: 2.5, y: 0.6 }, { x: 2.5, y: -0.6 }, { x: 1, y: -1 },
];
const left: P2 = { x: -1.5, y: 0 };
const right: P2 = { x: 1.5, y: 0 };

describe('planar flows', () => {
  it('counts windings from angles: 0, 1, −1 and 2', () => {
    expect(windingNumber(regular(7, 1), O)).toBe(1);
    expect(windingNumber(regular(7, 1, O, true), O)).toBe(-1);
    expect(windingNumber(regular(7, 1, { x: 3, y: 0 }), O)).toBe(0);
    expect(windingNumber(twice, O)).toBe(2);
    const w = [windingNumber(eight, left), windingNumber(eight, right)];
    expect(w).toEqual([1, -1]);
    // On the polygon: undefined.
    expect(windingNumber(regular(4, 1), regular(4, 1)[0])).toBeNull();
  });

  it('integrates a whirl of strength k round a loop to k times its winding number, self-crossing loops included', () => {
    const r = seededRandom(3);
    for (const k of [1, -2.5, 0.37]) {
      const f = whirl(left, k);
      for (const poly of [regular(7, 1, left), regular(6, 2.2, left, true), regular(8, 0.5, { x: 1, y: 1 }), twice.map((p) => ({ x: p.x + left.x, y: p.y })), eight]) {
        const w = windingNumber(poly, left)!;
        expect(Math.abs(lineIntegral(f, poly)! - k * w)).toBeLessThan(1e-6);
      }
      // A random wobbly heptagon round the puncture.
      const wobbly = regular(7, 1, left).map((p) => ({ x: p.x + 0.3 * (r() - 0.5), y: p.y + 0.3 * (r() - 0.5) }));
      expect(Math.abs(lineIntegral(f, wobbly)! - k)).toBeLessThan(1e-6);
    }
  });

  it('stays accurate when a side passes close to the puncture', () => {
    const f = whirl(O, 1);
    const near: P2[] = [{ x: -2, y: -0.03 }, { x: 2, y: -0.03 }, { x: 0, y: 2 }];
    expect(Math.abs(lineIntegral(f, near)! - 1)).toBeLessThan(1e-6);
    const nearOutside: P2[] = [{ x: -2, y: 0.03 }, { x: 2, y: 0.03 }, { x: 0, y: 2 }];
    expect(Math.abs(lineIntegral(f, nearOutside)!)).toBeLessThan(1e-6);
  });

  it('adds whirls round two punctures, ignores a gradient and a source', () => {
    const k1 = 1.3;
    const k2 = -0.6;
    const flows = sumFields([whirl(left, k1), whirl(right, k2)]);
    const mixed = sumFields([whirl(left, k1), source(right, 2), bumpGradient({ x: 0, y: 1 }, 3, 0.8)]);
    for (const poly of [regular(8, 3), regular(7, 1, left), regular(7, 1, right, true), eight, regular(6, 0.5, { x: 0, y: 2 })]) {
      const w1 = windingNumber(poly, left)!;
      const w2 = windingNumber(poly, right)!;
      expect(Math.abs(lineIntegral(flows, poly)! - (k1 * w1 + k2 * w2))).toBeLessThan(1e-6);
      expect(Math.abs(lineIntegral(mixed, poly)! - k1 * w1)).toBeLessThan(1e-6);
    }
  });

  it('integrates a constant swirl to the swirl times the signed shoelace area (Green), even for self-crossing loops', () => {
    for (const c of [1, -0.4, 2.2]) {
      const f = constantCurl(c);
      for (const poly of [regular(7, 1.3, { x: 0.5, y: -0.2 }), regular(5, 2, O, true), twice, eight]) {
        expect(Math.abs(lineIntegral(f, poly)! - c * shoelaceArea(poly))).toBeLessThan(1e-9);
      }
    }
    // A unit square has area 1; twice round counts the inner part twice.
    expect(shoelaceArea([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }])).toBeCloseTo(1, 14);
    expect(shoelaceArea(twice)).toBeGreaterThan(Math.PI * 1);
  });

  it('gives 0, not NaN, for a loop shrunk to a point, and measures distances to the loop', () => {
    const dot = Array.from({ length: 7 }, () => ({ x: 0.4, y: 0.2 }));
    expect(lineIntegral(whirl(O, 1), dot)).toBe(0);
    expect(lineIntegral(constantCurl(1), dot)).toBe(0);
    expect(windingNumber(dot, O)).toBe(0);
    expect(shoelaceArea(dot)).toBe(0);
    expect(lineIntegral(whirl(O, 1), [])).toBe(0);
    expect(windingNumber([], O)).toBe(0);
    expect(distanceToPolygon(dot, O)).toBeCloseTo(Math.hypot(0.4, 0.2), 14);
    expect(distanceToPolygon([{ x: -1, y: 1 }, { x: 1, y: 1 }], O)).toBeCloseTo(1, 14);
    expect(distanceToPolygon([], O)).toBe(Infinity);
    // The singular point itself returns a zero vector rather than NaN.
    expect(whirl(O, 1)(0, 0)).toEqual([0, 0]);
    expect(source(O, 1)(0, 0)).toEqual([0, 0]);
  });
});

describe('periods on a mesh', () => {
  const torus = torusMesh(32, 16);
  const g2 = genusMesh(2, 14);
  const setup = (m: Mesh, points: [number, number, number][][]) => {
    const stars = hodgeStars(m);
    const basis = refineBasis(m, stars, harmonicBasis(m, stars));
    const loops = points.map((p) => loopThroughPoints(m, p));
    return { stars, basis, loops };
  };
  const T = setup(torus, torusLoopPoints());
  const G = setup(g2, standardLoopPoints(2));

  it('builds a smooth potential whose gradient integrates to 0 round every standard loop', () => {
    const r = seededRandom(4);
    for (const [m, S] of [[torus, T], [g2, G]] as const) {
      const bumps = Array.from({ length: 6 }, () => ({ vertex: Math.floor(r() * m.vertexCount), height: 20 * (r() - 0.5), width: 0.3 + r() }));
      const alpha = bumpPotential(m, bumps);
      expect(alpha.every(Number.isFinite)).toBe(true);
      expect(Math.max(...alpha.map(Math.abs))).toBeGreaterThan(0.5);
      for (const p of periodVector(d0(m, alpha), S.loops)) expect(Math.abs(p)).toBeLessThan(1e-9);
    }
    // A bump is largest at its own vertex; bad bumps are ignored.
    const one = bumpPotential(torus, [{ vertex: 5, height: 2, width: 0.5 }, { vertex: -1, height: 9, width: 1 }, { vertex: 3, height: 9, width: 0 }]);
    expect(one[5]).toBeCloseTo(2, 12);
    expect(Math.max(...one)).toBeCloseTo(2, 12);
  });

  it('finds the harmonic form with prescribed periods, and a gradient leaves them unchanged', () => {
    const r = seededRandom(8);
    for (const [m, S] of [[torus, T], [g2, G]] as const) {
      for (let trial = 0; trial < 4; trial++) {
        const targets = S.loops.map(() => 4 * r() - 2);
        const found = harmonicWithPeriods(S.basis, S.loops, targets, m.edgeCount)!;
        const measured = periodVector(found.form, S.loops);
        measured.forEach((p, i) => expect(Math.abs(p - targets[i])).toBeLessThan(1e-8));
        const alpha = bumpPotential(m, [{ vertex: Math.floor(r() * m.vertexCount), height: 30, width: 0.6 }]);
        const grad = d0(m, alpha);
        const moved = found.form.map((x, e) => x + grad[e]);
        periodVector(moved, S.loops).forEach((p, i) => expect(Math.abs(p - targets[i])).toBeLessThan(1e-8));
      }
    }
    // Wrong sizes give null; no holes give the zero form.
    expect(harmonicWithPeriods(T.basis, T.loops, [1], torus.edgeCount)).toBeNull();
    expect(harmonicWithPeriods([], [], [], 5)!.form).toEqual(new Float64Array(5));
    // Two copies of the same loop do not span the holes: singular.
    expect(harmonicWithPeriods(T.basis, [T.loops[0], T.loops[0]], [1, 1], torus.edgeCount)).toBeNull();
  });

  it('satisfies Riemann’s bilinear relation for random pairs, gradients added or not', () => {
    const r = seededRandom(12);
    for (const [m, S] of [[torus, T], [g2, G]] as const) {
      for (let trial = 0; trial < 3; trial++) {
        const h = harmonicWithPeriods(S.basis, S.loops, S.loops.map(() => 4 * r() - 2), m.edgeCount)!.form;
        const k = harmonicWithPeriods(S.basis, S.loops, S.loops.map(() => 4 * r() - 2), m.edgeCount)!.form;
        const grad = d0(m, bumpPotential(m, [{ vertex: Math.floor(r() * m.vertexCount), height: 5, width: 0.5 }]));
        const hg = h.map((x, e) => x + grad[e]);
        const rhs = bilinearFromPeriods(periodVector(hg, S.loops), periodVector(k, S.loops))!;
        expect(Math.abs(wedgeIntegral(m, h, k) - rhs)).toBeLessThan(1e-5);
        expect(Math.abs(wedgeIntegral(m, hg, k) - rhs)).toBeLessThan(1e-5);
      }
    }
    expect(bilinearFromPeriods([1, 2], [3])).toBeNull();
    expect(bilinearFromPeriods([1, 0], [0, 1])).toBe(1);
    expect(bilinearFromPeriods([], [])).toBe(0);
  });

  it('slides a copy of a₁ round its ring without changing any harmonic period', () => {
    for (const [m, S, g] of [[torus, T, 'torus'], [g2, G, 2]] as const) {
      const [lo, hi] = tubeShiftRange(g);
      expect(hi).toBeGreaterThan(lo);
      const start = loopThroughPoints(m, tubeLoopPoints(g, 0, 32));
      // Shift 0 is the standard a₁.
      for (const h of S.basis) expect(Math.abs(integrate(h, start) - integrate(h, S.loops[0]))).toBeLessThan(1e-10);
      for (let i = 0; i <= 6; i++) {
        const loop = loopThroughPoints(m, tubeLoopPoints(g, lo + ((hi - lo) * i) / 6, 32));
        expect(loop.edges.length).toBeGreaterThan(6);
        for (const h of S.basis) expect(Math.abs(integrate(h, loop) - integrate(h, S.loops[0]))).toBeLessThan(1e-10);
      }
    }
    // The torus copy at shift 0 matches the standard tube loop's points.
    const a = torusLoopPoints(1.6, 0.6, 12)[0];
    tubeLoopPoints('torus', 0, 12).forEach((p, i) => p.forEach((x, c) => expect(x).toBeCloseTo(a[i][c], 12)));
    const a1 = standardLoopPoints(2, 12)[0];
    tubeLoopPoints(2, 0, 12).forEach((p, i) => p.forEach((x, c) => expect(x).toBeCloseTo(a1[i][c], 12)));
  });
});
