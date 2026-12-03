import fs from 'fs';
import path from 'path';
import { describe, expect, it, vi } from 'vitest';
import { MECHANICS_PAGES } from '@/lib/classical-mechanics-config';
import { rk4, rk4Step } from '@/lib/mechanics/integrators';
import { integrate, makeRng } from '@/lib/mechanics/numerics';
import * as L from '@/lib/mechanics/limits';

vi.setConfig({ testTimeout: 30_000 });

const within = (value: number, target: number, fraction: number) =>
  expect(Math.abs(value / target - 1), `${value} against ${target}`).toBeLessThan(fraction);

describe('too fast', () => {
  it('reduces to mv and ½mv² with errors ½β² and ¾β² at low speed', () => {
    for (const beta of [1e-9, 1e-7, 1e-4, 1e-2]) {
      const x = L.momentumFromBeta(beta);
      within(L.momentumError(x), beta ** 2 / 2, 2 * beta ** 2 + 1e-12);
      within(L.kineticError(x), 0.75 * beta ** 2, 2 * beta ** 2 + 1e-12);
      within(L.gammaMinusOne(x), beta ** 2 / 2, beta ** 2 + 1e-12);
      within(L.betaFromMomentum(x), beta, 1e-12);
    }
    // At ordinary relativistic speeds the cancellation-free forms agree with the definitions.
    const x = L.momentumFromBeta(0.6);
    expect(L.gammaFromMomentum(x)).toBeCloseTo(1.25, 12);
    expect(L.momentumError(x)).toBeCloseTo(1 - 0.6 / 0.75, 12);
    expect(L.kineticError(x)).toBeCloseTo(1 - 0.18 / 0.25, 12);
    expect(L.shortOfLight(x)).toBeCloseTo(0.4, 12);
  });

  it('puts the 1% marks at 0.115c for energy and 0.141c for momentum', () => {
    const k = L.speedAtError('kinetic', 0.01);
    const p = L.speedAtError('momentum', 0.01);
    expect(L.kineticError(L.momentumFromBeta(k))).toBeCloseTo(0.01, 12);
    expect(L.momentumError(L.momentumFromBeta(p))).toBeCloseTo(0.01, 12);
    expect(k).toBeCloseTo(0.1154, 4);
    expect(p).toBeCloseTo(0.1411, 4);
    within(L.speedAtError('kinetic', 1e-12), Math.sqrt(4e-12 / 3), 1e-9);
  });

  it('gives the everyday errors quoted in the lesson', () => {
    const error = (v: number) => L.kineticError(L.momentumFromBeta(v / L.LIGHT));
    within(error(30), 7.5e-15, 0.01);
    within(error(7667), 4.9e-10, 0.01);
    within(error(192_200), 3.08e-7, 0.01);
  });

  it('has γ ≈ 6930 for a 6.5 TeV proton and 7250 at 6.8 TeV', () => {
    within(L.gammaFromMomentum(L.momentumFromEnergy(6.5e12, L.PROTON_MASS)), 6930, 0.001);
    const x = L.momentumFromEnergy(6.8e12, L.PROTON_MASS);
    within(L.gammaFromMomentum(x), 7247, 0.001);
    within(L.shortOfLight(x), 9.52e-9, 0.002);
  });

  it('accelerates an electron in an old television tube to about 0.3c', () => {
    expect(L.acceleratedSpeed(L.ELECTRON_MASS, 25_000) / L.LIGHT).toBeCloseTo(0.3018, 3);
  });

  it('keeps a constantly pushed particle below c, at Ft/m/√(1 + (Ft/mc)²)', () => {
    const a = 9.80665;
    for (const years of [0.01, 0.5, 1, 5, 100]) {
      const t = years * L.YEAR;
      const { newton, einstein } = L.pushedSpeed(a, t);
      within(einstein, newton / Math.sqrt(1 + (newton / L.LIGHT) ** 2), 1e-12);
      expect(einstein).toBeLessThan(L.LIGHT);
      // Simulated in units c = 1 with time in units of c/a.
      const tau = newton / L.LIGHT;
      const end = rk4(L.pushEquations(1), 0, [0, 0, 0, 0], tau, 2000);
      within(end[1], tau, 1e-12);
      within(L.betaFromMomentum(end[3]), einstein / L.LIGHT, 1e-10);
      const d = L.pushedDistance(a, t);
      within(end[0], (d.newton * a) / L.LIGHT ** 2, 1e-9);
      within(end[2], (d.einstein * a) / L.LIGHT ** 2, 1e-6);
    }
    const early = L.pushedDistance(a, 3600);
    within(early.einstein, early.newton, 1e-6);
  });

  it('adds velocities: c stays c, and slow ones simply add', () => {
    for (const v of [-0.9, 0, 1e-7, 0.5, 0.999]) expect(L.addVelocities(1, v)).toBe(1);
    const u = 1e-5;
    const v = 2e-5;
    within(L.addVelocities(u, v), u + v, 1e-9);
    within(L.velocityExcess(u, v), (u + v) * u * v, 1e-9);
    expect(L.addVelocities(0.75, 0.75)).toBeCloseTo(0.96, 12);
    expect(L.velocityExcess(0.75, 0.75)).toBeCloseTo(0.54, 12);
  });
});

