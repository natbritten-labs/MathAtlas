import { describe, expect, it } from 'vitest';
import { balance, cook, MASS_NUMBER, MEASURED, STANDARD_NUCLEI, weakRates } from '@/lib/cosmology/nuclei';

const run = cook(STANDARD_NUCLEI);
describe('the first three minutes', () => {
  it('makes what the full codes make', () => {
    // Pitrou et al., arXiv:2011.11320 (PRIMAT): Y_P = 0.2470, D/H = 2.44e-5, 3He/H = 1.04e-5, Li/H = 5.5e-10.

    expect(Math.abs(run.final.helium - 0.247)).toBeLessThan(0.001);
    expect(run.final.deuterium / 2.44e-5).toBeGreaterThan(0.9);
    expect(run.final.deuterium / 2.44e-5).toBeLessThan(1.12);
    expect(run.final.helium3 / 1.04e-5).toBeGreaterThan(0.8);
    expect(run.final.helium3 / 1.04e-5).toBeLessThan(1.2);
    expect(run.final.lithium / 5.5e-10).toBeGreaterThan(0.75);
    expect(run.final.lithium / 5.5e-10).toBeLessThan(1.15);
  });
  it('loses no neutrons or protons, and no abundance is negative', () => {
    for (const s of run.steps) {
      expect(s.y.reduce((q, v, i) => q + v * MASS_NUMBER[i], 0)).toBeCloseTo(1, 6);
      expect(Math.min(...s.y)).toBeGreaterThan(-1e-12);
    }
  });
  it('keeps time: about 1 second at 10 billion degrees, 100 times that at a tenth', () => {
    const at = (T: number) => run.steps.find((s) => s.T9 <= T)!.t;
    expect(at(10)).toBeGreaterThan(0.9);
    expect(at(10)).toBeLessThan(1.1);
    expect(at(1)).toBeGreaterThan(160);
    expect(at(1)).toBeLessThan(190);
  });
  it('starts in balance, and the weak rates know it', () => {
    const early = run.steps.find((s) => s.T9 < 40)!;
    expect(early.y[0] / early.y[1] / balance(early.T9)).toBeCloseTo(1, 2);
    const w = weakRates(3, 3, 878.4);
    expect(w.pn / w.np).toBeCloseTo(Math.exp(-1.293332 / 3), 3);
    expect(weakRates(0.01, 0.007, 878.4).np * 878.4).toBeCloseTo(1, 2);
  });
  it('answers the inputs the right way', () => {
    const more = cook({ ...STANDARD_NUCLEI, eta10: 9 }).final;
    expect(more.deuterium).toBeLessThan(run.final.deuterium * 0.6);
    expect(more.helium).toBeGreaterThan(run.final.helium);
    const four = cook({ ...STANDARD_NUCLEI, families: 4 }).final;
    expect(four.helium - run.final.helium).toBeGreaterThan(0.01);
    expect(four.helium - run.final.helium).toBeLessThan(0.016);
    expect(Math.abs(run.final.deuterium - MEASURED.deuterium.value) / MEASURED.deuterium.value).toBeLessThan(0.12);
    for (const eta10 of [0.3, 1, 30, 100]) for (const lifetime of [300, 3000]) for (const families of [0, 10]) for (const v of Object.values(cook({ eta10, lifetime, families }).final)) expect(Number.isFinite(v) && v >= 0).toBe(true);
  });
});
