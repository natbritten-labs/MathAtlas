import { describe, expect, it, vi } from 'vitest';
import { formatAbelian, reduce, type Word } from '@/lib/poincare/groups';
import {
  drawnFraming,
  isSlope,
  KNOTS,
  knotPoints,
  linkingNumber,
  surgeryHomology,
  surgeryName,
  surgeryOrder,
  surgeryPresentation,
  tubeCurve,
  tubePoint,
  type Point3,
} from '@/lib/poincare/surgery';

vi.setConfig({ testTimeout: 30_000 });

const RIGHT = KNOTS['trefoil-right'];
const LEFT = KNOTS['trefoil-left'];
const SLOPES: [number, number][] = [];
for (let p = -12; p <= 12; p++) for (let q = 0; q <= 5; q++) if (isSlope(p, q)) SLOPES.push([p, q]);

describe('peripheral curves of the knot groups', () => {
  it('the trefoil meridian and longitude, derived from ⟨x, y | x² = y³⟩', () => {
    expect(RIGHT.meridian).toEqual([1, -2]); // μ = x y⁻¹
    // λ = x² μ⁻⁶ = x² (y x⁻¹)⁶
    expect(RIGHT.longitude).toEqual(reduce([1, 1, ...Array<number[]>(6).fill([2, -1]).flat()]));
    expect(LEFT.meridian).toEqual([2, -1]);
  });
  it('μ abelianises to a generator and λ to zero', () => {
    for (const k of Object.values(KNOTS)) {
      const g = k.presentation.generators.length;
      // Map x ↦ s, y ↦ r (or x ↦ 1 for the unknot) and add up.
      const weight = k.torus ? [k.torus[1], k.torus[0]] : [1];
      const ab = (w: Word) => w.reduce((t, x) => t + Math.sign(x) * weight[Math.abs(x) - 1], 0);
      expect(Math.abs(ab(k.meridian))).toBe(1);
      expect(ab(k.longitude)).toBe(0);
      for (const r of k.presentation.relators) expect(ab(r)).toBe(0);
      expect(g).toBe(k.torus ? 2 : 1);
    }
  });
});

describe('the drawn knots', () => {
  it('the right-handed trefoil’s torus push-off links it +6 times, the left-handed one −6, the cinquefoil +10', () => {
    for (const k of [RIGHT, LEFT, KNOTS.cinquefoil]) {
      const K = knotPoints(k, 500);
      const push: Point3[] = K.map((_, i) => tubePoint(k, (i % 500) / 500, 0, 0.12));
      expect(linkingNumber(K, push)).toBeCloseTo(drawnFraming(k), 6);
    }
    expect(drawnFraming(RIGHT)).toBe(6);
    expect(drawnFraming(LEFT)).toBe(-6);
    expect(drawnFraming(KNOTS.cinquefoil)).toBe(10);
  });
  it('the curve a μ + b λ on the tube links the knot a times', () => {
    for (const k of Object.values(KNOTS)) {
      const K = knotPoints(k, 400);
      for (const [a, b] of [[1, 0], [0, 1], [3, 2], [-1, 1], [5, 1]]) {
        expect(linkingNumber(K, tubeCurve(k, a, b, 0.15, 900))).toBeCloseTo(a, 5);
      }
    }
    expect(tubeCurve(RIGHT, 0, 0, 0.2)).toEqual([]);
  });
  it('linking numbers of the Hopf link and of separated circles', () => {
    const circle = (c: Point3, axis: 'z' | 'y', n = 200): Point3[] =>
      Array.from({ length: n }, (_, i) => {
        const t = (2 * Math.PI * i) / n;
        return axis === 'z' ? [c[0] + Math.cos(t), c[1] + Math.sin(t), c[2]] : [c[0] + Math.cos(t), c[1], c[2] + Math.sin(t)];
      });
    expect(Math.abs(linkingNumber(circle([0, 0, 0], 'z'), circle([1, 0, 0], 'y')))).toBeCloseTo(1, 8);
    expect(linkingNumber(circle([0, 0, 0], 'z'), circle([5, 0, 0], 'y'))).toBeCloseTo(0, 8);
    expect(linkingNumber([], circle([0, 0, 0], 'z'))).toBe(0);
  });
  it('the knot tubes of radius 0.22 do not run into themselves', () => {
    for (const k of Object.values(KNOTS)) {
      const K = knotPoints(k, 600).slice(0, -1);
      const n = K.length;
      let min = Infinity;
      for (let i = 0; i < n; i++)
        for (let j = i + 40; j < n - 40 + i && j < n; j++) min = Math.min(min, Math.hypot(K[i][0] - K[j][0], K[i][1] - K[j][1], K[i][2] - K[j][2]));
      expect(min).toBeGreaterThan(2 * 0.22);
    }
  });
});

