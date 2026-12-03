import { describe, expect, it, vi } from 'vitest';
import {
  WALLS,
  createGas,
  gasEnergy,
  hardDiscCompressibility,
  kineticEnergy,
  packingFraction,
  resetCounters,
  stepGas,
  temperatureOf,
  thermalise,
} from '@/lib/thermo/gas';
import { ATM, C_LIGHT, DALTON, H_PLANCK, K_B, N_A, R_GAS, ZERO_C } from '@/lib/thermo/constants';

vi.setConfig({ testTimeout: 30_000 });

const box = { n: 200, width: 1, height: 1, radius: 0.008, temperature: 1 };

describe('constants', () => {
  it('have the defined and derived values', () => {
    expect(R_GAS).toBeCloseTo(8.314462618, 8);
    expect(DALTON * N_A).toBeCloseTo(1e-3, 8);
    // A mole of ideal gas at 0 °C and one atmosphere fills 22.414 litres.
    expect((R_GAS * ZERO_C) / ATM).toBeCloseTo(0.022414, 6);
    // Stefan–Boltzmann constant.
    expect((2 * Math.PI ** 5 * K_B ** 4) / (15 * H_PLANCK ** 3 * C_LIGHT ** 2)).toBeCloseTo(5.670374e-8, 13);
  });
});

describe('the hard-disc gas', () => {
  it('starts at the requested temperature, at rest, inside the box and without overlaps', () => {
    const gas = createGas({ ...box, temperature: 2.5 });
    expect(temperatureOf(gas)).toBeCloseTo(2.5, 12);
    expect(gas.vx.reduce((a, b) => a + b, 0)).toBeCloseTo(0, 10);
    for (let i = 0; i < gas.n; i++) {
      expect(gas.x[i]).toBeGreaterThan(gas.r[i]);
      expect(gas.y[i]).toBeLessThan(1 - gas.r[i]);
      for (let j = 0; j < i; j++) expect(Math.hypot(gas.x[i] - gas.x[j], gas.y[i] - gas.y[j])).toBeGreaterThan(2 * box.radius);
    }
    thermalise(gas, 4);
    expect(temperatureOf(gas)).toBeCloseTo(4, 12);
  });

  it('conserves energy to rounding over many thousands of collisions, and nobody escapes', () => {
    const gas = createGas(box);
    const e = kineticEnergy(gas);
    stepGas(gas, 8);
    expect(gas.collisions).toBeGreaterThan(2000);
    expect(kineticEnergy(gas) / e).toBeCloseTo(1, 10);
    for (let i = 0; i < gas.n; i++) {
      expect(gas.x[i]).toBeGreaterThan(0);
      expect(gas.x[i]).toBeLessThan(1);
      expect(gas.y[i]).toBeGreaterThan(0);
      expect(gas.y[i]).toBeLessThan(1);
    }
  });

  it('conserves momentum in a collision of unequal discs', () => {
    const gas = createGas({ n: 2, width: 1, height: 1, radius: 0.05, temperature: 1 });
    gas.m[1] = 3;
    gas.x.set([0.3, 0.5]);
    gas.y.set([0.5, 0.53]);
    gas.vx.set([1, 0]);
    gas.vy.set([0, 0]);
    const e = kineticEnergy(gas);
    stepGas(gas, 0.2);
    expect(gas.collisions).toBe(1);
    expect(gas.vx[0] + 3 * gas.vx[1]).toBeCloseTo(1, 12);
    expect(gas.vy[0] + 3 * gas.vy[1]).toBeCloseTo(0, 12);
    expect(kineticEnergy(gas)).toBeCloseTo(e, 12);
  });

  it('presses on every wall as hard as the hard-disc equation of state says', () => {
    const gas = createGas(box);
    stepGas(gas, 1);
    resetCounters(gas);
    stepGas(gas, 25);
    // The discs' centres have the box less a radius on each side to move in.
    const side = 1 - 2 * box.radius;
    const predicted = (gas.n * hardDiscCompressibility(packingFraction(gas) / (side * side))) / (side * side);
    const measured = WALLS.reduce((s, w) => s + gas.impulse[w], 0) / 25 / (4 * side);
    expect(Math.abs(measured / predicted - 1)).toBeLessThan(0.03);
  });

  it('turns equal speeds into the Maxwell distribution', () => {
    const gas = createGas({ ...box, equalSpeeds: true });
    let second = 0;
    let fourth = 0;
    stepGas(gas, 2);
    for (let k = 0; k < 60; k++) {
      stepGas(gas, 0.15);
      for (let i = 0; i < gas.n; i++) {
        const v2 = gas.vx[i] ** 2 + gas.vy[i] ** 2;
        second += v2;
        fourth += v2 * v2;
      }
    }
    const count = 60 * gas.n;
    // In the plane ⟨v⁴⟩ = 2⟨v²⟩²; equal speeds would give 1.
    expect(fourth / count / (second / count) ** 2).toBeGreaterThan(1.9);
    expect(fourth / count / (second / count) ** 2).toBeLessThan(2.1);
  });

  it('shares energy equally between light and heavy discs', () => {
    const gas = createGas(box);
    for (let i = 0; i < gas.n; i += 2) {
      gas.m[i] = 8;
      gas.kind[i] = 1;
    }
    const e = kineticEnergy(gas);
    stepGas(gas, 4);
    let heavy = 0;
    for (let k = 0; k < 60; k++) {
      stepGas(gas, 0.1);
      heavy += kineticEnergy(gas, (i) => gas.kind[i] === 1) / 60;
    }
    expect(Math.abs((2 * heavy) / e - 1)).toBeLessThan(0.08);
  });
});

