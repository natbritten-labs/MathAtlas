import { describe, expect, it, vi } from 'vitest';
import { makeRng } from '@/lib/mechanics/numerics';
import { DALTON, R_GAS, ZERO_C } from '@/lib/thermo/constants';
import { stepGas, temperatureOf } from '@/lib/thermo/gas';
import { createContactRig, sharedTemperature, stepContact } from '@/lib/thermo/kinetic';
import {
  MAX_TICKS,
  MELTING_HEAT,
  TICKS_PER_STROKE,
  bulkCapacity,
  bulkEnergy,
  bulkEntropy,
  capacityOf,
  claimedEngine,
  conduction,
  countedCapacity,
  createDye,
  createHalves,
  createPair,
  discEntropyGain,
  dyeEntropy,
  dyePoint,
  earth,
  engine,
  entropyOf,
  expansion,
  fallingWeight,
  finalTemperature,
  freezing,
  gibbsCount,
  hop,
  idealMixing,
  listArrangements,
  lnChoose,
  measureMixing,
  melting,
  membraneWork,
  osmoticPressure,
  perParticle,
  sackurTetrode,
  saltWork,
  scatteredEntropy,
  slopeOf,
  splitSpread,
  splitsOf,
  stir,
  stretches,
  temperatureAt,
  uphill,
  type Account,
  type Body,
} from '@/lib/thermo/entropy';

vi.setConfig({ testTimeout: 30_000 });

const solid = (n: number): Body => ({ kind: 'solid', n });
const spins = (n: number): Body => ({ kind: 'spins', n });

