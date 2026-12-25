import { describe, expect, it } from 'vitest';
import { apsidalTurn, einsteinPull, explain, EXCESS, ringPull } from '@/lib/relativity/apsides';
import { circleSteer, drive, normal, ROUND, startCar, wheels, dot, type V3 } from '@/lib/relativity/drive';
import { AU, C, GM_SUN } from '@/lib/relativity/constants';
import { edgeSpeed, einsteinAdvance, orbitEnergy, orbitStep, PLANETS, turningPoints } from '@/lib/relativity/gravity';

const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
describe('driving on a surface', () => {
  it('goes round a great circle when the wheel is straight', () => {
    const s = ROUND[0];
    const start = startCar(s, 0.4);
    let c = start;
    const axis = [start.p[1] * start.v[2] - start.p[2] * start.v[1], start.p[2] * start.v[0] - start.p[0] * start.v[2], start.p[0] * start.v[1] - start.p[1] * start.v[0]] as V3;
    for (let i = 0; i < 1000; i++) {
      c = drive(s, c, (2 * Math.PI) / 1000, 0);
      expect(Math.abs(dot(c.p, axis))).toBeLessThan(1e-5);
    }
    expect(dist(c.p, start.p)).toBeLessThan(1e-4);
  });
  it('keeps Clairaut’s quantity, and equal wheel tracks, when the wheel is straight', () => {
    for (const s of ROUND) {
      let c = startCar(s, 0.35);
      const L = () => c.p[0] * c.v[1] - c.p[1] * c.v[0];
      const L0 = L();
      let [l, r] = [0, 0];
      let w = wheels(s, c, 0.05);
      for (let i = 0; i < 400; i++) {
        c = drive(s, c, 0.01, 0);
        const n = wheels(s, c, 0.05);
        l += dist(w[0], n[0]);
        r += dist(w[1], n[1]);
        w = n;
        expect(Math.abs(s.F(c.p))).toBeLessThan(1e-9);
        expect(Math.abs(dot(c.v, normal(s, c.p)))).toBeLessThan(1e-9);
      }
      expect(Math.abs(L() - L0)).toBeLessThan(1e-3);
      expect(Math.abs(l - r) / l).toBeLessThan(2e-3);
    }
  });
  it('stays on a circle with the steering found from its growth, and then the wheels differ', () => {
    for (const s of ROUND) {
      const k = circleSteer(s);
      let c = startCar(s, 0);
      const z = c.p[2];
      for (let i = 0; i < 500; i++) c = drive(s, c, 0.01, k);
      expect(Math.abs(c.p[2] - z)).toBeLessThan(2e-3);
      expect(Math.abs(k)).toBeGreaterThan(0.1);
    }
  });
});
describe('what could turn Mercury’s orbit', () => {
  const [mercury, venus, earth, , icarus] = PLANETS;
  it('agrees with the exact answer of general relativity', () => {
    const M = GM_SUN / (C * C * AU);
    for (const p of PLANETS) expect(apsidalTurn(einsteinPull(p.a, p.e), p.a, p.e) / einsteinAdvance(M, p.a, p.e)).toBeCloseTo(1, 5);
  });
  it('agrees with the textbook formulas for a flattened Sun, a changed exponent and a ring', () => {
    const near = { ...mercury, e: 0.01 };
    const t = { mass: 1, distance: 0.02, j2: 1e-7, delta: 1e-7 };
    const orbits = 36525 / near.days;
    const sec = Math.PI / 648000;
    expect(explain('exponent', t, near)! / ((Math.PI * 1e-7 * orbits) / sec)).toBeCloseTo(1, 3);
    expect(explain('flat-sun', t, near)! / ((3 * Math.PI * 1e-7 * (6.957e8 / AU / near.a) ** 2 * orbits) / sec)).toBeCloseTo(1, 2);
    expect(explain('vulcan', t, near)! / ((2 * Math.PI * 0.75 * 3.0035e-6 * (0.02 / near.a) ** 2 * orbits) / sec)).toBeCloseTo(1, 1);
    expect(ringPull(5, 0.001)).toBeCloseTo(-1 / 25, 6);
  });
  it('lets Hall’s exponent fit Mercury and not the Earth, while Einstein fits all four', () => {
    const t = { mass: 0, distance: 0.1, j2: 0, delta: 1.6e-7 };
    const unit = explain('exponent', t, mercury)!;
    const fit = { ...t, delta: (t.delta * 43.11) / unit };
    expect(fit.delta).toBeGreaterThan(1.4e-7);
    expect(fit.delta).toBeLessThan(1.7e-7);
    expect((explain('exponent', fit, earth)! - EXCESS.Earth[0]) / EXCESS.Earth[1]).toBeGreaterThan(3);
    for (const p of [mercury, venus, earth, icarus]) expect(Math.abs(explain('einstein', t, p)! - EXCESS[p.name][0]) / EXCESS[p.name][1]).toBeLessThan(1.1);
    expect(explain('vulcan', { ...t, mass: 1, distance: 0.19 }, icarus)).toBeNull();
  });
});
describe('orbits near a black hole', () => {
  it('keeps to its turning points', () => {
    let s = { x: 16, y: 0, vx: 0, vy: 0.245 };
    const [near, far] = turningPoints(orbitEnergy(s, 1), 16 * 0.245)!;
    let [lo, hi] = [16, 16];
    for (let i = 0; i < 20000; i++) {
      s = orbitStep(s, 1, 0.1, 1);
      const r = Math.hypot(s.x, s.y);
      lo = Math.min(lo, r);
      hi = Math.max(hi, r);
    }
    expect(lo).toBeCloseTo(near, 2);
    expect(hi).toBeCloseTo(far, 2);
  });
  it('separates orbit from capture at the edge speed', () => {
    const v = edgeSpeed(16);
    const closest = (speed: number) => {
      let s = { x: 16, y: 0, vx: 0, vy: speed };
      let lo = 16;
      for (let i = 0; i < 20000 && lo > 2; i++) {
        s = orbitStep(s, 1, 0.05, 1);
        lo = Math.min(lo, Math.hypot(s.x, s.y));
      }
      return lo;
    };
    expect(closest(v * 0.999)).toBeLessThan(2.1);
    expect(closest(v * 1.001)).toBeGreaterThan(3);
  });
});
