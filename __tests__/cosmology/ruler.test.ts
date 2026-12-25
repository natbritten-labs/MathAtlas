import { describe, expect, it } from 'vitest';
import { preference, pretendSupernovae, regions } from '@/lib/cosmology/fits';
import { gaussians } from '@/lib/cosmology/nbody';
import { pretendRulers, rulerMisfit, rulerMisfitOf } from '@/lib/cosmology/ruler';
import { flatUniverse } from '@/lib/cosmology/universe';
import { rulerChi2 } from '@/lib/relativity/cosmology';
import { CMB_ANGLE, DESI_DR2 } from '@/lib/relativity/data/desi-dr2';

const REAL = [...DESI_DR2.map((d) => d.value), CMB_ANGLE.value];
describe('the sound ruler', () => {
  it('gives the misfit that Relativity’s fit gives, at the best scale and with real data', () => {
    for (const m of [0.25, 0.3, 0.4]) {
      const u = flatUniverse(m, -0.9, -0.2);
      const best = rulerChi2(u, true);
      expect(rulerMisfitOf(REAL, u, true)).toBeCloseTo(best.chi2, 5);
      expect(rulerMisfitOf(REAL, u, false)).toBeCloseTo(rulerChi2(u).chi2, 5);
      const at = rulerMisfit(u, best.scale);
      expect(at.galaxies + at.background).toBeCloseTo(best.chi2, 5);
      const off = rulerMisfit(u, best.scale * 1.01);
      expect(off.galaxies + off.background).toBeGreaterThan(best.chi2);
    }
  });
  it('makes up measurements with the right scatter', () => {
    const g = gaussians(8);
    const u = flatUniverse(0.3);
    let s = 0;
    for (let i = 0; i < 400; i++) s += rulerMisfitOf(pretendRulers(u, 30, g), u, true);
    // Fourteen numbers less one fitted scale.
    expect(Math.abs(s / 400 - 13)).toBeLessThan(0.8);
  });
});
it('made-up skies with constant dark energy prefer a changing one as often as chance allows', () => {
  const g = gaussians(3);
  const u = flatUniverse(0.31);
  const e = { supernovae: true, rulers: true, cmb: true };
  const n = 250;
  const drops = Array.from({ length: n }, () => preference(e, pretendSupernovae(u, g), pretendRulers(u, 30, g)).drop).sort((a, b) => a - b);
  // For χ² with two degrees of freedom the median is 2 ln 2 and one in ten exceeds 4.6.
  expect(Math.abs(drops[n / 2] - 1.386)).toBeLessThan(0.45);
  expect(Math.abs(drops.filter((d) => d > 4.605).length / n - 0.1)).toBeLessThan(0.06);
}, 20000);
it('regions hold the shares they promise', () => {
  const g = gaussians(2);
  const trail = Array.from({ length: 30000 }, () => g());
  const grid = regions(trail, 0, [0, -4, 4], [1, -4, 4], 40, 40);
  const cell = 0.2 * 0.2;
  // A round bell curve in the plane: areas 2π × 1.148 and 2π × 3.08, slightly widened by the smoothing.
  expect(Math.abs((grid.filter((v) => v === 2).length * cell) / 7.2 - 1)).toBeLessThan(0.2);
  expect(Math.abs((grid.filter((v) => v > 0).length * cell) / 19.4 - 1)).toBeLessThan(0.2);
});