describe('clocks and orbits', () => {
  it('gives the GPS numbers', () => {
    const clock = L.orbitingClock(L.GPS_RADIUS);
    within(clock.speed, 3874, 0.001);
    within(L.microsecondsPerDay(clock.velocity), -7.2, 0.03);
    within(L.microsecondsPerDay(clock.gravity), 45.8, 0.03);
    within(L.microsecondsPerDay(clock.net), 38.6, 0.01);
    within(clock.net, 4.4647e-10, 0.001);
    within(clock.net * L.DAY * L.LIGHT, 11_600, 0.01);
  });

  it('has an orbit whose clocks agree with the ground, and slow clocks below it', () => {
    const r = L.agreeingOrbit();
    within(r, 9.55e6, 0.005);
    expect(Math.abs(L.orbitingClock(r).net)).toBeLessThan(1e-20);
    within(L.microsecondsPerDay(L.orbitingClock(L.EARTH_RADIUS + 4.1e5).net), -24.5, 0.02);
  });

  it('gives Mercury 42.98 arcseconds a century', () => {
    const m = L.MERCURY;
    const turn = L.perihelionAdvance(m.gm, m.a, m.e);
    within(L.arcsecondsPerCentury(turn, m.period), 42.98, 0.001);
    const p = L.orbitInSchwarzschild(m);
    within(p, 1.878e7, 0.001);
    within(L.weakAdvance(p), turn, 1e-9);
    within(L.exactAdvance(p, m.e), turn, 1e-6);
  });

  it('has an exact advance that matches the integrated path, and no bound orbit inside 3 + e', () => {
    for (const [p, e] of [[4, 0.3], [10, 0.5], [100, 0.2]] as const) {
      // Integrate the geodesic equation itself from farthest point to farthest point.
      const P = 2 * p;
      const L2 = P / (1 - (3 + e * e) / P);
      const f = (_t: number, y: ArrayLike<number>, out: number[]) => {
        out[0] = y[1];
        out[1] = 1 / L2 + 3 * y[0] * y[0] - y[0];
      };
      const period = 2 * Math.PI + L.exactAdvance(p, e);
      const end = rk4(f, 0, [(1 - e) / P, 0], period, 8000);
      within(end[0], (1 - e) / P, 1e-7);
      expect(Math.abs(end[1])).toBeLessThan(1e-8);
      const path = L.turningPath(p, e, 1);
      const n = path.length;
      within(Math.hypot(path[n - 2], path[n - 1]), 1 / (1 - e), 1e-12);
      const turned = Math.atan2(path[n - 1], path[n - 2]) - Math.PI;
      const expected = L.exactAdvance(p, e);
      expect(Math.abs(Math.sin((turned - expected) / 2))).toBeLessThan(1e-5);
    }
    expect(L.exactAdvance(3.2, 0.2)).toBe(Infinity);
    expect(L.exactAdvance(3.3, 0.2)).toBeGreaterThan(L.weakAdvance(3.3));
    const fall = L.plungingPath(3, 0.3);
    expect(Math.hypot(fall[fall.length - 2], fall[fall.length - 1])).toBeLessThan(1.2 / 3);
  });

  it('starts the falling path where the ellipse starts', () => {
    const fall = L.plungingPath(2.5, 0.4);
    expect(fall[0]).toBeCloseTo(-1 / 0.6, 10);
    expect(fall[1]).toBeCloseTo(0, 10);
    // A weak field: the same equations give back the ellipse's nearest point.
    let y = [0.8 / 2000, 0];
    const f = (_t: number, s: ArrayLike<number>, out: number[]) => {
      out[0] = s[1];
      out[1] = 1 / 2000 + 3 * s[0] * s[0] - s[0];
    };
    for (let i = 0; i < 1000; i++) y = rk4Step(f, 0, y, Math.PI / 1000);
    within(y[0], 1.2 / 2000, 0.01);
  });
});

