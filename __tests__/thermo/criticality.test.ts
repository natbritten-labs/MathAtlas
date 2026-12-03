import { describe, expect, it, vi } from 'vitest';
import { makeRng } from '@/lib/mechanics/numerics';
import {
  ISING_TC,
  correlation,
  correlationLength,
  createLattice,
  energy,
  magnetisation,
  onsagerEnergy,
  powerLaw,
  sweep,
  wolffSettle,
  wolffSteps,
  yangMagnetisation,
} from '@/lib/thermo/ising';
import {
  Averages,
  CRITICAL_AMPLITUDE,
  CUBIC_TC,
  EXPONENTS,
  TRIANGULAR_TC,
  agreement,
  coarsen,
  collapseGap,
  exactCorrelation,
  fillColours,
  guggenheim,
  latticeGasEnergy,
  lengthFromLines,
  lineCorrelation,
  pottsOrder,
  pottsStep,
  pottsTc,
  radialAverage,
  rescale,
  scalingRelations,
  scatteredAt,
  structureFactor,
  torusCorrelation,
  triangularLattice,
  triangularMagnetisation,
  turbidity,
  waterDensities,
  type SizeCurve,
} from '@/lib/thermo/criticality';

vi.setConfig({ testTimeout: 30_000 });

/** Sample a settled Ising lattice a fixed number of clusters apart. */
function run(lat: ReturnType<typeof createLattice>, T: number, samples: number, read: () => ArrayLike<number>, width: number): Averages {
  const clusters = wolffSettle(lat, T, 60);
  const averages = new Averages(width);
  for (let i = 0; i < samples; i++) {
    wolffSteps(lat, T, clusters);
    averages.add(read());
  }
  return averages;
}

describe('averages', () => {
  it('gives the mean, and the error of independent numbers', () => {
    const rng = makeRng(3);
    const a = new Averages(2);
    for (let i = 0; i < 20_000; i++) a.add([rng.gaussian(), 5 + 2 * rng.gaussian()]);
    const [x, y] = a.results();
    expect(Math.abs(x.value)).toBeLessThan(4 * x.error);
    expect(Math.abs(y.value - 5)).toBeLessThan(4 * y.error);
    expect(x.error * Math.sqrt(20_000)).toBeGreaterThan(0.6);
    expect(x.error * Math.sqrt(20_000)).toBeLessThan(1.4);
    expect(y.error / x.error).toBeGreaterThan(1.3);
    expect(y.error / x.error).toBeLessThan(3);
  });

  it('has no error to give before there are eight blocks', () => {
    const a = new Averages(1);
    for (let i = 0; i < 7; i++) a.add([i]);
    expect(a.results()[0].error).toBeNaN();
  });
});

describe('zooming out', () => {
  it('takes the vote of each block, and gives a tie to its first spin', () => {
    const s = Int8Array.from([1, 1, -1, 1, 1, -1, 1, -1, -1, -1, 1, 1, -1, 1, 1, 1]);
    // Blocks: (1 1 / 1 −1) → 1; (−1 1 / 1 −1) tied → −1; (−1 −1 / −1 1) → −1; all up → 1.
    expect(Array.from(coarsen(s, 4))).toEqual([1, -1, -1, 1]);
  });

  it('treats up and down alike', () => {
    const lat = createLattice(32, 8, 'random');
    const turned = lat.s.map((v) => -v);
    expect(Array.from(coarsen(turned, 32))).toEqual(Array.from(coarsen(lat.s, 32), (v) => -v));
  });

  it('counts the neighbours that agree: 1 for one colour, 0 for a chessboard, and (1 − e/2)/2 from the energy', () => {
    expect(agreement(new Int8Array(64).fill(1), 8)).toBe(1);
    expect(agreement(Int8Array.from({ length: 64 }, (_, i) => (((i % 8) + Math.floor(i / 8)) & 1 ? 1 : -1)), 8)).toBe(0);
    const lat = createLattice(16, 5, 'random');
    expect(agreement(lat.s, 16)).toBeCloseTo((1 - energy(lat) / 2) / 2, 12);
  });

  it('leaves a critical lattice as it is, orders a cold one and scrambles a hot one', () => {
    const shares = (T: number) => {
      const L = 256;
      const lat = createLattice(L, 4, T < ISING_TC ? 'up' : 'random');
      const read = () => {
        const out: number[] = [];
        let s = lat.s;
        for (let side = L; side >= 32; side /= 2) {
          out.push(agreement(s, side));
          s = coarsen(s, side);
        }
        return out;
      };
      return run(lat, T, 12, read, 4).mean();
    };
    const cold = shares(2.15);
    const critical = shares(ISING_TC);
    const hot = shares(2.5);
    expect(cold[3]).toBeGreaterThan(cold[0] + 0.06);
    expect(hot[3]).toBeLessThan(hot[0] - 0.1);
    for (const v of critical) expect(Math.abs(v - critical[0])).toBeLessThan(0.04);
  });
});