describe('counting', () => {
  it('counts small cases exactly and joins Stirling smoothly', () => {
    expect(Math.exp(lnChoose(10, 3))).toBeCloseTo(120, 8);
    expect(Math.exp(entropyOf(solid(3), 4))).toBeCloseTo(15, 8);
    expect(Math.exp(entropyOf(spins(5), 2))).toBeCloseTo(10, 8);
    expect(lnChoose(5, 6)).toBe(-Infinity);
    // Pascal's rule across the join at 256.
    for (const n of [255, 256, 257, 300]) {
      const sum = Math.log(Math.exp(lnChoose(n - 1, 100) - lnChoose(n, 100)) + Math.exp(lnChoose(n - 1, 99) - lnChoose(n, 100)));
      expect(Math.abs(sum)).toBeLessThan(1e-11);
    }
  });

  it('has matching slopes at the peak of the total, to one quantum', () => {
    const rng = makeRng(4);
    for (let t = 0; t < 60; t++) {
      const a = solid(5 + rng.int(300));
      const b = solid(5 + rng.int(300));
      const q = 20 + rng.int(500);
      const { peak, total, lo } = splitsOf(a, b, q);
      // Beyond the peak in either direction, one quantum gains less than it costs.
      const gainA = (qa: number) => entropyOf(a, qa + 1) - entropyOf(a, qa);
      const gainB = (qb: number) => entropyOf(b, qb + 1) - entropyOf(b, qb);
      if (peak < q) expect(gainA(peak)).toBeLessThanOrEqual(gainB(q - peak - 1) + 1e-9);
      if (peak > 0) expect(gainB(q - peak)).toBeLessThanOrEqual(gainA(peak - 1) + 1e-9);
      // The slopes cross between the neighbours of the peak.
      if (peak > 1 && peak < q - 1) {
        expect(slopeOf(a, peak - 1)).toBeGreaterThan(slopeOf(b, q - peak + 1));
        expect(slopeOf(a, peak + 1)).toBeLessThan(slopeOf(b, q - peak - 1));
      }
      expect(total.length).toBe(q - lo + 1);
    }
  });

  it('raises the total whenever a quantum goes from the hotter body to the colder', () => {
    const rng = makeRng(9);
    let checked = 0;
    for (let t = 0; t < 400; t++) {
      const a = rng.uniform() < 0.5 ? solid(20 + rng.int(200)) : spins(60 + rng.int(200));
      const b = solid(20 + rng.int(200));
      const qA = 5 + rng.int(Math.min(50, capacityOf(a) - 10));
      const qB = 5 + rng.int(300);
      const gap = slopeOf(a, qA) - slopeOf(b, qB);
      if (Math.abs(gap) < 0.1) continue;
      checked++;
      const d = gap > 0 ? 1 : -1; // the steeper body receives
      const before = entropyOf(a, qA) + entropyOf(b, qB);
      const after = entropyOf(a, qA + d) + entropyOf(b, qB - d);
      expect(after).toBeGreaterThan(before);
    }
    expect(checked).toBeGreaterThan(200);
  });

  it('gives spins a slope that changes sign at half filling', () => {
    const b = spins(100);
    expect(slopeOf(b, 49)).toBeGreaterThan(0);
    expect(temperatureAt(b, 50)).toBe(Infinity);
    expect(slopeOf(b, 51)).toBeLessThan(0);
    for (let q = 0; q <= 100; q++) expect(slopeOf(b, q)).toBeCloseTo(-slopeOf(b, 100 - q), 10);
    expect(entropyOf(b, 0)).toBe(0);
    expect(entropyOf(b, 100)).toBe(0);
  });

  it('settles a negative-temperature body against a normal one at a positive temperature', () => {
    const a = spins(120);
    const b = solid(60);
    const pair = createPair(a, b, 108, 30, 3);
    expect(temperatureAt(a, pair.qA)).toBeLessThan(0);
    const splits = splitsOf(a, b, 138);
    const before = entropyOf(a, 108) + entropyOf(b, 30);
    hop(pair, 200_000);
    let sum = 0;
    let squares = 0;
    const samples = 2000;
    for (let i = 0; i < samples; i++) {
      hop(pair, 180);
      sum += pair.qA;
      squares += pair.qA ** 2;
    }
    const mean = sum / samples;
    const sd = Math.sqrt(squares / samples - mean * mean);
    const predicted = splitSpread(splits);
    expect(Math.abs(mean - predicted.mean)).toBeLessThan(1);
    expect(Math.abs(sd / predicted.sd - 1)).toBeLessThan(0.15);
    expect(temperatureAt(a, splits.peak)).toBeGreaterThan(0);
    expect(temperatureAt(a, splits.peak)).toBeCloseTo(temperatureAt(b, 138 - splits.peak), 0);
    expect(splits.total[splits.peak - splits.lo]).toBeGreaterThan(before + 20);
    expect(mean).toBeLessThan(108);
    expect(pair.quanta.reduce((s, v) => s + v, 0)).toBe(138);
    expect(pair.qA + pair.qB).toBe(138);
  });

  it('starts and walks with every arrangement equally likely', () => {
    // Two oscillators and two spins sharing two quanta: 3 + 2·2 + 1 = 8 arrangements.
    const seen = new Map<string, number>();
    const pair = createPair(solid(2), spins(2), 2, 0, 5);
    const n = 80_000;
    for (let i = 0; i < n; i++) {
      hop(pair, 6);
      const key = pair.quanta.join('');
      seen.set(key, (seen.get(key) ?? 0) + 1);
    }
    expect(seen.size).toBe(8);
    for (const count of seen.values()) expect(Math.abs(count / n - 1 / 8)).toBeLessThan(0.008);
    const fresh = new Map<string, number>();
    for (let s = 0; s < 6000; s++) {
      const key = createPair(solid(3), spins(1), 2, 0, s).quanta.slice(0, 3).join('');
      fresh.set(key, (fresh.get(key) ?? 0) + 1);
    }
    expect(fresh.size).toBe(6);
    for (const count of fresh.values()) expect(Math.abs(count / 6000 - 1 / 6)).toBeLessThan(0.025);
  });
});