describe('too small', () => {
  it('gives the de Broglie wavelengths quoted in textbooks', () => {
    within(L.deBroglie(L.ELECTRON_MASS, L.acceleratedSpeed(L.ELECTRON_MASS, 100)), 0.123e-9, 0.02);
    within(L.deBroglie(0.057, 50), 2.3e-34, 0.02);
    within(L.deBroglie(1.2e-24, 200), 2.8e-12, 0.02);
    within(L.deBroglie(L.NEUTRON_MASS, 2000), 1.98e-10, 0.01);
  });

  it('computes Fresnel integrals', () => {
    const [c, s] = L.fresnel(1);
    expect(c).toBeCloseTo(0.7798934, 6);
    expect(s).toBeCloseTo(0.4382591, 6);
    for (const x of [0.3, 1.2, 1.59, 1.61, 3, 5.5]) {
      const [cx, sx] = L.fresnel(x);
      expect(cx).toBeCloseTo(integrate((t) => Math.cos((Math.PI * t * t) / 2), 0, x, 2000), 8);
      expect(sx).toBeCloseTo(integrate((t) => Math.sin((Math.PI * t * t) / 2), 0, x, 2000), 8);
      expect(L.fresnel(-x)).toEqual([-cx, -sx]);
    }
    expect(L.fresnel(1e15)[0]).toBeCloseTo(0.5, 12);
  });

  it('has far fringes λL/d apart, and two plain bands when λ is negligible', () => {
    const slits = { gap: 2e-6, width: 0.5e-6, screen: 1 };
    const lambda = 1.2e-10;
    const spacing = L.fringeSpacing(lambda, slits);
    expect(spacing).toBeCloseTo(60e-6, 10);
    const at = (x: number) => L.twoSlitIntensity(x, lambda, slits);
    // The far-field formula sinc²(πax/λL) cos²(πdx/λL).
    const far = (x: number) => {
      const b = (Math.PI * slits.width * x) / (lambda * slits.screen);
      return (Math.sin(b) / b) ** 2 * Math.cos((Math.PI * x) / spacing) ** 2;
    };
    for (const f of [0.2, 1, 1.7, 2]) within(at(f * spacing) / at(1e-12), far(f * spacing), 0.02);
    expect(at(spacing / 2) / at(1e-12)).toBeLessThan(0.02);
    // A tennis ball.
    const ball = { gap: 0.8, width: 0.2, screen: 10 };
    const tiny = L.deBroglie(0.057, 50);
    for (const x of [0, 0.25, 0.31, 0.4, 0.49, 0.52, -0.4]) {
      expect(L.twoSlitIntensity(x, tiny, ball)).toBeCloseTo(L.straightLineIntensity(x, ball), 10);
    }
    // 10²⁰-odd times finer than an atom.
    const ratio = 1e-10 / L.fringeSpacing(tiny, ball);
    expect(ratio).toBeGreaterThan(1e20);
  });

  it('scatters arrivals according to the pattern', () => {
    const rng = makeRng(5);
    const draw = L.arrivalSampler((x) => L.straightLineIntensity(x, { gap: 2, width: 1, screen: 1 }), 2);
    let right = 0;
    for (let i = 0; i < 4000; i++) {
      const x = draw(rng.uniform());
      if (x === null) throw new Error('something should land');
      expect(Math.abs(x)).toBeGreaterThan(0.499);
      expect(Math.abs(x)).toBeLessThan(1.501);
      if (x > 0) right++;
    }
    expect(Math.abs(right / 4000 - 0.5)).toBeLessThan(0.03);
  });

  it('lands nothing where the pattern is dark everywhere in view', () => {
    const slits = { gap: 2, width: 1, screen: 1 };
    const draw = L.arrivalSampler((x) => L.straightLineIntensity(x, slits), 0.4);
    const exact = L.straightLineSampler(0.4, slits);
    for (const u of [0, 0.5, 0.999]) {
      expect(draw(u)).toBeNull();
      expect(exact(u)).toBeNull();
    }
    expect(L.straightLineCover(-0.4, 0.4, slits)).toBe(0);
  });

  it('never loses the straight-line bands, however far the screen is zoomed out', () => {
    const rng = makeRng(9);
    for (const p of L.PARTICLES) {
      for (const w of [p.slits.gap / 2, p.slits.gap, 10 * p.slits.gap, 1e6 * p.slits.gap]) {
        const draw = L.straightLineSampler(w, p.slits);
        const covered = w >= p.slits.gap ? 2 * p.slits.width : p.slits.width;
        expect(L.straightLineCover(-w, w, p.slits) / covered).toBeCloseTo(1, 9);
        let right = 0;
        for (let i = 0; i < 2000; i++) {
          const x = draw(rng.uniform());
          if (x === null) throw new Error('something should land');
          expect(Math.abs(x)).toBeLessThanOrEqual(w * (1 + 1e-12));
          expect(L.straightLineIntensity(x * (1 - 1e-12), p.slits) + L.straightLineIntensity(x * (1 + 1e-12), p.slits)).toBeGreaterThan(0);
          if (x > 0) right++;
        }
        expect(Math.abs(right / 2000 - 0.5)).toBeLessThan(0.05);
      }
    }
  });

  it('has particles that fit through their slits, with sensible starting speeds', () => {
    for (const p of L.PARTICLES) {
      expect(p.size).toBeLessThan(p.slits.width);
      expect(p.slits.width).toBeLessThan(p.slits.gap);
      const [lo, hi, start] = p.speeds;
      expect(lo).toBeLessThan(start);
      expect(start).toBeLessThan(hi);
      expect(hi).toBeLessThan(L.LIGHT);
      const lambda = L.deBroglie(p.mass, start);
      expect(L.screenHalfWidth(lambda, p.slits)).toBeGreaterThanOrEqual(p.slits.gap / 2 + p.slits.width);
    }
    const start = (id: string) => {
      const p = L.PARTICLES.find((q) => q.id === id)!;
      return L.fringeSpacing(L.deBroglie(p.mass, p.speeds[2]), p.slits) / p.slits.width;
    };
    expect(start('electron')).toBeGreaterThan(10);
    expect(start('c60')).toBeGreaterThan(1);
    expect(start('cluster')).toBeLessThan(0.1);
    expect(start('ball')).toBeLessThan(1e-25);
  });

  it('spaces oscillator levels by hf, compares them with kT and freezes them out', () => {
    const f = 2358.57e2 * L.LIGHT;
    within(L.oscillatorLevel(3, f) - L.oscillatorLevel(2, f), L.levelSpacing(f), 1e-12);
    within(L.stepsAgainstHeat(f, 300), 11.31, 0.002);
    const iodine = L.OSCILLATORS.find((o) => o.id === 'iodine')!;
    within(L.stepsAgainstHeat(iodine.frequency, 300), 1.029, 0.002);
    expect(L.oscillatorHeatCapacity(f, 300)).toBeLessThan(0.002);
    within(L.oscillatorHeatCapacity(f, 2e5), 1, 0.001);
    expect(L.oscillatorHeatCapacity(440, 300)).toBe(1);
    expect(L.oscillatorHeatCapacity(f, 0.5)).toBe(0);
    // The heat capacity is the slope of the mean energy over the levels.
    const mean = (T: number) => {
      let e = 0;
      for (let n = 0; n < 200; n++) e += L.levelPopulation(n, iodine.frequency, T) * n * L.levelSpacing(iodine.frequency);
      return e;
    };
    within((mean(301) - mean(299)) / 2 / L.BOLTZMANN, L.oscillatorHeatCapacity(iodine.frequency, 300), 1e-4);
    const swing = L.OSCILLATORS.find((o) => o.id === 'swing')!;
    within(L.levelSpacing(swing.frequency), 2.2e-34, 0.02);
    within(swing.energy!, 72, 0.01);
    // A box: doubling the length divides the energies by four.
    within(L.boxLevel(2, L.ELECTRON_MASS, 2e-10), L.boxLevel(1, L.ELECTRON_MASS, 1e-10), 1e-12);
  });

  it('obeys the uncertainty relation', () => {
    for (const b of L.BLURRED) {
      const dx = b.size / 50;
      const dv = L.leastSpeedSpread(b.mass, dx);
      within(dx * b.mass * dv, L.HBAR / 2, 1e-12);
      const t = L.timeToSpread(b.mass, dx, b.size);
      within(L.spreadWidth(b.mass, dx, t), b.size, 1e-12);
    }
    const ball = L.BLURRED.find((b) => b.id === 'ball')!;
    expect(L.timeToSpread(ball.mass, 1e-10, ball.size)).toBeGreaterThan(1e4 * L.AGE_OF_UNIVERSE);
    const electron = L.BLURRED[0];
    expect(L.timeToSpread(electron.mass, electron.size / 2, electron.size)).toBeLessThan(1e-15);
  });
});

