import { describe, expect, it, vi } from 'vitest';
import { integrate } from '@/lib/mechanics/numerics';
import { ATM, ZERO_C } from '@/lib/thermo/constants';
import { createGas, kineticEnergy, stepGas, temperatureOf, type Gas } from '@/lib/thermo/gas';
import {
  REAL_GASES,
  RunningMean,
  SCATTER_WINDOW,
  WALL_THICKNESS,
  WallGauge,
  addHeat,
  advancePressureRun,
  boltzmannH,
  collisionRate,
  componentDensity,
  createContactRig,
  createPressureRun,
  crowding,
  equilibriumH,
  escapeSpeed,
  forceScatter,
  fractionFaster,
  hardDiscPressure,
  histogram,
  idealPressure,
  joinBodies,
  logFractionFaster,
  meanFreePath,
  molarVolume,
  oneDiscForce,
  realGas,
  removeWall,
  rmsSpeed,
  separateBodies,
  setStart,
  sharedTemperature,
  soundSpeed,
  speedDensity2D,
  speedDensity3D,
  speedSpread,
  speeds2D,
  speeds3D,
  speedsOf,
  stepContact,
  thermalSquare,
  wallFlux,
  wallLength,
  type Start,
} from '@/lib/thermo/kinetic';

vi.setConfig({ testTimeout: 30_000 });

const pressureOf = (n: number, width: number, temperature: number, radius: number, seed: number, measure = 18) => {
  const run = createPressureRun({ n, width, temperature, radius, seed }, 1.5, measure);
  while (!advancePressureRun(run));
  return run.gauge.all;
};

describe('running mean', () => {
  it('has the mean and the error of independent samples', () => {
    const m = new RunningMean();
    const { rng } = createGas({ n: 1, width: 1, height: 1, radius: 0.01, temperature: 1, seed: 9 });
    expect(m.mean).toBeNaN();
    expect(m.error).toBeNaN();
    for (let i = 0; i < 20_000; i++) m.add(3 + 2 * rng.gaussian());
    expect(Math.abs(m.mean - 3)).toBeLessThan(0.06);
    expect(m.deviation).toBeGreaterThan(1.95);
    expect(m.deviation).toBeLessThan(2.05);
    expect(Math.abs(m.error / (2 / Math.sqrt(20_000)) - 1)).toBeLessThan(0.3);
  });
});