describe('large bodies', () => {
  it('is the limit of counting', () => {
    for (const kind of ['solid', 'spins'] as const) {
      const n = 4000;
      for (const u of [0.1, 0.3, 0.45]) {
        const b: Body = { kind, n };
        const q = u * n;
        expect(Math.abs(entropyOf(b, q) / n - bulkEntropy(kind, u))).toBeLessThan(0.003);
        const T = temperatureAt(b, q);
        expect(Math.abs(bulkEnergy(kind, T) - u)).toBeLessThan(0.001);
        expect(Math.abs(countedCapacity(b, q) / bulkCapacity(kind, T) - 1)).toBeLessThan(0.005);
      }
    }
  });

  it('freezes out: no entropy and no heat capacity at the bottom, and a slope that grows with size', () => {
    expect(bulkEntropy('solid', 0)).toBe(0);
    expect(bulkCapacity('solid', 0.001)).toBe(0);
    expect(bulkCapacity('solid', 50)).toBeCloseTo(1, 3);
    expect(bulkCapacity('spins', 50)).toBeLessThan(2e-4);
    for (const n of [10, 100, 1000]) expect(slopeOf(solid(n), 0)).toBeCloseTo(Math.log(n), 10);
  });
});

describe('Sackur and Tetrode', () => {
  it('gives the tabulated entropies of noble gases at 298.15 K and 1 bar', () => {
    const tables: [number, number][] = [
      [4.0026, 126.15],
      [20.1797, 146.33],
      [39.948, 154.85],
      [83.798, 164.09],
      [131.293, 169.69],
    ];
    for (const [mass, entropy] of tables) {
      expect(Math.abs(sackurTetrode(mass * DALTON, 298.15, 1e5) / entropy - 1)).toBeLessThan(0.002);
    }
    expect(perParticle(sackurTetrode(39.948 * DALTON, 298.15, 1e5))).toBeCloseTo(18.62, 1);
  });

  it('gains R ln 2 for a doubled volume and 3/2 R ln 2 more for a doubled temperature', () => {
    const s = (T: number, P: number) => sackurTetrode(4 * DALTON, T, P);
    expect(s(300, 5e4) - s(300, 1e5)).toBeCloseTo(R_GAS * Math.LN2, 9);
    expect(s(600, 2e5) - s(300, 1e5)).toBeCloseTo(1.5 * R_GAS * Math.LN2, 9);
  });
});

