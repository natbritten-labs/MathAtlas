import { describe, expect, it } from 'vitest';
import { POLAR_REGIONS, cartesianSum, exactPolar, insideRegion, polarCells, polarSum } from '@/lib/calculus/polarIntegrals';

const region = (id: string) => POLAR_REGIONS.find((r) => r.id === id)!;
const one = () => 1;
const gauss = (x: number, y: number) => Math.exp(-(x * x + y * y));

describe('areas in polar coordinates', () => {
  for (const r of POLAR_REGIONS) {
    it(`${r.label}: ∫∫ r dr dθ is the known area`, () => {
      expect(exactPolar(one, r)).toBeCloseTo(r.area, 7);
    });
  }

  it('the cardioid has area 3π/2 and a rose petal π/12', () => {
    expect(region('cardioid').area).toBeCloseTo((3 * Math.PI) / 2, 14);
    expect(exactPolar(one, region('petal'))).toBeCloseTo(Math.PI / 12, 7);
  });

  it('polar cells tile a disc exactly: their areas add up to πR²', () => {
    const disc = region('disc');
    expect(polarSum(one, polarCells(disc, 5, 12))).toBeCloseTo(disc.area, 12);
  });

  it('a cell has area r̄ Δr Δθ, so outer cells are bigger', () => {
    const cells = polarCells(region('disc'), 4, 8);
    for (const c of cells) expect(c.area).toBeCloseTo(c.rm * (c.r1 - c.r0) * (c.t1 - c.t0), 14);
    expect(cells[3].area / cells[0].area).toBeCloseTo(7, 12); // r̄ = 7Δr/2 versus Δr/2
  });
});

describe('∬ e^(−(x² + y²)) dA', () => {
  const disc = region('disc');
  const exact = Math.PI * (1 - Math.exp(-2.25));

  it('is π(1 − e^(−R²)) over the disc', () => {
    expect(exactPolar(gauss, disc)).toBeCloseTo(exact, 9);
  });

  it('the polar sum converges like a midpoint rule', () => {
    const e1 = Math.abs(polarSum(gauss, polarCells(disc, 10, 24)) - exact);
    const e2 = Math.abs(polarSum(gauss, polarCells(disc, 20, 24)) - exact);
    expect(e1 / e2).toBeCloseTo(4, 0);
  });

  it('the Cartesian sum approaches the same number, more slowly at the curved edge', () => {
    const { sum, count } = cartesianSum(gauss, disc, 300);
    expect(Math.abs(sum - exact)).toBeLessThan(2e-3);
    expect(count).toBeGreaterThan(0.75 * 300 * 300);
  });
});

describe('membership', () => {
  it('knows the inside of the cardioid and petal', () => {
    expect(insideRegion(region('cardioid'), 1, 0)).toBe(true);
    expect(insideRegion(region('cardioid'), -0.5, 0)).toBe(false);
    expect(insideRegion(region('petal'), 0.5, 0)).toBe(true);
    expect(insideRegion(region('petal'), 0.5, 0.4)).toBe(false);
    expect(insideRegion(region('annulus'), 0.2, 0)).toBe(false);
  });
});
