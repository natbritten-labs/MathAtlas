import { describe, expect, it } from 'vitest';
import { integrate } from '@/lib/mechanics/numerics';
import { ATM, ZERO_C } from '@/lib/thermo/constants';
import {
  CARBON_DIOXIDE,
  ICE_SLOPE,
  WATER,
  areaUnder,
  boilingPoint,
  coexistence,
  gasFraction,
  loopAreas,
  loopRange,
  meltingPoint,
  phaseAt,
  pressureToMelt,
  spinodal,
  spinodalTemperature,
  stableVolume,
  standardAir,
  sublimationPoint,
  underTheBlade,
  vdwEnthalpy,
  vdwGibbs,
  vdwLatentHeat,
  vdwPressure,
  vdwSlope,
  volumesAt,
} from '@/lib/thermo/van-der-waals';

describe('the van der Waals fluid', () => {
  it('has its critical point at (1, 1, 1), where the isotherm is level and inflected', () => {
    expect(vdwPressure(1, 1)).toBeCloseTo(1, 12);
    expect(vdwSlope(1, 1)).toBeCloseTo(0, 12);
    const h = 1e-3;
    expect((vdwSlope(1 + h, 1) - vdwSlope(1 - h, 1)) / (2 * h)).toBeCloseTo(0, 4);
    expect(spinodalTemperature(1)).toBeCloseTo(1, 12);
    expect(spinodal(1)).toBeNull();
    expect(coexistence(1)).toBeNull();
    // Far from critical it is an ideal gas: p v = (8/3) t.
    expect((vdwPressure(1e5, 2) * 1e5) / ((8 / 3) * 2)).toBeCloseTo(1, 4);
  });

  it('balances Maxwell’s areas, the pressures and the free energies to 1e-9', () => {
    for (const t of [0.3, 0.5, 0.7, 0.9, 0.99, 0.9999]) {
      const c = coexistence(t)!;
      const a = loopAreas(c.p, t)!;
      expect(Math.abs(a.below - a.above)).toBeLessThan(1e-9);
      expect(vdwPressure(c.liquid, t)).toBeCloseTo(c.p, 9);
      expect(vdwPressure(c.gas, t)).toBeCloseTo(c.p, 9);
      expect(Math.abs(vdwGibbs(c.gas, t) - vdwGibbs(c.liquid, t))).toBeLessThan(1e-9);
      expect(a.liquid).toBeCloseTo(c.liquid, 8);
    }
  });

  it('has the known coexistence at t = 0.9', () => {
    const c = coexistence(0.9)!;
    expect(c.p).toBeCloseTo(0.647, 3);
    expect(1 / c.liquid).toBeCloseTo(1.657, 3);
    expect(1 / c.gas).toBeCloseTo(0.4257, 3);
  });

  it('closes its dome as a square root near the critical point', () => {
    for (const d of [1e-4, 1e-5]) {
      const c = coexistence(1 - d)!;
      expect((1 / c.liquid - 1 / c.gas) / (4 * Math.sqrt(d))).toBeCloseTo(1, 3);
    }
  });

  it('keeps the spinodal inside the dome, and the isotherm level on it', () => {
    for (const t of [0.4, 0.7, 0.9, 0.99]) {
      const c = coexistence(t)!;
      const s = spinodal(t)!;
      expect(c.liquid).toBeLessThan(s.liquid);
      expect(s.gas).toBeLessThan(c.gas);
      expect(vdwSlope(s.liquid, t)).toBeCloseTo(0, 6);
      expect(vdwSlope(s.gas, t)).toBeCloseTo(0, 6);
      const [lo, hi] = loopRange(t)!;
      expect(c.p).toBeGreaterThan(lo);
      expect(c.p).toBeLessThan(hi);
      expect(loopAreas(hi * 1.01, t)).toBeNull();
    }
    expect(loopRange(1.1)).toBeNull();
  });

  it('gives areas and free energies that are integrals of the pressure', () => {
    expect(areaUnder(0.6, 3, 0.9)).toBeCloseTo(integrate((v) => vdwPressure(v, 0.9), 0.6, 3, 4000), 8);
    const h = 1e-5;
    // dG = V dP on an isotherm.
    const dg = vdwGibbs(2 + h, 0.9) - vdwGibbs(2 - h, 0.9);
    expect(dg / (vdwPressure(2 + h, 0.9) - vdwPressure(2 - h, 0.9))).toBeCloseTo(2, 6);
  });

  it('has a latent heat equal to T ΔS that vanishes at the critical point, and obeys Clausius and Clapeyron', () => {
    for (const t of [0.5, 0.8, 0.95]) {
      const c = coexistence(t)!;
      const L = vdwLatentHeat(t);
      expect(L).toBeCloseTo((8 / 3) * t * Math.log((3 * c.gas - 1) / (3 * c.liquid - 1)), 8);
      const h = 1e-5;
      const slope = (coexistence(t + h)!.p - coexistence(t - h)!.p) / (2 * h);
      expect(slope / (L / (t * (c.gas - c.liquid)))).toBeCloseTo(1, 6);
    }
    expect(vdwLatentHeat(0.99999)).toBeLessThan(0.06);
    expect(vdwLatentHeat(1.2)).toBe(0);
  });

  it('finds every volume at a pressure, and the stable one', () => {
    for (const t of [0.6, 0.9, 1, 1.2]) {
      for (const p of [0.02, 0.3, 0.64, 1, 2]) {
        for (const v of volumesAt(p, t)) expect(vdwPressure(v, t)).toBeCloseTo(p, 7);
        expect(volumesAt(p, t).length).toBeGreaterThan(0);
      }
    }
    expect(volumesAt(0.6, 0.9)).toHaveLength(3);
    expect(volumesAt(0.6, 1.1)).toHaveLength(1);
    const c = coexistence(0.9)!;
    expect(stableVolume(c.p * 1.001, 0.9)).toBeLessThan(0.7);
    expect(stableVolume(c.p * 0.999, 0.9)).toBeGreaterThan(2);
    expect(gasFraction(c.liquid, c)).toBe(0);
    expect(gasFraction((c.liquid + c.gas) / 2, c)).toBeCloseTo(0.5, 12);
    expect(gasFraction(99, c)).toBe(1);
  });

  it('gives the same change of enthalpy by any route', () => {
    const from = stableVolume(1.4, 0.85);
    const to = stableVolume(0.3, 0.85);
    expect(vdwEnthalpy(to, 0.85) - vdwEnthalpy(from, 0.85)).toBeGreaterThan(vdwLatentHeat(0.85) * 0.9);
    // At constant pressure dh/dt is positive: the heat capacity.
    expect(vdwEnthalpy(stableVolume(0.3, 0.95), 0.95)).toBeGreaterThan(vdwEnthalpy(to, 0.85));
  });
});