describe('entropy accounts', () => {
  it('never totals less than nothing for a real process, and only grows as it goes on', () => {
    const rng = makeRng(17);
    const between = (a: number, b: number) => a + (b - a) * rng.uniform();
    for (let t = 0; t < 300; t++) {
      const blocks = { cA: between(100, 5000), tA: between(200, 900), cB: between(100, 5000), tB: between(200, 900) };
      const ice = { mass: between(0.1, 5), room: between(0, 40) };
      const gas = { moles: between(0.1, 5), ratio: between(1, 10), share: rng.uniform(), T: 300 };
      const weight = { mass: between(0, 1000), height: between(0, 100), lake: between(0, 30) };
      const freezer = { mass: between(0.1, 5), cabinet: between(-30, 0), room: between(5, 40), quality: between(0.1, 1) };
      const hot = between(400, 1500);
      const motor = { hot, cold: between(200, 399), heat: 1000, fraction: rng.uniform() };
      const planet = { sun: between(3000, 12000), albedo: between(0, 0.9) };
      const runs: ((p: number) => Account)[] = [
        (p) => conduction(blocks, p),
        (p) => melting(ice, p),
        (p) => expansion(gas, p),
        (p) => fallingWeight(weight, p),
        (p) => freezing(freezer, p),
        (p) => engine(motor, p),
        (p) => earth(planet, p),
      ];
      for (const run of runs) {
        let last = 0;
        for (const p of [0, 0.25, 0.5, 0.75, 1]) {
          const { total } = run(p);
          expect(Number.isFinite(total)).toBe(true);
          expect(total).toBeGreaterThan(last - 1e-8);
          last = total;
        }
      }
    }
  });

  it('totals exactly nothing for the reversible cases', () => {
    expect(Math.abs(melting({ mass: 1, room: 0 }, 1).total)).toBeLessThan(1e-9);
    expect(Math.abs(expansion({ moles: 1, ratio: 3, share: 1, T: 300 }, 1).total)).toBeLessThan(1e-12);
    expect(Math.abs(engine({ hot: 800, cold: 300, heat: 1000, fraction: 1 }, 1).total)).toBeLessThan(1e-12);
    expect(Math.abs(freezing({ mass: 1, cabinet: 0, room: 20, quality: 1 }, 1).total)).toBeLessThan(1e-9);
    expect(Math.abs(conduction({ cA: 500, tA: 300, cB: 100, tB: 300 }, 1).total)).toBeLessThan(1e-12);
    expect(Math.abs(uphill({ hot: 300, cold: 270, heat: 1000, work: 1000 * (300 / 270 - 1) }, 1).total)).toBeLessThan(1e-12);
  });

  it('has the textbook sizes', () => {
    expect(melting({ mass: 1, room: 0 }, 1).entries[0].gain).toBeCloseTo(MELTING_HEAT / ZERO_C, 9);
    expect(Math.abs(melting({ mass: 1, room: 25 }, 1).entries[0].gain - 1223)).toBeLessThan(1);
    expect(expansion({ moles: 1, ratio: 2, share: 0, T: 300 }, 1).total).toBeCloseTo(R_GAS * Math.LN2, 12);
    expect(finalTemperature(1, 400, 3, 300)).toBe(325);
    const b = conduction({ cA: 1000, tA: 400, cB: 1000, tB: 300 }, 1);
    expect(b.total).toBeCloseTo(1000 * Math.log((350 * 350) / (400 * 300)), 9);
    // A little heat δQ crossing gains δQ(1/T_B − 1/T_A).
    const small = conduction({ cA: 1000, tA: 400, cB: 1000, tB: 300 }, 1e-4);
    expect(small.total).toBeCloseTo(small.heat * (1 / 300 - 1 / 400), 4);
    const full = melting({ mass: 2, room: 20 }, 1);
    expect(full.water).toBeCloseTo(ZERO_C + 20, 9);
    expect(full.melted).toBe(1);
    const e = earth({ sun: 5800, albedo: 0.3 }, 1);
    expect(Math.abs(e.glow - 255)).toBeLessThan(1);
    expect(Math.abs(e.photons - 22.8)).toBeLessThan(0.2);
    expect(e.photonsIn).toBeGreaterThan(1e25);
  });

  it('turns negative for the impossible', () => {
    expect(uphill({ hot: 300, cold: 270, heat: 1000, work: 0 }, 1).total).toBeLessThan(0);
    const u = uphill({ hot: 300, cold: 270, heat: 1000, work: 50 }, 1);
    expect(u.total < 0).toBe(50 < u.needed);
    expect(claimedEngine({ hot: 800, cold: 300, heat: 1000, efficiency: 0.63 }, 1).total).toBeLessThan(0);
    expect(claimedEngine({ hot: 800, cold: 300, heat: 1000, efficiency: 0.62 }, 1).total).toBeGreaterThan(0);
  });
});

describe('two gases in contact', () => {
  it('gain the predicted entropy, less about one k of ripple', () => {
    const n = 40;
    const [tA, tB] = [3, 0.5];
    const rig = createContactRig(
      { n, mass: 1, radius: 0.014, temperature: tA, width: 0.8 },
      { n, mass: 1, radius: 0.014, temperature: tB, width: 0.8 },
      'conducting',
      7,
    );
    const { gas } = rig;
    const T = (kind: number) => temperatureOf(gas, (i) => gas.kind[i] === kind);
    const wall = T(2);
    const final = sharedTemperature(n, tA, n, tB);
    const predicted = discEntropyGain(n, final, tA) + discEntropyGain(n, final, tB);
    stepContact(rig, 25);
    let sum = 0;
    const samples = 150;
    for (let i = 0; i < samples; i++) {
      stepContact(rig, 0.2);
      sum += discEntropyGain(n, T(0), tA) + discEntropyGain(n, T(1), tB) + discEntropyGain(16, T(2), wall);
    }
    expect(Math.abs(predicted - sum / samples - 1)).toBeLessThan(0.8);
    expect(predicted).toBeGreaterThan(25);
  });
});