describe('correlations', () => {
  it('agrees with Onsager’s energy at distance one and Yang’s magnetisation far away', () => {
    for (const T of [1, 2, ISING_TC, 2.4, 3, 6]) expect(exactCorrelation(T, 1)[1]).toBeCloseTo(-onsagerEnergy(T) / 2, 6);
    expect(exactCorrelation(2, 40)[40]).toBeCloseTo(yangMagnetisation(2) ** 2, 4);
  });

  it('falls as r^(−1/4) at T_c, with the known amplitude', () => {
    const g = exactCorrelation(ISING_TC, 40);
    expect(Math.log(g[40] / g[20]) / Math.LN2).toBeCloseTo(-0.25, 3);
    expect(g[40] * 40 ** 0.25).toBeCloseTo(CRITICAL_AMPLITUDE, 4);
  });

  it('falls at the rate of the exact correlation length above T_c, with its √r', () => {
    const T = 2.6;
    const g = exactCorrelation(T, 48);
    const rate = -Math.log((g[40] * Math.sqrt(40)) / (g[30] * Math.sqrt(30))) / 10;
    expect(rate * correlationLength(T)).toBeCloseTo(1, 1);
  });

  it('on a torus is symmetric and tends to the endless lattice’s at short distances', () => {
    expect(torusCorrelation(20, 128)).toBeCloseTo(torusCorrelation(108, 128), 10);
    expect(torusCorrelation(4, 1e5) / (CRITICAL_AMPLITUDE * 4 ** -0.25)).toBeCloseTo(1, 3);
  });

  it('is what a simulation at T_c finds, and gives the exponent 1/4', () => {
    const L = 64;
    const lat = createLattice(L, 5, 'random');
    const g = run(lat, ISING_TC, 2500, () => correlation(lat, 16), 17).results();
    for (const r of [2, 4, 8, 16]) expect(Math.abs(g[r].value - torusCorrelation(r, L))).toBeLessThan(4 * g[r].error + 0.005);
    const rs = [2, 3, 4, 6, 8];
    const { exponent } = powerLaw(
      rs,
      rs.map((r) => ({ value: g[r].value / (torusCorrelation(r, L) / r ** -0.25), error: g[r].error })),
    );
    expect(Math.abs(exponent.value + 0.25)).toBeLessThan(0.05);
  });

  it('measures the correlation length from lines of spins', () => {
    for (const T of [2.5, 2.8]) {
      const L = 64;
      const lat = createLattice(L, 6, 'random');
      const a = run(lat, T, 3000, () => lineCorrelation(lat), L / 2 + 1);
      const [xi] = a.derive((m) => [lengthFromLines(m, L)]);
      expect(Math.abs(xi.value - correlationLength(T))).toBeLessThan(Math.max(4 * xi.error, 0.05 * correlationLength(T)));
    }
  });

  it('recovers the length of a perfect periodic exponential', () => {
    for (const xi of [1.5, 4, 12]) {
      const g = Array.from({ length: 65 }, (_, r) => Math.cosh((64 - r) / xi));
      expect(lengthFromLines(g, 128)).toBeCloseTo(xi, 3);
    }
    expect(lengthFromLines(new Array(65).fill(1), 128)).toBeNaN();
  });
});

describe('light', () => {
  it('obeys the sum rule: all the brightness adds up to 1 − m²', () => {
    const lat = createLattice(32, 9, 'random');
    sweep(lat, { T: 2.5 });
    const S = structureFactor(lat.s, 32);
    let sum = 0;
    for (const v of S) sum += v;
    expect(sum / lat.N).toBeCloseTo(1 - magnetisation(lat) ** 2, 10);
    expect(S[0]).toBe(0);
  });

  it('sees independent spins as 1 in every direction', () => {
    const a = new Averages(33);
    for (let i = 0; i < 100; i++) a.add(radialAverage(structureFactor(createLattice(64, 100 + i, 'random').s, 64), 64));
    const m = a.mean();
    expect(turbidity(m, 64, 16)).toBeCloseTo(1, 1);
    expect(scatteredAt(m, 64, 8, 0)).toBe(m[1]);
  });

  it('is scattered most near T_c', () => {
    const at = (T: number) => {
      const L = 64;
      const lat = createLattice(L, 7, T < ISING_TC ? 'up' : 'random');
      return turbidity(run(lat, T, 100, () => radialAverage(structureFactor(lat.s, L), L), L / 2 + 1).mean(), L, 24);
    };
    const near = at(2.32);
    expect(near).toBeGreaterThan(5 * at(1.8));
    expect(near).toBeGreaterThan(3 * at(3.2));
  });
});