describe('pressure', () => {
  it.each([
    [100, 1, 1, 0.006],
    [200, 1, 2, 0.012],
    [250, 1, 1, 0.0154],
  ])('of %i discs in width %f at T = %f, radius %f is the hard-disc prediction to 3%%', (n, width, temperature, radius) => {
    const measured = pressureOf(n, width, temperature, radius, 4);
    expect(Math.abs(measured.mean / hardDiscPressure(n, temperature, width, 1, radius) - 1)).toBeLessThan(0.03);
    expect(measured.error / measured.mean).toBeLessThan(0.02);
  });

  it('stays within 4% at the fattest, narrowest setting the demo allows, where the ideal law is far out', () => {
    const radius = Math.sqrt((0.3 * 0.5) / (Math.PI * 200));
    const measured = pressureOf(200, 0.5, 1, radius, 4, 12);
    expect(Math.abs(measured.mean / hardDiscPressure(200, 1, 0.5, 1, radius) - 1)).toBeLessThan(0.04);
    expect(measured.mean / idealPressure(200, 1, 0.5, 1)).toBeGreaterThan(1.8);
  });

  it('is the same on all four walls, and does not depend on the mass at a given temperature', () => {
    const results = [1, 6].map((mass) => {
      const gas = createGas({ n: 120, width: 1.4, height: 1, radius: 0.008, temperature: 1, mass, seed: 2 });
      stepGas(gas, 2 * Math.sqrt(mass));
      const gauge = new WallGauge(gas);
      for (let k = 0; k < 220; k++) {
        stepGas(gas, 0.08 * Math.sqrt(mass));
        gauge.sample();
      }
      for (const m of Object.values(gauge.walls)) expect(Math.abs(m.mean / gauge.all.mean - 1)).toBeLessThan(0.06);
      return gauge.all.mean;
    });
    expect(Math.abs(results[0] / results[1] - 1)).toBeLessThan(0.04);
  });

  it('reduces to the ideal law for points, for one disc, and in proportion', () => {
    expect(hardDiscPressure(100, 2, 2, 1, 0)).toBeCloseTo(idealPressure(100, 2, 2, 1), 12);
    expect(crowding(1, 1, 1, 0.03)).toBe(1);
    expect(crowding(0, 1, 1, 0.03)).toBe(1);
    expect(idealPressure(10, 1, 2, 1) * 2).toBeCloseTo(idealPressure(10, 1, 1, 1), 12);
    for (const n of [2, 10, 80, 300]) {
      for (const width of [0.5, 1, 2]) {
        const r = Math.min(0.03, Math.sqrt((0.3 * 0.5) / (Math.PI * n)));
        const z = crowding(n, width, 1, r);
        expect(z).toBeGreaterThan(1);
        expect(z).toBeLessThan(3);
      }
    }
  });

  it('scatters as 1/√N, and as much as random arrivals should', () => {
    const measured = [4, 16, 64, 256].map((n) => {
      const gas = createGas({ n, width: 1, height: 1, radius: 0.01, temperature: 1, seed: 5 });
      gas.bath = { left: 1, bottom: 1, top: 1 };
      const window = SCATTER_WINDOW * (1 - 2 * gas.r[0]);
      stepGas(gas, 1);
      const m = new RunningMean();
      let last = gas.impulse.right;
      for (let k = 0; k < (n < 20 ? 500 : n < 100 ? 300 : 120); k++) {
        stepGas(gas, window);
        m.add(gas.impulse.right - last);
        last = gas.impulse.right;
      }
      return m.deviation / m.mean;
    });
    [4, 16, 64, 256].forEach((n, i) => {
      expect(Math.abs(measured[i] / forceScatter(n, crowding(n, 1, 1, 0.01)) - 1)).toBeLessThan(0.25);
      if (i > 0) expect(Math.abs((2 * measured[i]) / measured[i - 1] - 1)).toBeLessThan(0.25);
    });
  });

  it('follows from one disc: 2mv at a time, v/2L times a second', () => {
    const gas = createGas({ n: 1, width: 1.2, height: 1, radius: 0.01, temperature: 1 });
    gas.vx[0] = 0.7;
    gas.vy[0] = 0;
    gas.m[0] = 3;
    const L = wallLength(gas, 'top');
    const t = (40 * 2 * L) / 0.7;
    stepGas(gas, t);
    const f = oneDiscForce(3, 0.7, L);
    expect(f.kick).toBeCloseTo(4.2, 12);
    expect(f.force).toBeCloseTo((3 * 0.49) / L, 12);
    expect(gas.impulse.right / (f.force * t)).toBeCloseTo(1, 1);
  });
});

