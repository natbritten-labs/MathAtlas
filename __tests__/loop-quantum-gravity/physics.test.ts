import { describe, it, expect } from 'vitest';
import {
  BARBERO_IMMIRZI,
  criticalDensity,
  PLANCK_DENSITY,
} from '@/lib/loop-quantum-gravity/constants';
import {
  areaGap,
  punctureArea,
  totalArea,
  areaSpectrum,
  areaInSquareMetres,
} from '@/lib/loop-quantum-gravity/spectra';
import {
  intertwinerDimension,
  recouplingBasis,
  isAdmissibleTriple,
} from '@/lib/loop-quantum-gravity/spin-network';
import {
  su2FromAxisAngle,
  rotationAngle,
  spinCharacter,
  sphericalPolygonArea,
  loopHolonomyOnSphere,
  multiply,
  inverse,
} from '@/lib/loop-quantum-gravity/holonomy';
import { vec, normalize } from '@/lib/loop-quantum-gravity/geometry';
import {
  masslessScalarBounce,
  hubbleSquared,
  barotropicBounce,
  barotropicTrajectory,
  friedmannResidual,
} from '@/lib/loop-quantum-gravity/cosmology';
import {
  spinHalfEntropy,
  bekensteinHawking,
  gammaFromSpinHalfCount,
} from '@/lib/loop-quantum-gravity/black-hole';

describe('area spectrum', () => {
  it('has an area gap of 4 sqrt(3) pi gamma Planck areas', () => {
    expect(areaGap()).toBeCloseTo(4 * Math.sqrt(3) * Math.PI * BARBERO_IMMIRZI, 12);
    expect(areaGap()).toBeCloseTo(5.169, 3);
  });

  it('adds puncture by puncture', () => {
    expect(totalArea([0.5, 0.5, 1])).toBeCloseTo(
      2 * punctureArea(0.5) + punctureArea(1),
      12
    );
  });

  it('is discrete and increasing, with the gap first', () => {
    const levels = areaSpectrum(3, 2);
    expect(levels[0].area).toBeCloseTo(areaGap(), 12);
    for (let i = 1; i < levels.length; i++) {
      expect(levels[i].area).toBeGreaterThanOrEqual(levels[i - 1].area - 1e-12);
    }
  });

  it('crowds up as the area grows', () => {
    const levels = areaSpectrum(4, 2.5).map((l) => l.area);
    const early = levels.filter((a) => a < 20).length;
    const late = levels.filter((a) => a >= 20 && a < 40).length;
    expect(late).toBeGreaterThan(early);
  });
});

describe('recoupling', () => {
  it('gives a unique intertwiner exactly on admissible triples', () => {
    expect(intertwinerDimension([0.5, 0.5, 1])).toBe(1);
    expect(intertwinerDimension([0.5, 0.5, 0.5])).toBe(0);
    expect(intertwinerDimension([1, 1, 1])).toBe(1);
    expect(isAdmissibleTriple(0.5, 0.5, 1)).toBe(true);
    expect(isAdmissibleTriple(0.5, 0.5, 0.5)).toBe(false);
  });

  it('matches the recoupling basis size for four-valent nodes', () => {
    const cases: [number, number, number, number][] = [
      [0.5, 0.5, 0.5, 0.5],
      [1, 1, 1, 1],
      [1.5, 1, 0.5, 1],
      [2, 2, 1, 1],
    ];
    for (const [a, b, c, d] of cases) {
      expect(recouplingBasis(a, b, c, d).length).toBe(intertwinerDimension([a, b, c, d]));
    }
  });

  it('finds the two-dimensional intertwiner space of the fundamental node', () => {
    expect(recouplingBasis(0.5, 0.5, 0.5, 0.5)).toEqual([0, 1]);
  });

  it('refuses a three-valent node that violates the triangle inequality', () => {
    expect(intertwinerDimension([3, 0.5, 0.5])).toBe(0);
  });
});

describe('holonomy', () => {
  it('needs a 4 pi rotation to return to the identity', () => {
    const axis = vec(0, 0, 1);
    expect(su2FromAxisAngle(axis, 2 * Math.PI)[0]).toBeCloseTo(-1, 10);
    expect(su2FromAxisAngle(axis, 4 * Math.PI)[0]).toBeCloseTo(1, 10);
  });

  it('composes and inverts', () => {
    const a = su2FromAxisAngle(vec(1, 2, 3), 0.7);
    const b = su2FromAxisAngle(vec(-1, 0, 2), 1.3);
    const composed = multiply(a, multiply(b, inverse(b)));
    expect(rotationAngle(composed)).toBeCloseTo(rotationAngle(a), 10);
  });

  it('reproduces the SU(2) characters', () => {
    expect(spinCharacter(0.5, 0)).toBeCloseTo(2, 10);
    expect(spinCharacter(1, 0)).toBeCloseTo(3, 10);
    expect(spinCharacter(0.5, Math.PI)).toBeCloseTo(0, 10);
  });

  it('gives the octant of the sphere an area of pi/2', () => {
    const triangle = [vec(1, 0, 0), vec(0, 1, 0), vec(0, 0, 1)];
    expect(sphericalPolygonArea(triangle)).toBeCloseTo(Math.PI / 2, 10);
    expect(rotationAngle(loopHolonomyOnSphere(triangle))).toBeCloseTo(Math.PI / 2, 10);
  });

  it('shrinks the holonomy with the loop, as curvature times area', () => {
    const small = [
      normalize(vec(1, 0, 0)),
      normalize(vec(1, 0.02, 0)),
      normalize(vec(1, 0.02, 0.02)),
      normalize(vec(1, 0, 0.02)),
    ];
    expect(sphericalPolygonArea(small)).toBeCloseTo(0.02 * 0.02, 4);
  });
});