describe('mixing', () => {
  it('reaches N ln 2 on a coarse grid after two gases mix, and starts from nothing', () => {
    const n = 200;
    const gas = createHalves(n, 0.8, 0.012, 8);
    const look = (c: number, r: number) => measureMixing(gas.x, gas.y, gas.kind, n, gas, c, r);
    expect(look(2, 1).entropy).toBe(0);
    expect(look(1, 1).entropy).toBeCloseTo(idealMixing(n / 2, n / 2), 9);
    stepGas(gas, 1);
    expect(look(2, 1).entropy).toBe(0);
    gas.partition = null;
    stepGas(gas, 14);
    let sum = 0;
    for (let k = 0; k < 8; k++) {
      stepGas(gas, 0.4);
      sum += look(2, 1).entropy / 8;
    }
    expect(Math.abs(sum / (n * Math.LN2) - 1)).toBeLessThan(0.03);
    // With a cell for each particle there is nothing to see.
    expect(look(400, 250).entropy).toBeLessThan(0.02 * n);
  });

  it('predicts what a grid shows when the labels are dealt at random', () => {
    const rng = makeRng(2);
    const n = 300;
    const x = Array.from({ length: n }, () => rng.uniform());
    const y = Array.from({ length: n }, () => rng.uniform());
    for (const cells of [1, 4, 10, 20]) {
      let sum = 0;
      let predicted = 0;
      for (let t = 0; t < 60; t++) {
        const kind = new Array<number>(n).fill(0);
        for (let k = 0; k < n / 2; ) {
          const i = rng.int(n);
          if (kind[i] === 0) {
            kind[i] = 1;
            k++;
          }
        }
        const m = measureMixing(x, y, kind, n, { width: 1, height: 1 }, cells, cells);
        sum += m.entropy / 60;
        predicted = m.shuffled;
      }
      expect(Math.abs(sum - predicted)).toBeLessThan(1 + 0.01 * predicted);
    }
  });

  it('answers Gibbs: of order N for different gases, of order ln N for identical ones', () => {
    for (const n of [10, 1000, 100_000, 1_000_000]) {
      const sites = 100 * n;
      const different = gibbsCount('different', n, sites).change;
      const labelled = gibbsCount('labelled', n, sites).change;
      const identical = gibbsCount('identical', n, sites).change;
      expect(labelled / different).toBeCloseTo(1, 9);
      expect(Math.abs(different - 2 * n * Math.LN2)).toBeLessThan(0.2 + Math.log(n));
      expect(identical).toBeGreaterThan(0);
      expect(Math.abs(identical - 0.5 * Math.log(Math.PI * n))).toBeLessThan(0.2);
    }
  });

  it('agrees with a full list of small cases', () => {
    for (const [n, sites] of [
      [1, 4],
      [2, 4],
      [1, 3],
      [2, 2],
    ]) {
      for (const particles of ['identical', 'different'] as const) {
        const list = listArrangements(particles, n, sites);
        const count = gibbsCount(particles, n, sites);
        expect(list.length).toBe(Math.round(Math.exp(count.after)));
        expect(list.filter((s) => s.before).length).toBe(Math.round(Math.exp(count.before)));
        expect(new Set(list.map((s) => s.cells.join(''))).size).toBe(list.length);
      }
    }
  });
});