describe('Dehn surgery', () => {
  it('H₁ of p/q surgery is ℤ/|p| on every knot, and 0-surgery gives ℤ', () => {
    for (const k of Object.values(KNOTS))
      for (const [p, q] of SLOPES) {
        const h = formatAbelian(surgeryHomology(k, p, q)!);
        expect(h).toBe(p === 0 ? 'ℤ' : Math.abs(p) === 1 ? '0' : `ℤ/${Math.abs(p)}`);
      }
  });
  it('p/q surgery on the unknot has π₁ of order |p| and is L(p, q)', () => {
    for (const [p, q] of SLOPES) {
      if (p === 0) continue;
      expect(surgeryOrder(KNOTS.unknot, p, q)).toBe(Math.abs(p));
    }
    expect(surgeryName(KNOTS.unknot, 5, 2, 5)).toBe('the lens space L(5, 2)');
    expect(surgeryName(KNOTS.unknot, 0, 1, null)).toBe('S² × S¹');
    expect(surgeryName(KNOTS.unknot, 1, 3, 1)).toBe('S³');
  });
  it('+1 surgery on the right-handed trefoil has π₁ of order 120; −1 surgery gives up (infinite)', () => {
    // The Poincaré homology sphere is +1 surgery on the right-handed trefoil (equivalently −1 on the
    // left-handed one); −1 on the right-handed trefoil is the Brieskorn sphere Σ(2, 3, 7), whose π₁ is infinite.
    expect(surgeryOrder(RIGHT, 1, 1)).toBe(120);
    expect(surgeryOrder(RIGHT, -1, 1, 20_000)).toBeNull();
    expect(surgeryOrder(LEFT, -1, 1)).toBe(120);
    expect(surgeryOrder(LEFT, 1, 1, 20_000)).toBeNull();
    expect(surgeryName(RIGHT, 1, 1, 120)).toBe('the Poincaré homology sphere');
    expect(surgeryName(RIGHT, -1, 1, null)).toBe('the Brieskorn homology sphere Σ(2, 3, 7)');
  });
  it('rs ± 1 surgery on a positive torus knot is a lens space (cyclic π₁, Moser 1971)', () => {
    expect(surgeryOrder(RIGHT, 5, 1)).toBe(5);
    expect(surgeryOrder(RIGHT, 7, 1)).toBe(7);
    expect(surgeryOrder(KNOTS.cinquefoil, 9, 1)).toBe(9);
    expect(surgeryOrder(KNOTS.cinquefoil, 11, 1)).toBe(11);
    expect(surgeryOrder(LEFT, -5, 1)).toBe(5);
    expect(surgeryName(RIGHT, 5, 1, 5)).toBe('a lens space with π₁ = ℤ/5');
  });
  it('finds the orders of the spherical surgeries on the trefoil', () => {
    // p/q surgery on the right-handed trefoil is Seifert fibred over a sphere with cone points of orders
    // 2, 3 and |p − 6q|; it is spherical when |p − 6q| ≤ 5, and π₁ is then a binary dihedral, tetrahedral,
    // octahedral or icosahedral group (|p − 6q| = 2, 3, 4, 5), possibly extended by a cyclic group.
    expect(surgeryOrder(RIGHT, 4, 1)).toBe(12); // binary dihedral of order 12
    expect(surgeryOrder(RIGHT, 3, 1)).toBe(24); // binary tetrahedral
    expect(surgeryOrder(RIGHT, 2, 1)).toBe(48); // binary octahedral
    expect(surgeryOrder(RIGHT, 11, 1)).toBe(1320); // binary icosahedral × ℤ/11
    expect(surgeryOrder(RIGHT, 9, 1)).toBe(72); // binary tetrahedral × ℤ/3
  });
  it('coset enumeration finds every finite group in the demo’s range and gives up exactly on the infinite ones', () => {
    // p/q surgery on a torus knot T(r, s) with fibre slope f = ±rs is Seifert fibred over S² with cone points
    // of orders r, s and k = |p − f q| (k = 1: a lens space; k = 0: reducible). Its π₁ is finite exactly when
    // 1/r + 1/s + 1/k > 1. The demo uses |p| ≤ 12, 0 ≤ q ≤ 6 and the cap 60 000.
    for (const k of Object.values(KNOTS))
      for (let p = -12; p <= 12; p++)
        for (let q = 0; q <= 6; q++) {
          if (!isSlope(p, q) || p === 0) continue;
          if (!k.torus || q === 0) {
            expect(surgeryOrder(k, p, q, 60_000)).toBe(Math.abs(p));
            continue;
          }
          const [r, s] = k.torus;
          const cone = Math.abs(p - drawnFraming(k) * q);
          const finite = cone > 0 && 1 / r + 1 / s + 1 / cone > 1;
          if (finite) {
            const order = surgeryOrder(k, p, q, 60_000);
            expect(order).not.toBeNull();
            expect(order! % Math.abs(p)).toBe(0);
          } else {
            // An infinite group can never close up, so a smaller cap gives the same answer, faster.
            expect(surgeryOrder(k, p, q, 5_000)).toBeNull();
          }
        }
  });
  it('rs surgery splits into two lens spaces and its group is infinite', () => {
    expect(surgeryOrder(RIGHT, 6, 1, 20_000)).toBeNull();
    expect(surgeryName(RIGHT, 6, 1, null)).toBe('two lens spaces joined: L(2, 1) # L(3, 2)');
  });
  it('1/0 surgery is S³ again, and invalid slopes return null', () => {
    expect(surgeryOrder(RIGHT, 1, 0)).toBe(1);
    expect(surgeryName(RIGHT, -1, 0, 1)).toContain('S³');
    expect(surgeryPresentation(RIGHT, 0, 0)).toBeNull();
    expect(surgeryPresentation(RIGHT, 4, 2)).toBeNull();
    expect(surgeryHomology(RIGHT, 2.5, 1)).toBeNull();
    expect(surgeryOrder(RIGHT, 6, 3)).toBeNull();
    expect(surgeryName(RIGHT, 6, 3, null)).toBeNull();
    expect(surgeryOrder(RIGHT, 0, 1)).toBeNull();
    expect(surgeryName(RIGHT, 0, 1, null)).toBe('H₁ = ℤ: not a homology sphere');
  });
});