describe('other models', () => {
  it('joins each site of a triangular lattice to six others, mutually', () => {
    const lat = triangularLattice(8, 1);
    for (let i = 0; i < lat.N; i++) {
      const mine = Array.from(lat.nb.slice(6 * i, 6 * i + 6));
      expect(new Set(mine).size).toBe(6);
      for (const j of mine) expect(Array.from(lat.nb.slice(6 * j, 6 * j + 6))).toContain(i);
    }
    expect(energy(lat)).toBe(-3);
  });

  it('has T_c = 4/ln 3 there, where the exact magnetisation vanishes as t^(1/8)', () => {
    expect(TRIANGULAR_TC).toBeCloseTo(3.6409569, 6);
    const m = (t: number) => triangularMagnetisation(TRIANGULAR_TC * (1 - t));
    expect(Math.log(m(2e-5) / m(1e-5)) / Math.LN2).toBeCloseTo(0.125, 3);
    expect(m(0.9)).toBeCloseTo(1, 3);
    expect(triangularMagnetisation(4)).toBe(0);
  });

  it('is simulated correctly: magnetisation below T_c against Potts’s formula', () => {
    for (const t of [0.06, 0.15]) {
      const lat = triangularLattice(48, 3);
      const T = TRIANGULAR_TC * (1 - t);
      const [m] = run(lat, T, 1200, () => [Math.abs(magnetisation(lat))], 1).results();
      expect(Math.abs(m.value - triangularMagnetisation(T))).toBeLessThan(4 * m.error + 0.003);
    }
  });

  it('with two colours is the Ising model at half the temperature', () => {
    const T = 2;
    const lat = createLattice(32, 4, 'up');
    fillColours(lat, 2, false);
    const a = new Averages(1);
    for (let i = 0; i < 4000; i++) {
      pottsStep(lat, 2, T / 2);
      pottsStep(lat, 2, T / 2);
      if (i > 100) a.add([pottsOrder(lat.s, 2)]);
    }
    const [m] = a.results();
    expect(pottsTc(2)).toBeCloseTo(ISING_TC / 2, 10);
    expect(Math.abs(m.value - yangMagnetisation(T))).toBeLessThan(4 * m.error + 0.002);
  });

  it('orders three colours below 1/ln(1 + √3) and not above', () => {
    const order = (T: number) => {
      const lat = createLattice(48, 4, 'up');
      fillColours(lat, 3, T > pottsTc(3));
      let sum = 0;
      for (let turned = 0; turned < 60 * lat.N; ) turned += pottsStep(lat, 3, T);
      for (let i = 0; i < 100; i++) {
        for (let k = 0; k < 5; k++) pottsStep(lat, 3, T);
        sum += pottsOrder(lat.s, 3) / 100;
      }
      return sum;
    };
    expect(pottsTc(3)).toBeCloseTo(0.99497, 5);
    expect(order(0.93 * pottsTc(3))).toBeGreaterThan(0.8);
    expect(order(1.15 * pottsTc(3))).toBeLessThan(0.3);
  });

  it('gives 3D order with the slope of a cubic lattice, between the plane’s and mean field’s', () => {
    const ts = [0.02, 0.06];
    const m = ts.map((t) => {
      const lat = createLattice(20, 3, 'up', 3);
      return run(lat, CUBIC_TC * (1 - t), 250, () => [Math.abs(magnetisation(lat))], 1).results()[0];
    });
    const slope = Math.log(m[1].value / m[0].value) / Math.log(3);
    expect(slope).toBeGreaterThan(0.25);
    expect(slope).toBeLessThan(0.36);
  });

  it('is a gas of atoms with another name: the energies differ by a constant', () => {
    const mu = -7.4;
    const offsets = [1, 2, 3, 4].map((seed) => {
      const lat = createLattice(12, seed, 'random');
      const atoms = lat.s.map((v) => (v > 0 ? 1 : 0));
      return latticeGasEnergy(atoms, lat, mu) - energy(lat, 1, mu / 2 + 4) * lat.N;
    });
    for (const o of offsets) expect(o).toBeCloseTo(offsets[0], 8);
  });
});