describe('the wave packet', () => {
  it('keeps its norm, follows the classical trajectory and stays narrow in a harmonic well', () => {
    const p = L.newPacket({ hbar: 0.05 });
    const start = L.readPacket(p);
    expect(start.norm).toBeCloseTo(1, 12);
    expect(start.mean).toBeCloseTo(1, 10);
    within(start.width, Math.sqrt(0.025), 1e-9);
    const steps = Math.round((4 * 2 * Math.PI) / p.dt);
    let worst = 0;
    let widest = 0;
    for (let i = 0; i < steps; i++) {
      L.stepPacket(p);
      if (i % 20 === 0) {
        const r = L.readPacket(p);
        worst = Math.max(worst, Math.abs(r.mean - Math.cos(p.t)));
        widest = Math.max(widest, r.width);
        expect(Math.abs(r.norm - 1)).toBeLessThan(1e-8);
        expect(r.meanForce).toBeCloseTo(r.forceAtMean, 8);
      }
    }
    expect(worst).toBeLessThan(1e-3);
    expect(widest).toBeLessThan(start.width * 1.001);
  });

  it('breathes without leaving the classical path when squeezed', () => {
    const p = L.newPacket({ hbar: 0.1, squeeze: 0.6 });
    const ground = Math.sqrt(0.05);
    let lo = Infinity;
    let hi = 0;
    for (let i = 0; i < 1200; i++) {
      L.stepPacket(p);
      const r = L.readPacket(p);
      lo = Math.min(lo, r.width);
      hi = Math.max(hi, r.width);
      expect(Math.abs(r.mean - Math.cos(p.t))).toBeLessThan(1e-3);
    }
    within(lo, 0.6 * ground, 0.01);
    within(hi, ground / 0.6, 0.01);
  });

  it('obeys Ehrenfest in any well: the mean accelerates with the mean force', () => {
    const p = L.newPacket({ hbar: 0.2, beta: 0.5 });
    const xs: number[] = [];
    const fs_: number[] = [];
    for (let i = 0; i < 400; i++) {
      const r = L.readPacket(p);
      xs.push(r.mean);
      fs_.push(r.meanForce);
      L.stepPacket(p);
    }
    for (let i = 50; i < 350; i += 25) {
      const acceleration = (xs[i + 1] - 2 * xs[i] + xs[i - 1]) / p.dt ** 2;
      expect(acceleration).toBeCloseTo(fs_[i], 3);
    }
  });

  it('approaches Newton in an anharmonic well as the particle gets heavier', () => {
    const gap = (hbar: number) => {
      const p = L.newPacket({ hbar, beta: 0.5 });
      const q = [1];
      const v = [0];
      let worst = 0;
      for (let i = 0; i < 1800; i++) {
        L.stepPacket(p);
        L.stepClassical(q, v, 0.5, p.dt);
        worst = Math.max(worst, Math.abs(L.readPacket(p).mean - q[0]));
      }
      return worst;
    };
    const light = gap(0.25);
    const heavy = gap(0.01);
    expect(light).toBeGreaterThan(0.25);
    expect(heavy).toBeLessThan(0.05);
  });

  it('gives the trap its ħ', () => {
    within(L.trapHbar(1), 1.011, 0.002);
    within(L.trapHbar(100), 0.01011, 0.002);
  });
});

