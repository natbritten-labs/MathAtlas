import { describe, expect, it } from 'vitest';
import { makeRecurrence, terms, zerosOf } from '@/lib/skolem/recurrence';
import { skolemCertificate } from '@/lib/skolem/padic';
import { F, Fn, WallScan, analyseWall, gap, log10Band, zeroCurve } from '@/lib/skolem/torus';
import { exampleById } from '@/lib/skolem/data';

const preset = () => {
  const e = exampleById('order-five-wall');
  return makeRecurrence(e.coeffs, e.init);
};
const eight = () => makeRecurrence([0, -2, -1, -2, -4], [0, 0, 0, 0, 1]);

describe('the wall shape', () => {
  it('reads off the two pairs and the small root', () => {
    const w = analyseWall(preset())!;
    expect(w.modulus).toBeCloseTo(Math.sqrt(5), 12);
    // arg((3 + √11 i)/2) and arg(1 + 2i).
    expect(w.theta1).toBeCloseTo(Math.atan2(Math.sqrt(11), 3), 10);
    expect(w.theta2).toBeCloseTo(Math.atan2(2, 1), 10);
    expect(w.r).toBe(1);
    expect(w.c3).toBeCloseTo(17 / 6, 10);
    expect(w.rho).toBeCloseTo(1 / Math.sqrt(5), 12);
    expect(analyseWall(makeRecurrence([2, -4, 4], [0, 0, 1]))).toBeNull();
  });

  it('Mⁿ·F(nθ₁, nθ₂) + c₃rⁿ reproduces the exact terms', () => {
    for (const r of [preset(), eight()]) {
      const w = analyseWall(r)!;
      const vals = terms(r, 40).values;
      for (let n = 0; n < 40; n++) {
        const approx = w.modulus ** n * Fn(w, n) + w.c3 * w.r ** n;
        expect(Math.abs(approx - Number(vals[n]))).toBeLessThan(1e-6 * Math.max(1, Math.abs(Number(vals[n]))));
      }
    }
  });

  it('the eight-zero example: zeros where the gap closes, and a certificate that there are no more', () => {
    const r = eight();
    const w = analyseWall(r)!;
    expect(w.r).toBe(-1);
    const z = zerosOf(terms(r, 2000, 20000).values);
    expect(z).toEqual([0, 1, 2, 3, 5, 9, 17, 21]);
    for (const n of z) expect(Math.abs(gap(w, n))).toBeLessThan(1e-6);
    const moduli = Array.from({ length: 300 }, (_, i) => i + 2);
    const cert = skolemCertificate(r, 3, { maxDepth: 6, maxLeaves: 3000, moduli });
    expect(cert?.certified).toBe(true);
    expect(cert?.zerosFound).toEqual([-3, 0, 1, 2, 3, 5, 9, 17, 21]);
  }, 60_000);

  it('the curve F = 0 and the shrinking band', () => {
    const w = analyseWall(preset())!;
    for (const branch of zeroCurve(w, 200)) for (const { s, t } of branch) if (Number.isFinite(t)) expect(Math.abs(F(w, s, t))).toBeLessThan(1e-9);
    expect(log10Band(w, 100)).toBeCloseTo(Math.log10(17 / 6) + 100 * Math.log10(1 / Math.sqrt(5)), 9);
  });

  it('a long scan stays finite and records ever-closer approaches', () => {
    const s = new WallScan(analyseWall(preset())!);
    s.advance(200_000);
    expect(s.n).toBe(200_000);
    for (let i = 1; i < s.records.length; i++) expect(s.records[i].log10F).toBeLessThan(s.records[i - 1].log10F);
    expect(s.records.every((r) => Number.isFinite(r.gap) && Number.isFinite(r.log10F))).toBe(true);
    // The closest approach to the curve is only polynomially close, while the band is exponentially thin.
    const last = s.records[s.records.length - 1];
    expect(last.log10F).toBeGreaterThan(-12);
    expect(last.gap).toBeGreaterThan(1000);
  });
});

describe('the wall examples', () => {
  it('have the wall shape and exactly the zeros listed, certified p-adically', async () => {
    const { WALL_EXAMPLES } = await import('@/lib/skolem/torus');
    const moduli = Array.from({ length: 300 }, (_, i) => i + 2);
    for (const e of WALL_EXAMPLES) {
      const r = makeRecurrence(e.coeffs, e.init);
      expect(analyseWall(r), e.id).not.toBeNull();
      expect(zerosOf(terms(r, 1500, 20000).values), e.id).toEqual([...e.zeros]);
      const cert = skolemCertificate(r, 3, { maxDepth: 6, maxLeaves: 3000, moduli });
      expect(cert?.certified, e.id).toBe(true);
      expect(cert?.zerosFound.filter((n) => n >= 0)).toEqual([...e.zeros]);
    }
  }, 60_000);
});
