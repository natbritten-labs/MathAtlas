import { describe, expect, it } from 'vitest';
import {
  binaryDigits,
  conjugacyFailures,
  cycleStructure,
  inverseMod2k,
  invertPermutation,
  isPermutation,
  mod2k,
  parityCodeMod,
  parityPermutation,
  rationalMod2k,
  stepMod,
} from '@/lib/collatz/twoadic';
import { shortcutStep } from '@/lib/collatz/core';
import { escapeTime, NEAR_ONE_TWO, realOrbit, renderRows, stepComplex, stepReal } from '@/lib/collatz/fractal';

const B = (n: number) => BigInt(n);

describe('2-adic integers mod 2ᵏ', () => {
  it('reduces negatives and rationals', () => {
    expect(mod2k(B(-1), 8)).toBe(B(255));
    expect(binaryDigits(mod2k(B(-1), 6), 6)).toBe('111111');
    expect(rationalMod2k(B(1), B(3), 8)).toBe(B(171)); // 3 · 171 = 513 ≡ 1 (mod 256)
    expect(binaryDigits(rationalMod2k(B(1), B(3), 8), 8)).toBe('10101011');
    expect((B(5) * inverseMod2k(B(5), 40)) % B(2) ** B(40)).toBe(B(1));
    expect(() => inverseMod2k(B(4), 8)).toThrow();
  });

  it('computes parity vectors from the residue alone (Terras)', () => {
    for (const n of [1, 7, 27, 97, 1000, 123457]) {
      const k = 12;
      let x = B(n);
      let code = 0;
      for (let j = 0; j < k; j++) {
        if (x % B(2) === B(1)) code += 2 ** j;
        x = shortcutStep(x);
      }
      expect(parityCodeMod(n % 2 ** k, k)).toBe(code);
    }
  });

  it('Q mod 2ᵏ is a bijection, and conjugates T to the shift', () => {
    for (const k of [1, 4, 8, 12]) {
      expect(isPermutation(parityPermutation(k))).toBe(true);
      if (k > 1) expect(conjugacyFailures(k)).toBe(0);
    }
  });

  it('its inverse (Bernstein’s Φ) has order 2ᵏ⁻⁴ for k ≥ 6 (Bernstein and Lagarias 1996)', () => {
    for (const k of [6, 8, 10, 12, 14]) {
      expect(cycleStructure(invertPermutation(parityPermutation(k))).order).toBe(B(2) ** B(k - 4));
      expect(cycleStructure(parityPermutation(k)).order).toBe(B(2) ** B(k - 4));
    }
  });

  it('fixes −1 and 1/3 and swaps 1 and −1/3', () => {
    const k = 12;
    const Q = parityPermutation(k);
    const r = (p: number, q: number) => Number(rationalMod2k(B(p), B(q), k));
    expect(Q[r(-1, 1)]).toBe(r(-1, 1));
    expect(Q[r(1, 3)]).toBe(r(1, 3));
    expect(Q[r(1, 1)]).toBe(r(-1, 3));
    expect(Q[r(-1, 3)]).toBe(r(1, 1));
  });

  it('steps a residue and loses one digit of precision', () => {
    expect(stepMod(B(7), 5)).toBe(B(11) % B(16));
    expect(stepMod(B(0), 0)).toBe(B(0));
  });
});

describe('the Collatz map on the reals and the complex plane', () => {
  it('both maps agree with T on the integers', () => {
    for (let n = -6; n <= 30; n++) {
      const T = n % 2 === 0 ? n / 2 : (3 * n + 1) / 2;
      expect(stepReal('chamberland', n)).toBeCloseTo(T, 9);
      expect(stepReal('critical', n)).toBeCloseTo(T, 9);
    }
  });

  it('the second map has a critical point at every integer', () => {
    for (const n of [-3, 0, 1, 2, 5, 8]) {
      const h = 1e-5;
      const d = (stepReal('critical', n + h) - stepReal('critical', n - h)) / (2 * h);
      expect(Math.abs(d)).toBeLessThan(1e-6);
    }
  });

  it('is holomorphic: the complex step matches the real one on the real line', () => {
    const out = [0, 0];
    stepComplex('chamberland', 2.3, 0, out);
    expect(out[0]).toBeCloseTo(2.3 + 0.25 - ((2 * 2.3 + 1) / 4) * Math.cos(Math.PI * 2.3), 12);
    expect(out[1]).toBeCloseTo(0, 12);
  });

  it('classifies points: near 1 and 2 they settle on the cycle; far off the axis they escape', () => {
    expect(escapeTime('critical', 1.01, 0.01, 200)).toBe(NEAR_ONE_TWO);
    expect(escapeTime('chamberland', 0.3, 4, 200)).toBeGreaterThanOrEqual(0);
    expect(escapeTime('chamberland', 0.3, 40, 200)).toBe(0);
  });

  it('renders rows into a buffer without NaN', () => {
    const w = 40;
    const h = 20;
    const out = new Int32Array(w * h).fill(-99);
    renderRows('chamberland', { cx: 0, cy: 0, halfWidth: 5 }, w, h, 60, 0, h, out);
    expect(Array.from(out).every((v) => v >= -2 && v <= 60)).toBe(true);
  });

  it('has the attractors the fractal callout names: Chamberland’s −1 repels, −1.28 and 1.19 ↔ 2.14 attract; f₀ superattracts 0 and −1', () => {
    const d = (map: 'chamberland' | 'critical', x: number) => (stepReal(map, x + 1e-6) - stepReal(map, x - 1e-6)) / 2e-6;
    // −1 is fixed by both maps, but repelling for Chamberland's.
    expect(stepReal('chamberland', -1)).toBeCloseTo(-1, 12);
    expect(Math.abs(d('chamberland', -1))).toBeGreaterThan(1);
    // Real orbits near −1 and near 1.2 settle on Chamberland's other attractors.
    const fixed = realOrbit('chamberland', -1.1, 400).at(-1)!;
    expect(fixed).toBeCloseTo(-1.2777, 3);
    expect(Math.abs(d('chamberland', fixed))).toBeLessThan(1);
    const late = realOrbit('chamberland', 1.2, 400).slice(-2).sort((a, b) => a - b);
    expect(late[0]).toBeCloseTo(1.1925, 3);
    expect(late[1]).toBeCloseTo(2.1386, 3);
    expect(Math.abs(d('chamberland', late[0]) * d('chamberland', late[1]))).toBeLessThan(1);
    // For f₀ both 0 and −1 are fixed with derivative 0.
    for (const x of [0, -1]) {
      expect(stepReal('critical', x)).toBeCloseTo(x, 12);
      expect(Math.abs(d('critical', x))).toBeLessThan(1e-6);
    }
  });

  it('follows real orbits and stops when they run off', () => {
    const o = realOrbit('chamberland', 3, 50);
    expect(o[1]).toBeCloseTo(5, 9);
    expect(realOrbit('chamberland', 2e12, 100)).toEqual([2e12]);
  });
});