describe('exponents', () => {
  it('obey the four scaling relations', () => {
    for (const e of Object.values(EXPONENTS)) for (const miss of scalingRelations(e)) expect(Math.abs(miss)).toBeLessThan(1e-9);
  });

  it('in three dimensions are the ones usually quoted', () => {
    expect(EXPONENTS.ising3.beta).toBeCloseTo(0.32642, 4);
    expect(EXPONENTS.ising3.gamma).toBeCloseTo(1.23708, 4);
    expect(EXPONENTS.ising3.delta).toBeCloseTo(4.7898, 3);
    expect(EXPONENTS.ising3.alpha).toBeCloseTo(0.11009, 4);
  });

  it('tie percolation’s fractal dimension and cluster sizes to β and ν', () => {
    const { beta, nu, delta } = EXPONENTS.percolation2;
    expect(2 - beta / nu).toBeCloseTo(91 / 48, 12);
    expect(2 + 1 / delta).toBeCloseTo(187 / 91, 12);
  });

  it('collapse curves made to collapse, and no others', () => {
    const Ts = Array.from({ length: 41 }, (_, i) => 2 + i * 0.015);
    const curves: SizeCurve[] = [16, 32, 64].map((L) => ({ L, T: Ts, y: Ts.map((T) => ({ value: L ** -0.2 / (1 + Math.exp(3 * ((T - 2.3) / T) * L ** 0.8)), error: 0.001 })) }));
    const at = collapseGap(curves, 2.3, 0.8, 0.2);
    expect(at).toBeLessThan(0.01);
    for (const [a, b] of [[0.8, 0.3], [0.8, 0.1], [0.6, 0.2], [1, 0.2], [0, 0]]) expect(collapseGap(curves, 2.3, a, b)).toBeGreaterThan(3 * at);
    expect(rescale(curves[0], 2.3, 0, 0)[0].y).toBeCloseTo(curves[0].y[0].value, 12);
  });

  it('are measured by collapse within a few per cent of 1 and 1/8', () => {
    const Ts = Array.from({ length: 25 }, (_, i) => 2.1 + (0.4 * i) / 24);
    const curves: SizeCurve[] = [8, 16, 32].map((L) => ({
      L,
      T: Ts,
      y: Ts.map((T) => {
        const lat = createLattice(L, 3 * L, T < ISING_TC ? 'up' : 'random');
        return run(lat, T, 1500, () => [Math.abs(magnetisation(lat))], 1).results()[0];
      }),
    }));
    let best = { gap: Infinity, a: 0, b: 0 };
    for (let a = 0.5; a <= 1.6; a += 0.04) {
      for (let b = 0; b <= 0.3; b += 0.01) {
        const gap = collapseGap(curves, ISING_TC, a, b);
        if (gap < best.gap) best = { gap, a, b };
      }
    }
    expect(Math.abs(best.a - 1)).toBeLessThan(0.1);
    expect(Math.abs(best.b - 0.125)).toBeLessThan(0.025);
    expect(best.gap).toBeLessThan(0.04);
    expect(collapseGap(curves, ISING_TC, 1, 0.125)).toBeLessThan(0.05);
    expect(collapseGap(curves, ISING_TC, 2, 0.5)).toBeGreaterThan(0.2);
  });
});

describe('real fluids', () => {
  it('has Guggenheim’s two branches meeting at the critical point with exponent 1/3', () => {
    expect(guggenheim(1)).toEqual({ liquid: 1, gas: 1 });
    const width = (t: number) => guggenheim(1 - t).liquid - guggenheim(1 - t).gas;
    expect(Math.log(width(0.08) / width(0.01)) / Math.log(8)).toBeCloseTo(1 / 3, 10);
    expect(width(0.001)).toBeCloseTo(0.35, 10);
  });

  it('gives water’s tabulated densities (kg/m³, critical density 322)', () => {
    const at = (kelvin: number) => waterDensities(kelvin / 647.096);
    expect(at(373.15).liquid * 322).toBeCloseTo(958.35, 1);
    expect(at(373.15).gas * 322).toBeCloseTo(0.598, 2);
    expect(at(573.15).liquid * 322).toBeGreaterThan(711.5);
    expect(at(573.15).liquid * 322).toBeLessThan(713);
    expect(at(573.15).gas * 322).toBeCloseTo(46.17, 1);
    expect(waterDensities(1).liquid).toBeCloseTo(1, 10);
  });
});