describe('water and carbon dioxide', () => {
  it('boil where they should', () => {
    expect(Math.abs(boilingPoint(WATER, ATM)! - ZERO_C - 100)).toBeLessThan(0.5);
    const everest = boilingPoint(WATER, 33_700)! - ZERO_C;
    expect(everest).toBeGreaterThan(71);
    expect(everest).toBeLessThan(72);
    expect(Math.abs(boilingPoint(WATER, 2 * ATM)! - ZERO_C - 120.6)).toBeLessThan(0.2);
    expect(WATER.vapour(WATER.critical.T)).toBeCloseTo(22.064e6, 0);
    expect(WATER.vapour(273.16)).toBeCloseTo(611.657, 0);
    expect(boilingPoint(WATER, 500)).toBeNull();
    expect(boilingPoint(WATER, 3e7)).toBeNull();
    expect(standardAir(0)).toBe(ATM);
    expect(standardAir(8849) / 31_440).toBeCloseTo(1, 2);
  });

  it('agree with the published check values of the fits', () => {
    expect(WATER.sublimation(230)).toBeCloseTo(8.94735, 4);
    expect(WATER.melting(260) / 138.268e6).toBeCloseTo(1, 5);
    expect(CARBON_DIOXIDE.vapour(216.592) / 517_950).toBeCloseTo(1, 3);
    expect(CARBON_DIOXIDE.vapour(304.1282)).toBeCloseTo(7.3773e6, 0);
    expect(sublimationPoint(CARBON_DIOXIDE, ATM)!).toBeCloseTo(194.69, 1);
    expect(sublimationPoint(WATER, 1e5)).toBeNull();
  });

  it('melt at a lower temperature when squeezed (water) and at a higher (carbon dioxide)', () => {
    const slope = (meltingPoint(WATER, 2 * ATM)! - meltingPoint(WATER, ATM)!) / ATM;
    expect(slope * ATM).toBeCloseTo(-0.0075, 3);
    expect(slope / ICE_SLOPE).toBeCloseTo(1, 1);
    expect(ICE_SLOPE * 1e5).toBeCloseTo(-0.0074, 4);
    expect(meltingPoint(WATER, ATM)! - ZERO_C).toBeCloseTo(0, 2);
    expect(meltingPoint(CARBON_DIOXIDE, 5e7)!).toBeGreaterThan(CARBON_DIOXIDE.triple.T);
    expect(meltingPoint(WATER, 100)).toBeNull();
    expect(meltingPoint(WATER, 1e9)).toBeNull();
  });

  it('name the phases', () => {
    expect(phaseAt(WATER, 298, ATM)).toBe('liquid');
    expect(phaseAt(WATER, 260, ATM)).toBe('solid');
    expect(phaseAt(WATER, 390, ATM)).toBe('gas');
    expect(phaseAt(WATER, 260, 180e6)).toBe('liquid');
    expect(phaseAt(WATER, 260, 50)).toBe('gas');
    expect(phaseAt(WATER, 700, 3e7)).toBe('supercritical');
    expect(phaseAt(WATER, 700, 1e6)).toBe('gas');
    expect(phaseAt(WATER, 600, 1e8)).toBe('liquid');
    expect(phaseAt(CARBON_DIOXIDE, 293, ATM)).toBe('gas');
    expect(phaseAt(CARBON_DIOXIDE, 180, ATM)).toBe('solid');
    expect(phaseAt(CARBON_DIOXIDE, 293, 7e6)).toBe('liquid');
    expect(phaseAt(CARBON_DIOXIDE, 320, 1e7)).toBe('supercritical');
    expect(phaseAt(CARBON_DIOXIDE, 230, 1e8)).toBe('solid');
    for (const s of [WATER, CARBON_DIOXIDE]) {
      for (let T = s.coldest; T <= 720; T += 5) for (let e = 1; e <= 8.3; e += 0.1) if (s === WATER || T < 400) expect(phaseAt(s, T, 10 ** Math.min(e, 8)) !== null).toBe(true);
    }
  });

  it('show that a skate hardly moves the melting point', () => {
    const usual = underTheBlade(70, 100);
    expect(usual.pressure).toBeCloseTo(6.86e6, -5);
    expect(usual.shift!).toBeGreaterThan(-0.6);
    expect(usual.shift!).toBeLessThan(-0.45);
    expect(pressureToMelt(-10)! / 1.1e8).toBeCloseTo(1, 2);
    expect(pressureToMelt(0)).toBeLessThan(2e5);
    expect(pressureToMelt(-30)).toBeNull();
    expect(underTheBlade(120, 1).shift).toBeNull();
  });
});