describe('the map', () => {
  it('has a consistent, sourced catalogue', () => {
    const slugs = new Set(MECHANICS_PAGES.map((p) => p.slug));
    expect(new Set(L.CATALOGUE.map((e) => e.id)).size).toBe(L.CATALOGUE.length);
    for (const e of L.CATALOGUE) {
      expect(e.mass).toBeGreaterThan(0);
      expect(e.length).toBeGreaterThan(0);
      expect(e.speed).toBeGreaterThan(0);
      expect(e.speed).toBeLessThan(L.LIGHT);
      const numbers = L.mapNumbers(e);
      for (const v of Object.values(numbers)) expect(v).toBeGreaterThan(0);
      expect(numbers.compact).toBeLessThan(0.5);
      expect({ id: e.id, ...L.classify(numbers, L.DEFAULT_TOLERANCE) }).toEqual({
        id: e.id,
        regime: e.regime,
        strongGravity: e.strongGravity,
      });
      for (const text of [e.name, e.why, e.lengthOf, e.speedOf, e.gravityOf, e.sourceName]) expect(text.length).toBeGreaterThan(3);
      expect(e.source).toMatch(/^https:\/\//);
      expect(e.lessons.length).toBeGreaterThan(0);
      for (const slug of e.lessons) expect(slugs.has(slug), slug).toBe(true);
    }
    const all = new Set(L.CATALOGUE.map((e) => e.regime));
    expect(all.size).toBe(4);
  });

  it('agrees with the figures quoted in the texts', () => {
    const of = (id: string) => L.mapNumbers(L.CATALOGUE.find((e) => e.id === id)!);
    within(of('hydrogen').small, 1, 1e-4);
    within(of('hydrogen').fast, 4e-5, 0.02);
    within(of('s2').beta, 0.0255, 0.01);
    within(of('surface').compact, 0.248, 0.02);
    within(of('pulsar').beta, 1 / 6, 0.1);
    within(1 / of('parker').beta, 1560, 0.01);
    within(of('mercury').compact, 2.55e-8, 0.01);
    within(of('cluster').small, 2.9e-7, 0.01);
    expect(1 / of('bacterium').small).toBeGreaterThan(1e8);
    expect(of('cricket').fast).toBeLessThan(1e-13);
    expect(of('car').fast).toBeLessThan(1e-14);
  });

  it('draws boundaries where the numbers pass the tolerance', () => {
    const m = L.ELECTRON_MASS;
    const b = L.quantumBoundary(m, 1e-9, 1e-2);
    const n = L.mapNumbers({ mass: m, speed: b * L.LIGHT, length: 1e-9, gm: 1, distance: 1 });
    within(n.small, 1e-2, 1e-9);
    // Tightening the tolerance shrinks the classical region from both sides.
    expect(L.quantumBoundary(m, 1e-9, 1e-3)).toBeGreaterThan(b);
    expect(L.speedAtError('kinetic', 1e-6)).toBeLessThan(L.speedAtError('kinetic', 1e-2));
    within(L.lumpMass(2), 8000, 1e-12);
    within(L.lumpCompactness(L.EARTH_RADIUS), 1.26e-10, 0.02);
  });

  it('links only to lessons and module pages that exist', () => {
    const slugs = new Set(MECHANICS_PAGES.map((p) => p.slug));
    const exists = (route: string) => fs.existsSync(path.resolve(__dirname, '../../app', `.${route}`, 'page.tsx'));
    for (const idea of [...L.GAVE_WAY, ...L.SURVIVED]) {
      expect(slugs.has(idea.lesson), idea.lesson).toBe(true);
      expect(exists(idea.elsewhere.route), idea.elsewhere.route).toBe(true);
      expect(idea.idea && idea.fate && idea.elsewhere.name).toBeTruthy();
    }
    for (const q of L.OPEN) {
      expect(slugs.has(q.lesson), q.lesson).toBe(true);
      if (q.elsewhere) expect(exists(q.elsewhere.route), q.elsewhere.route).toBe(true);
      expect(q.source).toMatch(/^https:\/\//);
      expect(q.text.length).toBeGreaterThan(40);
    }
  });
});
