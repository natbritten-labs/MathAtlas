import { describe, expect, it } from 'vitest';
import { Reals } from '@/lib/schanuel/ball';
import { buildSky, polynomials, polyText, rootsOf, starsNear, trim, SIZES } from '@/lib/schanuel/sky';

describe('the algebraic sky', () => {
  it('finds roots that satisfy their polynomials', () => {
    for (const degree of [1, 2, 3, 4, 5, 6]) {
      const s = buildSky(degree, degree < 4 ? 3 : 1);
      expect(s.failed).toBe(0);
      for (let k = 0; k < s.count; k += 7) {
        const c = s.polys.slice(s.of[k] * (degree + 1), (s.of[k] + 1) * (degree + 1));
        let [re, im] = [0, 0];
        const [x, y] = [s.at[2 * k], s.at[2 * k + 1]];
        for (let j = degree; j >= 0; j--) [re, im] = [re * x - im * y + c[j], re * y + im * x];
        expect(Math.hypot(re, im)).toBeLessThan(2e-3 * Math.max(1, Math.hypot(x, y)) ** degree);
      }
    }
  });
  it('lists each polynomial once', () => {
    const all = [...polynomials(2, 2)].map((c) => c.join());
    expect(new Set(all).size).toBe(all.length);
    expect(all).toContain('-2,0,1');
    expect(all).not.toContain('-2,0,2');
    expect([...polynomials(1, 1)].map((c) => c.join()).sort()).toEqual(['-1,1', '0,1', '1,1']);
  });
  it('stays within a size a phone can hold', () => {
    for (const d of [3, 4, 5, 6, 7, 8]) expect(buildSky(d, SIZES[d]).count, String(d)).toBeLessThan(200_000);
  }, 20_000);
  it('knows closed forms', () => {
    const z = rootsOf([-1, 0, 0, 0, 0, 1])!;
    for (let k = 0; k < 5; k++) expect(Math.hypot(z[2 * k], z[2 * k + 1])).toBeCloseTo(1, 12);
  });
  it('writes polynomials', () => {
    expect(polyText([-1, 0, 3, -1])).toBe('−x^3 + 3x^2 − 1');
    expect(trim([BigInt(2), BigInt(0), -BigInt(4), BigInt(0)])).toEqual([-BigInt(1), BigInt(0), BigInt(2)]);
  });
});

describe('deep dives', () => {
  const e = (R: Reals) => R.complex(R.exp(R.int(1)));
  it('finds stars near e at every depth and never lands', () => {
    for (const [degree, depth] of [[2, 3], [3, 12], [4, 40]]) {
      const s = starsNear(e, degree, depth);
      expect(s.length).toBeGreaterThan(5);
      expect(s.some((t) => t.lands)).toBe(false);
      expect(s.some((t) => Math.abs(t.x) > 1e-9)).toBe(true);
    }
  });
  it('lands on √2 + √3, and names its polynomial', () => {
    const s = starsNear((R) => R.complex(R.add(R.sqrt(R.int(2)), R.sqrt(R.int(3)))), 4, 25);
    const hit = s.find((t) => t.lands)!;
    expect(hit.poly).toEqual([BigInt(1), BigInt(0), -BigInt(10), BigInt(0), BigInt(1)]);
    expect(Math.hypot(hit.x, hit.y)).toBeLessThan(1e-6);
  });
  it('works off the real line', () => {
    const s = starsNear((R) => { const [c, i] = R.cosSin(R.int(1)); return { re: c, im: i }; }, 4, 12);
    expect(s.length).toBeGreaterThan(3);
    expect(s.some((t) => t.lands)).toBe(false);
  });
});