describe('Maxwell’s distributions', () => {
  const s2 = 1.7;
  const average = (density: (v: number, s: number) => number, f: (v: number) => number) =>
    integrate((v) => density(v, s2) * f(v), 0, 14 * Math.sqrt(s2), 2000);

  it.each([
    ['2D', speedDensity2D, speeds2D],
    ['3D', speedDensity3D, speeds3D],
  ] as const)('%s: normalised, with its three speeds', (_, density, speeds) => {
    const s = speeds(s2);
    expect(average(density, () => 1)).toBeCloseTo(1, 8);
    expect(average(density, (v) => v)).toBeCloseTo(s.mean, 8);
    expect(Math.sqrt(average(density, (v) => v * v))).toBeCloseTo(s.rms, 8);
    expect(density(s.mostLikely, s2)).toBeGreaterThan(density(s.mostLikely * 1.01, s2));
    expect(density(s.mostLikely, s2)).toBeGreaterThan(density(s.mostLikely * 0.99, s2));
    expect(density(0, s2)).toBe(0);
  });

  it('one component is a normalised Gaussian of variance kT/m', () => {
    expect(integrate((v) => componentDensity(v, s2), -20, 20, 2000)).toBeCloseTo(1, 8);
    expect(integrate((v) => v * v * componentDensity(v, s2), -20, 20, 2000)).toBeCloseTo(s2, 8);
  });

  it('the tail is the integral of the density, and its logarithm survives far out', () => {
    for (const v of [0.3, 1, 2.5, 5]) {
      expect(fractionFaster(v, s2)).toBeCloseTo(integrate((u) => speedDensity3D(u, s2), v, v + 25, 4000), 6);
    }
    expect(fractionFaster(0, s2)).toBe(1);
    const x = 60;
    const asymptotic = (-x * x + Math.log((2 * x) / Math.sqrt(Math.PI) + 1 / (x * Math.sqrt(Math.PI)))) * Math.LOG10E;
    expect(logFractionFaster(x * Math.sqrt(2 * s2), s2)).toBeCloseTo(asymptotic, 4);
  });

  it('histogram keeps every value', () => {
    const h = histogram([-9, 0.1, 0.9, 1, 99], 5, 0, 2, 2);
    expect([...h]).toEqual([3, 2]);
  });
});

describe('relaxation', () => {
  const starts: Start[] = ['equal', 'two', 'right', 'one'];
  it.each(starts)('from "%s" ends in Maxwell’s distribution, and H falls', (start) => {
    const n = 200;
    const gas = createGas({ n, width: 1, height: 1, radius: 0.01, temperature: 2, seed: 8 });
    setStart(gas, start, 2);
    expect(kineticEnergy(gas)).toBeCloseTo(2 * n, 8);
    const before = boltzmannH(gas, 2);
    expect(Math.abs(speedSpread(gas) - 2)).toBeGreaterThan(0.3);
    const { ideal, expected } = equilibriumH(n);
    expect(before).toBeGreaterThan(expected + 0.5);
    // With exactly equal directions the discs need a wall before they can meet.
    stepGas(gas, 4);
    let spread = 0;
    let h = 0;
    for (let k = 0; k < 40; k++) {
      stepGas(gas, 0.1);
      spread += speedSpread(gas) / 40;
      h += boltzmannH(gas, 2) / 40;
    }
    expect(spread).toBeGreaterThan(1.88);
    expect(spread).toBeLessThan(2.1);
    expect(h).toBeGreaterThan(ideal);
    expect(Math.abs(h - expected)).toBeLessThan(0.05);
  });

  it('copes with odd, small and single crowds', () => {
    for (const n of [1, 2, 3, 21]) {
      for (const start of starts) {
        const gas = createGas({ n, width: 1, height: 1, radius: 0.01, temperature: 1 });
        setStart(gas, start, 1);
        expect(kineticEnergy(gas)).toBeCloseTo(n, 10);
        expect(Number.isFinite(boltzmannH(gas, 1))).toBe(true);
      }
    }
  });

  it('Maxwell’s distribution has H close to −1, and few discs raise it', () => {
    expect(equilibriumH(300).ideal).toBeCloseTo(-1.015, 3);
    expect(equilibriumH(20).expected).toBeGreaterThan(equilibriumH(300).expected + 0.2);
    expect(equilibriumH(3000).expected - equilibriumH(3000).ideal).toBeLessThan(0.02);
  });

  it('one disc followed for long enough has the crowd’s distribution', () => {
    const gas = createGas({ n: 60, width: 1, height: 1, radius: 0.015, temperature: 1, seed: 3, equalSpeeds: true });
    stepGas(gas, 1);
    let second = 0;
    let fourth = 0;
    for (let k = 0; k < 6000; k++) {
      stepGas(gas, 0.04);
      const v2 = gas.vx[0] ** 2 + gas.vy[0] ** 2;
      second += v2 / 6000;
      fourth += (v2 * v2) / 6000;
    }
    expect(Math.abs(second / 2 - 1)).toBeLessThan(0.12);
    expect(Math.abs(fourth / second ** 2 - 2)).toBeLessThan(0.25);
    expect(speedsOf(gas)).toHaveLength(60);
  });
});

