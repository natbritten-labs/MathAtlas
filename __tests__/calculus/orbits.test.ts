import { describe, expect, it } from 'vitest';
import {
  angularMomentum,
  eccentricAnomaly,
  ellipseCurvature,
  orbitState,
  orbitalPeriod,
  semiMinor,
  sweptArea,
} from '@/lib/calculus/orbits';

const orbit = { a: 1, e: 0.6, GM: 4 * Math.PI * Math.PI };

describe('Kepler orbits', () => {
  it('solves Kepler’s equation', () => {
    for (const e of [0, 0.3, 0.9, 0.97])
      for (const M of [0.1, 1, 3, 5.5]) {
        const E = eccentricAnomaly(M, e);
        expect(E - e * Math.sin(E)).toBeCloseTo(M, 12);
      }
  });

  it('has a one-year period for a = 1 AU around the Sun', () => {
    expect(orbitalPeriod(orbit)).toBeCloseTo(1, 12);
    const s = orbitState(orbit, 1);
    expect(s.x).toBeCloseTo(orbit.a * (1 - orbit.e), 10);
    expect(s.y).toBeCloseTo(0, 10);
  });

  it('conserves energy and angular momentum', () => {
    const h = angularMomentum(orbit);
    const energy = -orbit.GM / (2 * orbit.a);
    for (const t of [0, 0.13, 0.5, 0.77]) {
      const s = orbitState(orbit, t);
      const r = Math.hypot(s.x, s.y);
      expect(s.x * s.vy - s.y * s.vx).toBeCloseTo(h, 10);
      expect((s.vx ** 2 + s.vy ** 2) / 2 - orbit.GM / r).toBeCloseTo(energy, 9);
    }
  });

  it('obeys Newton’s law: velocity is the derivative of position', () => {
    const t = 0.31;
    const dt = 1e-6;
    const a = orbitState(orbit, t - dt);
    const b = orbitState(orbit, t + dt);
    const s = orbitState(orbit, t);
    expect((b.x - a.x) / (2 * dt)).toBeCloseTo(s.vx, 4);
    expect((b.vy - a.vy) / (2 * dt)).toBeCloseTo(s.ay, 2);
  });

  it('sweeps equal areas in equal times', () => {
    const T = orbitalPeriod(orbit);
    const total = Math.PI * orbit.a * semiMinor(orbit);
    for (let k = 0; k < 12; k++) {
      expect(sweptArea(orbit, (k * T) / 12, ((k + 1) * T) / 12, 400) / (total / 12)).toBeCloseTo(1, 4);
    }
  });

  it('splits acceleration into a_N = κ|v|²', () => {
    for (const t of [0, 0.2, 0.45]) {
      const s = orbitState(orbit, t);
      const v = Math.hypot(s.vx, s.vy);
      const aN = Math.abs(s.vx * s.ay - s.vy * s.ax) / v;
      expect(aN).toBeCloseTo(ellipseCurvature(orbit, s.E) * v * v, 8);
    }
  });
});