describe('stirring', () => {
  it('comes back exactly when stirred backwards, and not with diffusion', () => {
    const dye = createDye(500, [0.4, 0.6], 0.12, 0.5, 3);
    const start = Array.from({ length: 500 }, (_, i) => dyePoint(dye, i));
    const before = dyeEntropy(dye, 16);
    for (let t = 0; t < 20 * TICKS_PER_STROKE; t++) stir(dye, 1);
    expect(dyeEntropy(dye, 16)).toBeGreaterThan(before + 1);
    while (stir(dye, -1));
    expect(dye.tick).toBe(0);
    start.forEach(([x, y], i) => expect(dyePoint(dye, i)).toEqual([x, y]));
    expect(dyeEntropy(dye, 16)).toBe(before);
    for (let t = 0; t < 20 * TICKS_PER_STROKE; t++) stir(dye, 1, 2e-4);
    while (stir(dye, -1, 2e-4));
    expect(dyeEntropy(dye, 16)).toBeGreaterThan(before + 1);
  });

  it('keeps areas: exactly by the tangent map, and measured on a small patch', () => {
    const dye = createDye(5, [0.5, 0.5], 0, 0.4, 7);
    const h = 2 ** 13;
    dye.x[1] += h;
    dye.y[2] += h;
    dye.x[3] -= h;
    dye.y[4] -= h;
    for (let t = 0; t < 3 * TICKS_PER_STROKE; t++) stir(dye, 1);
    // Central differences: points 1 and 3 lie either side along x, 2 and 4 along y.
    const d = (p: Uint32Array, i: number) => ((p[i] - p[i + 2]) | 0) / (2 * h);
    const area = d(dye.x, 1) * d(dye.y, 2) - d(dye.x, 2) * d(dye.y, 1);
    expect(Math.abs(area - 1)).toBeLessThan(0.01);
    const [tangent] = stretches(dye, [[0.5, 0.5]]);
    expect(Math.abs(tangent.area - 1)).toBeLessThan(1e-9);
    expect(tangent.stretch).toBeGreaterThan(1);
    const norm = Math.hypot(d(dye.x, 1), d(dye.y, 1), d(dye.x, 2), d(dye.y, 2));
    expect(Math.abs(norm / Math.hypot(tangent.stretch, 1 / tangent.stretch) - 1)).toBeLessThan(0.02);
  });

  it('spreads the dye as evenly as scattered points, and stops at its end', () => {
    const dye = createDye(4000, [0.5, 0.5], 0.1, 0.5, 5);
    while (stir(dye, 1));
    expect(dye.tick).toBe(MAX_TICKS);
    const ceiling = scatteredEntropy(4000, 16);
    expect(ceiling).toBeLessThan(2 * Math.log(16));
    expect(Math.abs(dyeEntropy(dye, 16) - ceiling)).toBeLessThan(0.01);
    expect(scatteredEntropy(4000, 1)).toBe(0);
  });
});

describe('work from mixing', () => {
  it('is T times the entropy of mixing', () => {
    const T = 300;
    const work = membraneWork(0.5, T, 2) + membraneWork(0.5, T, 2);
    expect(work).toBeCloseTo(T * R_GAS * idealMixing(0.5, 0.5), 9);
    const uneven = membraneWork(0.3, T, 1 / 0.3) + membraneWork(0.7, T, 1 / 0.7);
    expect(uneven).toBeCloseTo(T * R_GAS * idealMixing(0.3, 0.7), 9);
  });

  it('gives the osmotic pressure of salt water and the energy of a river mouth', () => {
    const ideal = osmoticPressure(35, 298.15);
    expect(ideal / 1e5).toBeCloseTo(29.7, 1);
    const real = osmoticPressure(35, 298.15, 0.9);
    expect(Math.abs(real / 1e5 - 26.7)).toBeLessThan(0.1);
    // Into an endless sea, the work is pressure times volume: about 0.75 kWh per cubic metre.
    expect(saltWork(1, 1e9, real) / 3.6e6).toBeCloseTo(0.742, 2);
    expect(saltWork(1, 1, real)).toBeCloseTo(real * Math.LN2, 3);
    expect(saltWork(1, 0, real)).toBe(0);
  });
});
