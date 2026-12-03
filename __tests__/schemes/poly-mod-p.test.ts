import { describe, it, expect } from 'vitest';
import {
  divmodP,
  factorP,
  formatPoly,
  gaussCount,
  gcdP,
  isIrreducibleP,
  monicIrreducibles,
  mulP,
  normalizeP,
} from '@/lib/schemes/poly-mod-p';

const PRIMES = [2, 3, 5, 7, 11, 13];

describe('arithmetic in F_p[x]', () => {
  it('divides with remainder', () => {
    const a = normalizeP([1, 2, 3, 4], 5);
    const b = normalizeP([1, 1], 5);
    const { q, r } = divmodP(a, b, 5);
    expect(normalizeP(mulP(q, b, 5).map((c, i) => c + (r[i] ?? 0)), 5)).toEqual(a);
    expect(r.length).toBeLessThan(b.length);
  });

  it('computes monic gcds', () => {
    // (x+1)(x+2) and (x+1)(x+3) over F_7 share x + 1
    const f = mulP([1, 1], [2, 1], 7);
    const g = mulP([1, 1], [3, 1], 7);
    expect(gcdP(f, g, 7)).toEqual([1, 1]);
  });
});

describe('irreducible polynomials', () => {
  it("match Gauss's formula for small p and degree", () => {
    for (const p of PRIMES) {
      for (let d = 1; d <= 4 && p ** d <= 30_000; d++) {
        expect(monicIrreducibles(p, d).length, `p=${p} d=${d}`).toBe(gaussCount(p, d));
      }
    }
  });

  it('gives the well-known counts', () => {
    expect(gaussCount(2, 1)).toBe(2);
    expect(gaussCount(2, 2)).toBe(1); // x² + x + 1
    expect(gaussCount(2, 3)).toBe(2);
    expect(gaussCount(2, 4)).toBe(3);
    expect(gaussCount(3, 2)).toBe(3);
    expect(gaussCount(5, 2)).toBe(10);
    expect(gaussCount(7, 3)).toBe(112);
  });

  it('agrees with a brute-force root and factor check in degrees 2 and 3', () => {
    for (const p of [2, 3, 5, 7]) {
      for (const d of [2, 3]) {
        const irr = new Set(monicIrreducibles(p, d).map((f) => f.join(',')));
        const total = p ** d;
        for (let idx = 0; idx < total; idx++) {
          const f: number[] = [];
          let k = idx;
          for (let i = 0; i < d; i++) {
            f.push(k % p);
            k = Math.floor(k / p);
          }
          f.push(1);
          // degree ≤ 3: irreducible iff no root
          let hasRoot = false;
          for (let a = 0; a < p; a++) {
            let v = 0;
            for (let i = f.length - 1; i >= 0; i--) v = (v * a + f[i]) % p;
            if (v === 0) hasRoot = true;
          }
          expect(irr.has(f.join(',')), `${f} mod ${p}`).toBe(!hasRoot);
        }
      }
    }
  });

  it('knows x⁴ + 1 is reducible mod every prime', () => {
    for (const p of [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31]) {
      expect(isIrreducibleP(normalizeP([1, 0, 0, 0, 1], p), p)).toBe(false);
    }
  });
});

describe('factoring over F_p', () => {
  it('multiplies back to the input', () => {
    for (const p of [2, 3, 5, 7, 11]) {
      for (let trial = 0; trial < 40; trial++) {
        const deg = 1 + (trial % 5);
        const f = normalizeP([...Array.from({ length: deg }, (_, i) => (i * 7 + trial * 3 + 1) % p), 1], p);
        const { unit, factors } = factorP(f, p);
        let prod = [unit];
        for (const { g, multiplicity } of factors) {
          expect(isIrreducibleP(g, p)).toBe(true);
          for (let m = 0; m < multiplicity; m++) prod = mulP(prod, g, p);
        }
        expect(prod).toEqual(f);
      }
    }
  });

  it('sees x² + 1 split, stay inert and ramify', () => {
    expect(factorP([1, 0, 1], 2).factors).toEqual([{ g: [1, 1], multiplicity: 2 }]);
    expect(factorP([1, 0, 1], 3).factors).toEqual([{ g: [1, 0, 1], multiplicity: 1 }]);
    expect(factorP([1, 0, 1], 5).factors.map((x) => x.g)).toEqual([[2, 1], [3, 1]]);
  });

  it('formats polynomials', () => {
    expect(formatPoly([1, 0, 1])).toBe('x² + 1');
    expect(formatPoly([-1, -1, 0, 1])).toBe('x³ − x − 1');
    expect(formatPoly([4, 1], { signed: true, p: 5 })).toBe('x − 1');
  });
});
