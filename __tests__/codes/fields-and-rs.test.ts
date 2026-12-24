import { describe, expect, it } from 'vitest';
import { GF16, GF256, carrylessMultiply, makeField, multiplyMod, polyText, powersOfX, smallestFactor } from '@/lib/codes/gf';
import { judge, rsDecode, rsEncode, syndromes } from '@/lib/codes/reed-solomon';
import { makeRng, sample } from '@/lib/codes/random';

describe('GF(2^m)', () => {
  it('obeys every field law in the sixteen-element field, exhaustively', () => {
    const { mul, inv } = GF16;
    for (let a = 0; a < 16; a++) {
      if (a) expect(mul(a, inv(a))).toBe(1);
      for (let b = 0; b < 16; b++) {
        expect(mul(a, b)).toBe(mul(b, a));
        for (let c = 0; c < 16; c++) {
          expect(mul(a, mul(b, c))).toBe(mul(mul(a, b), c));
          expect(mul(a, b ^ c)).toBe(mul(a, b) ^ mul(a, c));
        }
      }
    }
  });

  it('agrees with long multiplication for all pairs of bytes', () => {
    let wrong = 0;
    for (let a = 0; a < 256; a++) for (let b = 0; b < 256; b++) if (GF256.mul(a, b) !== multiplyMod(a, b, 0x11d)) wrong++;
    expect(wrong).toBe(0);
    for (let a = 1; a < 256; a++) expect(GF256.mul(a, GF256.inv(a))).toBe(1);
  });

  it('knows AES’s published product 57 · 83 = C1', () => {
    expect(multiplyMod(0x57, 0x83, 0x11b)).toBe(0xc1);
    // x does not generate that field, so the log-table constructor refuses it.
    expect(powersOfX(0x11b)).toHaveLength(51);
    expect(() => makeField(8, 0x11b)).toThrow();
  });

  it('finds the right number of irreducible polynomials of each degree', () => {
    for (const [m, count] of [[2, 1], [3, 2], [4, 3], [5, 6], [6, 9], [7, 18], [8, 30]])
      expect(Array.from({ length: 1 << m }, (_, i) => (1 << m) | i).filter((p) => smallestFactor(p) === null)).toHaveLength(count);
  });

  it('multiplies without carries and prints polynomials', () => {
    expect(carrylessMultiply(0b11, 0b11)).toBe(0b101);
    expect(polyText(0x11d)).toBe('x⁸ + x⁴ + x³ + x² + 1');
    expect(() => GF256.inv(0)).toThrow();
  });
});

describe('Reed–Solomon', () => {
  it('corrects every pattern of up to 2 errors in a small code, exhaustively', () => {
    const sent = rsEncode(GF16, [3, 9, 14], 4);
    let tried = 0;
    for (let i = 0; i < 7; i++) for (let j = i; j < 7; j++) for (let a = 1; a < 16; a++) for (let b = 1; b < 16; b++) {
      const w = [...sent];
      w[i] ^= a;
      if (j !== i) w[j] ^= b;
      const r = rsDecode(GF16, w, 4);
      tried++;
      if (!r.ok || r.word.some((v, k) => v !== sent[k])) throw new Error(`failed at ${i},${j},${a},${b}`);
    }
    expect(tried).toBe(28 * 225);
  });

  it('corrects e errors and s erasures exactly when 2e + s ≤ n − k', () => {
    const rng = makeRng(11);
    for (const b of [0, 1]) for (const checks of [2, 5, 8, 16]) for (let s = 0; s <= checks; s++) for (let e = 0; 2 * e + s <= checks; e++) for (let t = 0; t < 4; t++) {
      const message = Array.from({ length: 20 }, () => Math.floor(rng() * 256));
      const sent = rsEncode(GF256, message, checks, b);
      expect(syndromes(GF256, sent, checks, b).every((v) => v === 0)).toBe(true);
      const places = sample(sent.length, e + s, rng);
      const got = [...sent];
      places.forEach((p, i) => (got[p] ^= i < e ? 1 + Math.floor(rng() * 255) : Math.floor(rng() * 256)));
      const r = rsDecode(GF256, got, checks, places.slice(e), b);
      expect(r.ok, `${b} ${checks} e=${e} s=${s}`).toBe(true);
      expect(r.word).toEqual(sent);
    }
  });

  it('beyond the limit always gives up or lands on another codeword, and never claims the original', () => {
    const rng = makeRng(12);
    const verdicts: Record<string, number> = {};
    for (let t = 0; t < 4000; t++) {
      const sent = rsEncode(GF16, sample(16, 11, rng), 4);
      const got = [...sent];
      for (const p of sample(15, 3, rng)) got[p] ^= 1 + Math.floor(rng() * 15);
      const r = rsDecode(GF16, got, 4);
      if (r.ok) expect(syndromes(GF16, r.word, 4).every((v) => v === 0)).toBe(true);
      const v = judge(r, sent);
      verdicts[v] = (verdicts[v] ?? 0) + 1;
    }
    expect(verdicts.repaired ?? 0).toBe(0);
    expect(verdicts.fooled).toBeGreaterThan(500);
    expect(verdicts['gave up']).toBeGreaterThan(500);
    // About a 1/t! share of random words lies within reach of some codeword.
    expect(verdicts.fooled / 4000).toBeLessThan(0.6);
  });

  it('calls a filled gap a repair, even when the byte that was there was right', () => {
    const sent = rsEncode(GF256, [77, 101, 101, 116], 4);
    expect(judge(rsDecode(GF256, sent, 4), sent)).toBe('clean');
    expect(judge(rsDecode(GF256, sent, 4, [0, 2]), sent)).toBe('repaired');
    // The same when the missing bytes are zeros, so that every test passes at once.
    const zeros = rsEncode(GF256, [0, 0, 0], 4);
    expect(judge(rsDecode(GF256, zeros, 4, [1]), zeros)).toBe('repaired');
  });

  it('refuses more erasures than checks, and ignores nonsense positions', () => {
    const sent = rsEncode(GF16, [1, 2, 3], 4);
    expect(rsDecode(GF16, sent, 4, [0, 1, 2, 3, 4]).reason).toBe('too many erasures');
    expect(rsDecode(GF16, sent, 4, [-1, 99]).reason).toBe('clean');
    expect(() => rsEncode(GF16, new Array(14).fill(0), 4)).toThrow();
  });
});