describe('two bodies in contact', () => {
  const light = { n: 80, mass: 1, radius: 0.011, temperature: 2, width: 0.8 };
  const heavy = { n: 50, mass: 9, radius: 0.016, temperature: 0.4, width: 0.8 };
  const temperature = (gas: Gas, kind: number) => temperatureOf(gas, (i) => gas.kind[i] === kind);
  const average = (rig: ReturnType<typeof createContactRig>, time: number) => {
    const steps = Math.round(time / 0.1);
    const sums = { a: 0, b: 0, va: 0, vb: 0 };
    for (let k = 0; k < steps; k++) {
      stepContact(rig, 0.1);
      sums.a += temperature(rig.gas, 0) / steps;
      sums.b += temperature(rig.gas, 1) / steps;
      sums.va += rmsSpeed(rig.gas, (i) => rig.gas.kind[i] === 0) / steps;
      sums.vb += rmsSpeed(rig.gas, (i) => rig.gas.kind[i] === 1) / steps;
    }
    return sums;
  };

  it('settle at the energy-weighted mean temperature, with energy conserved to 1e-9, whatever their masses', () => {
    const rig = createContactRig(light, heavy, 'conducting', 6);
    const expected = sharedTemperature(light.n, light.temperature, heavy.n, heavy.temperature);
    const energy = kineticEnergy(rig.gas);
    expect(energy / rig.gas.n).toBeCloseTo(expected, 10);
    stepContact(rig, 20);
    const { a, b, va, vb } = average(rig, 32);
    expect(Math.abs(kineticEnergy(rig.gas) / energy - 1)).toBeLessThan(1e-9);
    expect(Math.abs(a / expected - 1)).toBeLessThan(0.06);
    expect(Math.abs(b / expected - 1)).toBeLessThan(0.08);
    // Same temperature, very different speeds: the square root of the mass ratio.
    expect(Math.abs(va / vb / 3 - 1)).toBeLessThan(0.06);
    for (let i = 0; i < light.n; i++) expect(rig.gas.x[i]).toBeLessThan((rig.from + rig.to) / 2 + 0.01);
    for (let i = light.n; i < light.n + heavy.n; i++) expect(rig.gas.x[i]).toBeGreaterThan((rig.from + rig.to) / 2 - 0.01);
  });

  it('do nothing to each other through an insulating jacket', () => {
    const rig = createContactRig(light, heavy, 'insulated', 6);
    stepContact(rig, 5);
    expect(temperature(rig.gas, 0)).toBeCloseTo(light.temperature, 9);
    expect(temperature(rig.gas, 1)).toBeCloseTo(heavy.temperature, 9);
    for (let i = 0; i < light.n; i++) expect(rig.gas.x[i]).toBeLessThan(light.width);
  });

  it('mix when the wall is pulled out, to the same temperature', () => {
    const rig = createContactRig(light, heavy, 'insulated', 6);
    removeWall(rig);
    const energy = kineticEnergy(rig.gas);
    const expected = sharedTemperature(light.n, light.temperature, heavy.n, heavy.temperature);
    expect(energy / rig.gas.n).toBeCloseTo(expected, 10);
    stepContact(rig, 6);
    const { a, b } = average(rig, 20);
    expect(Math.abs(kineticEnergy(rig.gas) / energy - 1)).toBeLessThan(1e-9);
    expect(Math.abs(a / expected - 1)).toBeLessThan(0.06);
    expect(Math.abs(b / expected - 1)).toBeLessThan(0.08);
  });

  it('can be joined and separated without changing either, and a bath on an end wall holds its body', () => {
    const a = createGas({ n: 60, width: 0.8, height: 1, radius: 0.012, temperature: 1, seed: 1 });
    const b = createGas({ n: 60, width: 0.8, height: 1, radius: 0.012, temperature: 0.3, seed: 2 });
    const rig = joinBodies(a, b, 'conducting', 2);
    expect(rig.gas.width).toBeCloseTo(1.6 + WALL_THICKNESS, 12);
    separateBodies(rig, a, b);
    expect(temperatureOf(a)).toBeCloseTo(1, 12);
    expect(temperatureOf(b)).toBeCloseTo(0.3, 12);
    a.bath = { left: 1.5, right: 1.5, top: 1.5, bottom: 1.5 };
    const held = joinBodies(a, b, 'conducting', 2);
    expect(held.gas.bath.left).toBe(1.5);
    expect(held.gas.bath.right).toBeUndefined();
    stepContact(held, 30);
    const sums = average(held, 20);
    expect(Math.abs(sums.b / 1.5 - 1)).toBeLessThan(0.2);
    separateBodies(held, a, b);
    for (let i = 0; i < b.n; i++) expect(b.x[i]).toBeGreaterThanOrEqual(b.r[i] - 1e-9);
  });

  it('the same heat warms a thimbleful more than a bucketful', () => {
    const thimble = createGas({ n: 10, width: 0.4, height: 0.4, radius: 0.01, temperature: 1 });
    const bucket = createGas({ n: 250, width: 2, height: 1, radius: 0.01, temperature: 1 });
    addHeat(thimble, 20);
    addHeat(bucket, 20);
    expect(temperatureOf(thimble)).toBeCloseTo(3, 10);
    expect(temperatureOf(bucket)).toBeCloseTo(1.08, 10);
    addHeat(thimble, -1e9);
    expect(temperatureOf(thimble)).toBe(0);
  });
});