describe('walls', () => {
  it('that are heat baths bring the gas to their temperature, and the books balance', () => {
    const gas = createGas({ ...box, temperature: 0.4 });
    gas.bath = { left: 2, right: 2, bottom: 2, top: 2 };
    const start = kineticEnergy(gas);
    stepGas(gas, 6);
    expect(kineticEnergy(gas) - start).toBeCloseTo(WALLS.reduce((s, w) => s + gas.heat[w], 0), 8);
    let mean = 0;
    for (let k = 0; k < 80; k++) {
      stepGas(gas, 0.1);
      mean += temperatureOf(gas) / 80;
    }
    expect(Math.abs(mean / 2 - 1)).toBeLessThan(0.05);
  });

  it('carry heat from the hot side to the cold side', () => {
    const gas = createGas(box);
    gas.bath = { left: 2, right: 0.5 };
    stepGas(gas, 5);
    resetCounters(gas);
    stepGas(gas, 20);
    expect(gas.heat.left).toBeGreaterThan(0);
    expect(gas.heat.right).toBeLessThan(0);
    expect(Math.abs(gas.heat.left + gas.heat.right)).toBeLessThan(0.2 * gas.heat.left);
  });

  it('a slow piston compresses adiabatically: T·A constant in the plane, and work equals the energy gained', () => {
    const gas = createGas({ ...box, n: 150, radius: 0.004, width: 1.6 });
    const e = kineticEnergy(gas);
    gas.piston.v = -0.06;
    stepGas(gas, 0.8 / 0.06);
    expect(gas.width).toBeCloseTo(0.8, 8);
    expect(kineticEnergy(gas) - e).toBeCloseTo(-gas.work, 8);
    // A small correction for the discs' own area.
    expect(Math.abs(kineticEnergy(gas) / e / 2 - 1)).toBeLessThan(0.09);
  });

  it('a free piston settles where the pressures balance, and energy is accounted for', () => {
    const gas = createGas({ ...box, radius: 0.004 });
    gas.piston = { v: 0, mass: 60, force: -120, drag: 30, min: 0.2, max: 6 };
    const total = () => gasEnergy(gas) + 0.5 * 60 * gas.piston.v ** 2 + 120 * gas.width + gas.dissipated;
    const e = total();
    stepGas(gas, 12);
    expect(Math.abs(total() / e - 1)).toBeLessThan(1e-3);
    let width = 0;
    for (let k = 0; k < 60; k++) {
      stepGas(gas, 0.1);
      width += gas.width / 60;
    }
    const pressure = (gas.n * temperatureOf(gas)) / width;
    expect(Math.abs(pressure / 120 - 1)).toBeLessThan(0.12);
  });

  it('gravity keeps the total energy and makes the bottom of the box denser', () => {
    const gas = createGas({ ...box, height: 2 });
    gas.gravity = 2;
    const e = gasEnergy(gas);
    stepGas(gas, 10);
    expect(Math.abs(gasEnergy(gas) / e - 1)).toBeLessThan(1e-2);
    let low = 0;
    for (let i = 0; i < gas.n; i++) if (gas.y[i] < 1) low++;
    expect(low).toBeGreaterThan(0.65 * gas.n);
  });
});

describe('a partition', () => {
  it('holds the gas back while shut, and lets it fill the box once open', () => {
    const gas = createGas({ ...box, n: 100, within: [0, 0.5] });
    gas.partition = { x: 0.5, gapFrom: 0, gapTo: 0 };
    stepGas(gas, 4);
    for (let i = 0; i < gas.n; i++) expect(gas.x[i]).toBeLessThan(0.5);
    gas.partition = { x: 0.5, gapFrom: 0.4, gapTo: 0.6 };
    const e = kineticEnergy(gas);
    stepGas(gas, 12);
    let right = 0;
    for (let i = 0; i < gas.n; i++) if (gas.x[i] > 0.5) right++;
    expect(right).toBeGreaterThan(30);
    expect(right).toBeLessThan(70);
    expect(kineticEnergy(gas) / e).toBeCloseTo(1, 9);
  });

  it('with a one-way guard gathers the gas on one side', () => {
    const gas = createGas({ ...box, n: 100 });
    gas.partition = { x: 0.5, gapFrom: 0.35, gapTo: 0.65, guard: (_, direction) => direction === 1 };
    stepGas(gas, 12);
    let right = 0;
    for (let i = 0; i < gas.n; i++) if (gas.x[i] > 0.5) right++;
    expect(right).toBeGreaterThan(90);
  });
});