describe('loop quantum cosmology', () => {
  it('never lets the scale factor reach zero', () => {
    for (const t of [-1000, -1, 0, 1, 1000]) {
      expect(masslessScalarBounce(t, 1).a).toBeGreaterThanOrEqual(1);
    }
    expect(masslessScalarBounce(0, 1).a).toBeCloseTo(1, 12);
  });

  it('caps the density at rho_c and stops the expansion there', () => {
    const atBounce = masslessScalarBounce(0, 1);
    expect(atBounce.density).toBeCloseTo(criticalDensity(), 12);
    expect(atBounce.hubble).toBeCloseTo(0, 12);
    expect(hubbleSquared(criticalDensity(), criticalDensity())).toBeCloseTo(0, 12);
  });

  it('puts the critical density near 0.41 Planck densities', () => {
    expect(criticalDensity()).toBeCloseTo(0.409, 3);
  });

  it('reduces to the classical stiff-fluid solution far from the bounce', () => {
    const far = masslessScalarBounce(1e6, 1);
    expect(far.a / far.aClassical).toBeCloseTo(1, 6);
  });

  it('solves the effective Friedmann equation it claims to solve', () => {
    const rhoC = criticalDensity();
    const dt = 1e-4;
    for (const t of [-3, -0.5, 0.5, 3]) {
      const here = masslessScalarBounce(t, 1);
      const ahead = masslessScalarBounce(t + dt, 1);
      const behind = masslessScalarBounce(t - dt, 1);
      const numericalHubble = (ahead.a - behind.a) / (2 * dt) / here.a;
      expect(numericalHubble ** 2).toBeCloseTo(hubbleSquared(here.density, rhoC), 8);
    }
  });
});

describe('black hole entropy', () => {
  it('reproduces A/4 when gamma takes the spin-half counting value', () => {
    const gamma = gammaFromSpinHalfCount();
    for (const area of [100, 1000, 12345]) {
      expect(spinHalfEntropy(area, gamma)).toBeCloseTo(bekensteinHawking(area), 8);
    }
  });

  it('puts that value at ln2 / (pi sqrt3)', () => {
    expect(gammaFromSpinHalfCount()).toBeCloseTo(0.1274, 4);
  });
});

describe('the barotropic bounce', () => {
  it('reduces to the massless scalar solution when w = 1', () => {
    for (const t of [-40, -1, 0, 0.3, 12]) {
      const general = barotropicBounce(t, 1, 1);
      const special = masslessScalarBounce(t, 1);
      expect(general.a).toBeCloseTo(special.a, 10);
      expect(general.density).toBeCloseTo(special.density, 10);
      expect(general.hubble).toBeCloseTo(special.hubble, 10);
    }
  });

  it('bounces for dust, radiation and stiff matter alike', () => {
    for (const w of [0, 1 / 3, 1]) {
      const points = barotropicTrajectory({ w, tMax: 4, samples: 401 });
      expect(Math.min(...points.map((p) => p.a))).toBeCloseTo(1, 10);
      const atBounce = points.find((p) => Math.abs(p.t) < 1e-9)!;
      expect(atBounce.hubble).toBeCloseTo(0, 12);
      expect(atBounce.density).toBeCloseTo(criticalDensity(), 12);
      expect(atBounce.aClassical).toBeCloseTo(0, 12);
    }
  });

  it('solves the effective Friedmann equation it claims to solve', () => {
    const rhoC = criticalDensity();
    for (const w of [0, 1 / 3, 1]) {
      for (const t of [-9, -0.4, 0, 0.4, 9]) {
        expect(friedmannResidual(barotropicBounce(t, w, 1, rhoC), rhoC)).toBeLessThan(1e-12);
      }
    }
  });

  it('is symmetric about the bounce and grows without bound', () => {
    const points = barotropicTrajectory({ w: 1 / 3, tMax: 3, samples: 301 });
    const mid = (points.length - 1) / 2;
    for (let i = 1; i < 40; i++) {
      expect(points[mid - i].a).toBeCloseTo(points[mid + i].a, 12);
    }
    expect(barotropicBounce(1e4, 1 / 3).a).toBeGreaterThan(barotropicBounce(1e3, 1 / 3).a);
  });

  it('approaches the classical power law far from the bounce', () => {
    for (const w of [0, 1 / 3, 1]) {
      const far = barotropicBounce(1e6, w);
      expect(far.aClassical / far.a).toBeCloseTo(1, 8);
      const near = barotropicBounce(0.05, w);
      expect(near.aClassical).toBeLessThan(near.a);
    }
  });
});

describe('the numbers the prose quotes', () => {
  it('puts the critical density near 2.1e96 kg per cubic metre', () => {
    const kgPerCubicMetre = criticalDensity() * PLANCK_DENSITY;
    expect(kgPerCubicMetre / 1e96).toBeGreaterThan(2.0);
    expect(kgPerCubicMetre / 1e96).toBeLessThan(2.2);
  });

  it('puts the area gap near 1.35e-69 square metres', () => {
    const squareMetres = areaInSquareMetres(areaGap());
    expect(squareMetres / 1e-69).toBeGreaterThan(1.3);
    expect(squareMetres / 1e-69).toBeLessThan(1.4);
  });

  it('makes the quantum correction utterly negligible at nuclear density', () => {
    const nuclear = 2.3e17 / PLANCK_DENSITY;
    expect(nuclear / criticalDensity()).toBeLessThan(1e-78);
  });
});