describe('real gases', () => {
  const at = (id: string, t: number) => speeds3D(thermalSquare(t, realGas(id).mass));
  it('have the textbook speeds', () => {
    expect(Math.abs(at('n2', 300).rms / 517 - 1)).toBeLessThan(0.01);
    expect(Math.abs(at('he', 300).rms / 1370 - 1)).toBeLessThan(0.01);
    // The speed of sound in nitrogen at 300 K is about 353 m/s, and in argon about 323 m/s.
    expect(Math.abs(soundSpeed(realGas('n2'), 300) / 353 - 1)).toBeLessThan(0.01);
    expect(Math.abs(soundSpeed(realGas('ar'), 300) / 323 - 1)).toBeLessThan(0.01);
    for (const gas of REAL_GASES) expect(soundSpeed(gas, 300)).toBeLessThan(at(gas.id, 300).rms);
  });

  it('have the mean free path of air, its collisions and its patter on a wall', () => {
    expect(Math.abs(meanFreePath(293, ATM, 0.37e-9) / 68e-9 - 1)).toBeLessThan(0.1);
    expect(collisionRate(realGas('n2'), 293)).toBeGreaterThan(6e9);
    expect(collisionRate(realGas('n2'), 293)).toBeLessThan(8e9);
    // Per square centimetre per second.
    expect(wallFlux(realGas('n2'), 293) * 1e-4).toBeGreaterThan(2.8e23);
    expect(wallFlux(realGas('n2'), 293) * 1e-4).toBeLessThan(3.0e23);
    expect(molarVolume(ZERO_C)).toBeCloseTo(0.022414, 6);
  });

  it('escape, or do not', () => {
    expect(escapeSpeed(0)).toBeGreaterThan(11_150);
    expect(escapeSpeed(0)).toBeLessThan(11_220);
    const tail = (id: string, t: number) => logFractionFaster(escapeSpeed(500e3), thermalSquare(t, realGas(id).mass));
    expect(tail('h2', 1000)).toBeGreaterThan(-6);
    expect(tail('he', 1000)).toBeLessThan(-9);
    expect(tail('n2', 1000)).toBeLessThan(-80);
    expect(tail('he', 1500)).toBeGreaterThan(tail('he', 1000));
    expect(tail('xe', 200)).toBeGreaterThan(-1e5);
  });
});
