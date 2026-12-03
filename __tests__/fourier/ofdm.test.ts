import { describe, it, expect } from 'vitest';
import { constellation, demap, mapBits, simulateLink, type LinkSettings } from '@/lib/fourier/ofdm';

const base: LinkSettings = {
  modulation: '16qam', subcarriers: 32, prefix: 8, snrDb: Infinity, echoDelay: 0, echoGain: 0.5, equalize: true, symbols: 20, seed: 4,
};

describe('lib/fourier/ofdm', () => {
  it('constellations have unit average energy, Gray labels and invert under demapping', () => {
    for (const mod of ['qpsk', '16qam'] as const) {
      const pts = constellation(mod);
      expect(pts.reduce((s, p) => s + p.point.re ** 2 + p.point.im ** 2, 0) / pts.length).toBeCloseTo(1, 12);
      for (const { point, bits } of pts) {
        const out = new Uint8Array(bits.length);
        demap(point, mod, out, 0);
        expect(Array.from(out)).toEqual(bits);
      }
    }
    // Gray coding: horizontal neighbours in 16-QAM differ in exactly one bit
    const a = mapBits([0, 1, 0, 0], 0, '16qam');
    const b = mapBits([1, 1, 0, 0], 0, '16qam');
    expect(Math.abs(a.re - b.re)).toBeCloseTo(2 / Math.sqrt(10), 12);
  });

  it('a clean channel delivers every bit, and the transmitted signal has unit power', () => {
    const f = simulateLink(base);
    expect(f.bitErrors).toBe(0);
    f.rx.forEach((z, i) => {
      expect(z.re).toBeCloseTo(f.tx[i].re, 10);
      expect(z.im).toBeCloseTo(f.tx[i].im, 10);
    });
    // Parseval: each symbol's samples (prefix aside) carry the same energy as its constellation points
    const { subcarriers: n, prefix } = base;
    let p = 0;
    for (let s = 0; s < base.symbols; s++) {
      for (let i = 0; i < n; i++) p += f.txTime.re[s * (n + prefix) + prefix + i] ** 2 + f.txTime.im[s * (n + prefix) + prefix + i] ** 2;
    }
    const q = f.tx.reduce((sum, z) => sum + z.re ** 2 + z.im ** 2, 0);
    expect(p).toBeCloseTo(q, 9);
  });

  it('a cyclic prefix plus one-tap equalisation undoes an echo exactly', () => {
    const f = simulateLink({ ...base, echoDelay: 5 });
    expect(f.bitErrors).toBe(0);
    f.rx.forEach((z, i) => expect(Math.hypot(z.re - f.tx[i].re, z.im - f.tx[i].im)).toBeLessThan(1e-9));
  });

  it('without the prefix, or without equalising, the echo corrupts symbols', () => {
    expect(simulateLink({ ...base, echoDelay: 5, prefix: 0 }).bitErrors).toBeGreaterThan(0);
    expect(simulateLink({ ...base, echoDelay: 5, equalize: false }).bitErrors).toBeGreaterThan(0);
  });

  it('errors grow as the noise does', () => {
    const errs = [30, 15, 5].map((snrDb) => simulateLink({ ...base, snrDb, symbols: 60 }).bitErrors);
    expect(errs[0]).toBe(0);
    expect(errs[1]).toBeLessThan(errs[2]);
  });
});
