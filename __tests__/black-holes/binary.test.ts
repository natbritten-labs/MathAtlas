import { describe, expect, it } from 'vitest';
import { massFunction, minimumCompanionMass, radialVelocity, relativeAxis, semiAmplitude, starWobble } from '@/lib/black-holes/binary';
import { GAIA_BH1, PLANETS } from '@/lib/black-holes/data/orbits';
import { S2_PUBLISHED } from '@/lib/black-holes/data/s2';
import { keplerMass } from '@/lib/black-holes/kepler';

const bh1 = { M1: GAIA_BH1.starMass, M2: GAIA_BH1.holeMass, Pdays: GAIA_BH1.Pdays, e: GAIA_BH1.e, iDeg: GAIA_BH1.iDeg, periDeg: 40 };

describe('Kepler’s third law on real orbits', () => {
  it('every planet gives one solar mass to within half a percent', () => {
    for (const p of PLANETS) expect(p.a ** 3 / p.P ** 2).toBeCloseTo(1, 2);
  });

  it('Gaia BH1’s orbit gives the total mass of star and hole', () => {
    const P = GAIA_BH1.Pdays / 365.25;
    const total = GAIA_BH1.aAu ** 3 / P ** 2;
    expect(total / (GAIA_BH1.starMass + GAIA_BH1.holeMass)).toBeCloseTo(1, 1);
    expect(relativeAxis(bh1)).toBeCloseTo(GAIA_BH1.aAu, 1);
  });

  it('S2’s published elements give the published mass to within the rounding of a, P and R₀', () => {
    // a³ makes the rounded elements sensitive: 0.1255″ × 8.32 kpc and 16.0 yr give 4.45 × 10⁶,
    // against the 4.28 × 10⁶ of the paper's full fit.
    const M = keplerMass({ a: S2_PUBLISHED.a, P: S2_PUBLISHED.period, R0: S2_PUBLISHED.distanceKpc });
    expect(Math.abs(M / 1e6 / S2_PUBLISHED.massMillionSolar - 1)).toBeLessThan(0.05);
  });
});

describe('radial velocities and the mass function', () => {
  it('the velocity curve spans ±K about the systemic velocity and has zero mean over time', () => {
    const K = semiAmplitude(bh1);
    let max = -Infinity;
    let min = Infinity;
    let mean = 0;
    const n = 20000;
    for (let k = 0; k < n; k++) {
      const v = radialVelocity(bh1, k / n);
      max = Math.max(max, v);
      min = Math.min(min, v);
      mean += v / n;
    }
    expect((max - min) / 2).toBeCloseTo(K, 2);
    expect(mean).toBeCloseTo(0, 2);
  });

  it('the mass function returns (M2 sin i)³/(M1 + M2)² and bounds M2 from below', () => {
    const f = massFunction(bh1.Pdays, semiAmplitude(bh1), bh1.e);
    const s = Math.sin((bh1.iDeg * Math.PI) / 180);
    expect(f).toBeCloseTo((bh1.M2 * s) ** 3 / (bh1.M1 + bh1.M2) ** 2, 8);
    const mMin = minimumCompanionMass(f, bh1.M1);
    expect(mMin).toBeLessThan(bh1.M2);
    // Edge-on, the minimum is the true mass.
    const edge = { ...bh1, iDeg: 90 };
    expect(minimumCompanionMass(massFunction(edge.Pdays, semiAmplitude(edge), edge.e), edge.M1)).toBeCloseTo(edge.M2, 6);
  });

  it('Gaia BH1’s star wobbles by a few milliarcseconds on the sky', () => {
    const w = starWobble(bh1, GAIA_BH1.distancePc);
    expect(w).toBeGreaterThan(2);
    expect(w).toBeLessThan(3);
  });
});
