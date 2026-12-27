import { describe, expect, it } from 'vitest';
import { allRoots, driven, laplaceOf, residues, tapped, transfer, type Machine } from '@/lib/diff-equations/kicks';
import { AI0, AI1, airy, bessel0, BESSEL_ZEROS, chainFrequency, chainShape, coefficients, evaluate, moveChain, newChain, reach, truth, type Second } from '@/lib/diff-equations/series';
import { aims, crossings, elliptic, flight, leanFor, loadFor, notes, pluck, span, strip } from '@/lib/diff-equations/target';
import { adaptive } from '@/lib/diff-equations/solve';

const spring: Machine = { poles: [[-0.5, 3]], zeros: [] };
describe('kicks', () => {
  it('a spring answers a tap with its own decaying wave', () => {
    const r = residues(spring);
    for (const t of [0, 0.4, 2]) expect(tapped(r, t)).toBeCloseTo((Math.exp(-0.5 * t) * Math.sin(3 * t)) / 3, 10);
    expect(tapped(r, -1)).toBe(0);
  });
  it('a drawn push gives what the solver gives, and what the sum of echoes gives', () => {
    const m: Machine = { poles: [[-0.5, 3], [-1, 0]], zeros: [[-2, 0]], gain: 4 };
    const dt = 0.01;
    const push = Float64Array.from({ length: 601 }, (_, i) => Math.sin(i * dt * 2) * (i < 300 ? 1 : 0.2));
    const out = driven(residues(m), push, dt);
    const r = residues(m);
    for (const n of [100, 350, 600]) {
      let s = 0;
      for (let k = 0; k <= n; k++) s += (k === 0 || k === n ? 0.5 : 1) * push[k] * tapped(r, (n - k) * dt) * dt;
      expect(out[n]).toBeCloseTo(s, 3);
    }
    const one = driven(residues(spring), Float64Array.from({ length: 601 }, (_, i) => Math.cos(i * dt)), dt);
    const s = adaptive((t, y, o) => { o[0] = y[1]; o[1] = Math.cos(t) - y[1] - 9.25 * y[0]; }, 0, [0, 0], 6, { tol: 1e-10 });
    expect(one[600]).toBeCloseTo(s.y.at(-1)![0], 4);
  });
  it('double poles do not break it', () => {
    const r = residues({ poles: [[-1, 0], [-1, 0]], zeros: [] });
    expect(tapped(r, 2)).toBeCloseTo(2 * Math.exp(-2), 3);
    expect(allRoots([[1, 2], [3, 0]])).toEqual([[1, 2], [1, -2], [3, 0]]);
  });
  it('the transform of the tap answer is the transfer function', () => {
    const r = residues(spring);
    const f = Float64Array.from({ length: 6001 }, (_, i) => tapped(r, i * 0.005));
    for (const s of [[0.5, 0], [0.1, 3], [1, -2]] as const) {
      const [a, b] = [laplaceOf(f, 0.005, s), transfer(spring, s)];
      expect(a[0]).toBeCloseTo(b[0], 5);
      expect(a[1]).toBeCloseTo(b[1], 5);
    }
  });
});
describe('series', () => {
  const round: Second = { A: [1, 0, 1], B: [0], C: [1], bad: [[0, 1], [0, -1]] };
  it('finds the coefficients of the cosine', () => {
    const c = coefficients({ A: [1], B: [0], C: [1], bad: [] }, 0.7, Math.cos(0.7), -Math.sin(0.7), 30);
    expect(evaluate(c, 1.3)).toBeCloseTo(Math.cos(2), 12);
  });
  it('works inside the circle and fails outside it', () => {
    expect(reach(round, 0)).toBe(1);
    expect(reach(round, 1)).toBeCloseTo(Math.SQRT2);
    const y = (x: number) => truth(round, 0, 1, 0, x).at(-1)![1];
    const c = coefficients(round, 0, 1, 0, 200);
    expect(evaluate(c, 0.8)).toBeCloseTo(y(0.8), 7);
    expect(Math.abs(evaluate(c, 1.2) - y(1.2))).toBeGreaterThan(100);
    const d = coefficients(round, 1, y(1), (y(1.0001) - y(0.9999)) / 0.0002, 160);
    expect(evaluate(d, 0.35)).toBeCloseTo(y(1.35), 4);
  });
  it('Airy’s function joins up across its three recipes', () => {
    expect(airy(0)).toBeCloseTo(AI0, 14);
    expect(airy(1)).toBeCloseTo(0.1352924163, 9);
    expect(airy(-2)).toBeCloseTo(0.2274074282, 9);
    expect(airy(6)).toBeCloseTo(9.9476944e-6, 9);
    expect(airy(-10)).toBeCloseTo(0.0402412385, 7);
    expect(airy(-2.33810741)).toBeCloseTo(0, 7);
    expect(AI1).toBeLessThan(0);
  });
  it('Bessel’s function and the chain', () => {
    expect(bessel0(1)).toBeCloseTo(0.7651976866, 9);
    expect(bessel0(20)).toBeCloseTo(0.1670246643, 9);
    for (const z of BESSEL_ZEROS) expect(bessel0(z)).toBeCloseTo(0, 12);
    // Let go in its second shape, the simulated chain comes back after one period.
    const c = newChain(120, 2);
    c.y.forEach((_, i) => (c.y[i] = chainShape(1, ((i + 0.5) / 120) * 2, 2)));
    const T = (2 * Math.PI) / chainFrequency(1, 2);
    for (let i = 0; i < 200; i++) moveChain(c, () => 0, (i * T) / 200, T / 200, 0);
    c.y.forEach((v, i) => expect(Math.abs(v - chainShape(1, ((i + 0.5) / 120) * 2, 2))).toBeLessThan(0.03));
  });
});
describe('targets', () => {
  it('throws without air as Galileo said', () => {
    const f = flight(20, 0.6, { drag: 0, wind: 0 });
    expect(f.land).toBeCloseTo((400 * Math.sin(1.2)) / 9.81, 5);
    const a = aims(20, { drag: 0, wind: 0 }, 30);
    expect(a.length).toBe(2);
    expect(a[0] + a[1]).toBeCloseTo(Math.PI / 2, 5);
    expect(aims(20, { drag: 0, wind: 0 }, 50)).toEqual([]);
    for (const q of aims(30, { drag: 0.01, wind: -8 }, 25)) expect(flight(30, q, { drag: 0.01, wind: -8 }).land).toBeCloseTo(25, 4);
  });
  it('elliptic integrals and the pressed ruler', () => {
    expect(elliptic(0).K).toBeCloseTo(Math.PI / 2, 14);
    expect(elliptic(Math.SQRT1_2).K).toBeCloseTo(1.8540746773, 9);
    expect(elliptic(Math.SQRT1_2).E).toBeCloseTo(1.3506438810, 9);
    expect(loadFor(1e-6, 1)).toBeCloseTo(Math.PI ** 2, 6);
    for (const n of [1, 2, 3]) {
      const end = strip(1.2, n).at(-1)!;
      expect(end[1]).toBeCloseTo(0, 5);
      expect(end[0]).toBeCloseTo(span(1.2), 5);
    }
    expect(span(leanFor(0.6))).toBeCloseTo(0.6, 9);
  });
  it('finds the notes of an even string, and Sturm’s zeros', () => {
    const even = new Float64Array(20).fill(1);
    notes(even, 4).forEach((l, k) => expect(l / ((k + 1) * Math.PI) ** 2).toBeCloseTo(1, 5));
    const rough = Float64Array.from({ length: 40 }, (_, i) => (i > 25 ? 6 : 0.7));
    notes(rough, 4).forEach((l, k) => {
      expect(crossings(pluck(rough, l))).toBe(k);
      const y = pluck(rough, l);
      expect(Math.abs(y[y.length - 1]) / Math.max(...y.map(Math.abs))).toBeLessThan(1e-6);
    });
  });
});
