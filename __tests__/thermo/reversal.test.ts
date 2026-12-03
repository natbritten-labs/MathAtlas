import { describe, expect, it, vi } from 'vitest';
import { makeRng } from '@/lib/mechanics/numerics';
import * as R from '@/lib/thermo/reversal';

vi.setConfig({ testTimeout: 30_000 });

const gasOf = (over: Partial<R.ReversibleGasOptions> = {}) =>
  R.createReversibleGas({ n: 200, radius: 0.012, start: 'corner', seed: 3, ...over });

describe('the exactly reversible gas', () => {
  it('retraces thousands of steps bit for bit, whatever the start', () => {
    for (const start of ['corner', 'ring', 'halves', 'left', 'whole'] as const) {
      const gas = gasOf({ start, seed: 11 });
      const first = R.copyGas(gas);
      R.stepReversible(gas, 3000);
      expect(R.restoredCoordinates(gas, first)).toBeLessThan(10);
      R.reverseVelocities(gas);
      R.stepReversible(gas, 3000);
      expect(R.restoredCoordinates(gas, first)).toBe(800);
    }
  });

  it('does not depend on the order of the discs', () => {
    const gas = gasOf();
    const shuffled = R.copyGas(gas);
    for (const key of ['x', 'y', 'vx', 'vy'] as const) shuffled[key].set(gas[key].slice().reverse());
    shuffled.kx.set(gas.kx.slice().reverse());
    shuffled.ky.set(gas.ky.slice().reverse());
    R.stepReversible(gas, 1500);
    R.stepReversible(shuffled, 1500);
    expect(Array.from(shuffled.x).reverse()).toEqual(Array.from(gas.x));
  });

  it('keeps every position a whole number within the exact range, inside the box', () => {
    const gas = gasOf();
    R.stepReversible(gas, 4000);
    for (let i = 0; i < gas.n; i++) {
      for (const v of [gas.x[i], gas.y[i], gas.vx[i], gas.vy[i]]) expect(Number.isSafeInteger(v)).toBe(true);
      expect(gas.x[i] * R.GRAIN).toBeGreaterThan(0);
      expect(gas.x[i] * R.GRAIN).toBeLessThan(gas.width);
      expect(gas.y[i] * R.GRAIN).toBeGreaterThan(0);
      expect(gas.y[i] * R.GRAIN).toBeLessThan(gas.height);
    }
  });

  it('keeps its energy to one part in a thousand, without drifting', () => {
    for (const exact of [true, false]) {
      const gas = gasOf({ exact });
      const e0 = R.totalEnergy(gas);
      for (let k = 0; k < 20; k++) {
        R.stepReversible(gas, 400);
        expect(Math.abs(R.totalEnergy(gas) / e0 - 1)).toBeLessThan(2e-3);
      }
    }
  });

  it('goes wrong after a nudge of one unit', () => {
    const gas = gasOf();
    const first = R.copyGas(gas);
    const start = R.snapshot(gas);
    R.stepReversible(gas, 4000);
    R.reverseVelocities(gas);
    expect(R.nudge(gas, R.middleDisc(gas), 0)).toBe(R.GRAIN);
    R.stepReversible(gas, 4000);
    expect(R.restoredCoordinates(gas, first)).toBeLessThan(10);
    expect(R.strays(gas, start).filter((d) => d > 1).length).toBeGreaterThan(180);
    expect(R.positionEntropy(gas)).toBeGreaterThan(0.95 * R.expectedEntropy([200]));
  });

  it('nudges by the fraction of a radius asked for', () => {
    const gas = gasOf();
    expect(R.nudge(gas, 0, 0.1)).toBeCloseTo(0.0012, 10);
    expect(R.nudge(gas, 0, 1e-9) / 1.2e-11).toBeCloseTo(1, 1);
  });

  it('in ordinary arithmetic returns from a short trip and not from a long one', () => {
    const lost = (time: number) => {
      const run = R.createDamageRun({ n: 200, radius: 0.012, start: 'corner', seed: 3 }, time, 'float');
      while (!run.done) R.advanceDamage(run);
      return run.points[run.points.length - 1].lost;
    };
    expect(lost(0.5)).toBe(0);
    expect(lost(2)).toBeGreaterThan(180);
  });

  it('keeps its temperature with heat-bath walls, and does not return', () => {
    const gas = gasOf({ bath: 1 });
    const start = R.snapshot(gas);
    R.stepReversible(gas, 2000);
    R.reverseVelocities(gas);
    R.stepReversible(gas, 2000);
    expect(R.strays(gas, start).filter((d) => d > 1).length).toBeGreaterThan(180);
    let kinetic = 0;
    for (let k = 0; k < 30; k++) {
      R.stepReversible(gas, 200);
      for (let i = 0; i < gas.n; i++) kinetic += ((gas.vx[i] ** 2 + gas.vy[i] ** 2) * (R.GRAIN / gas.dt) ** 2) / 2 / gas.n / 30;
    }
    expect(kinetic).toBeGreaterThan(0.85);
    expect(kinetic).toBeLessThan(1.15);
  });
});

describe('coarse-grained entropy', () => {
  it('counts arrangements', () => {
    expect(R.lnWays([1, 1, 1])).toBeCloseTo(Math.log(6), 12);
    expect(R.lnWays([5, 0])).toBeCloseTo(0, 12);
    expect(R.halfEntropy(20, 10)).toBeCloseTo(Math.log(184756), 10);
    // Two things in two cells: half the time together (1 way), half apart (2 ways).
    expect(R.expectedEntropy([2], 2)).toBeCloseTo(0.5 * Math.log(2), 12);
  });

  it('agrees with random placement', () => {
    const rng = makeRng(8);
    let mean = 0;
    for (let k = 0; k < 400; k++) {
      const cells = new Int32Array(24);
      for (let i = 0; i < 200; i++) cells[rng.int(24)]++;
      mean += R.lnWays(cells) / 400;
    }
    expect(Math.abs(mean - R.expectedEntropy([200]))).toBeLessThan(1);
  });

  it('rises to the predicted plateau and falls back as a mirror image', () => {
    const gas = gasOf();
    const out = [R.positionEntropy(gas)];
    for (let k = 0; k < 300; k++) {
      R.stepReversible(gas, 10);
      out.push(R.positionEntropy(gas));
    }
    expect(out[0]).toBeLessThan(400);
    const plateau = out.slice(-60).reduce((s, v) => s + v / 60, 0);
    expect(Math.abs(plateau - R.expectedEntropy([200]))).toBeLessThan(12);
    R.reverseVelocities(gas);
    for (let k = 299; k >= 0; k--) {
      R.stepReversible(gas, 10);
      expect(R.positionEntropy(gas)).toBe(out[k]);
    }
  });
});

describe('a nudge spreading', () => {
  it('grows exponentially at the same rate for very different nudges', () => {
    const rates = [1e-8, 1e-10].map((f) => {
      const run = R.createDamageRun({ n: 200, radius: 0.012, start: 'corner', seed: 5 }, 1.2, f);
      while (!run.done) R.advanceDamage(run);
      return R.growthRate(run.points);
    });
    for (const r of rates) {
      expect(r).toBeGreaterThan(15);
      expect(r).toBeLessThan(70);
    }
    expect(Math.abs(rates[0] / rates[1] - 1)).toBeLessThan(0.4);
  });

  it('fits a slope exactly when there is one', () => {
    const points = Array.from({ length: 40 }, (_, i) => ({ t: i * 0.1, rms: 1e-6 * Math.exp(2 * i * 0.1), lost: 0 }));
    expect(R.growthRate(points)).toBeCloseTo(2, 9);
    expect(R.growthRate([])).toBeNaN();
  });
});

describe('the Ehrenfest urns', () => {
  it('have the exact mean and variance, against the full transition matrix', () => {
    const n = 12;
    let p = new Float64Array(n + 1);
    p[10] = 1;
    for (let t = 0; t <= 30; t++) {
      let m = 0;
      let s = 0;
      for (let k = 0; k <= n; k++) {
        m += k * p[k];
        s += k * k * p[k];
      }
      expect(R.urnMean(n, 10, t)).toBeCloseTo(m, 10);
      expect(R.urnVariance(n, 10, t)).toBeCloseTo(s - m * m, 9);
      const q = new Float64Array(n + 1);
      for (let k = 0; k <= n; k++) {
        if (k > 0) q[k - 1] += (p[k] * k) / n;
        if (k < n) q[k + 1] += (p[k] * (n - k)) / n;
      }
      p = q;
    }
  });

  it('are stationary and reversible in the binomial: π(k) (n−k)/n = π(k+1) (k+1)/n', () => {
    for (const n of [4, 10, 100, 10_000]) {
      let total = 0;
      for (let k = 0; k <= n; k++) total += R.urnStationary(n, k);
      expect(total).toBeCloseTo(1, 8);
      const k = Math.floor(n / 2) - 1;
      expect((R.urnStationary(n, k) * (n - k)) / (R.urnStationary(n, k + 1) * (k + 1))).toBeCloseTo(1, 8);
    }
  });

  it('fill the binomial and return after 1/π', () => {
    const n = 8;
    const urns = R.createUrns(n, n, 4);
    for (let t = 0; t < 400_000; t++) R.tickUrns(urns);
    for (let k = 0; k <= n; k++) expect(Math.abs(urns.visits[k] / urns.t - R.urnStationary(n, k))).toBeLessThan(0.004);
    expect(10 ** R.log10Recurrence(n, n)).toBeCloseTo(256, 8);
    const mean = urns.gaps.sum / urns.gaps.n;
    const error = Math.sqrt((urns.gaps.square / urns.gaps.n - mean * mean) / urns.gaps.n);
    expect(Math.abs(mean - 256)).toBeLessThan(4 * error);
    expect(error).toBeLessThan(12);
    expect(R.log10Recurrence(100, 100)).toBeCloseTo(100 * Math.log10(2), 9);
  });

  it('wait two ticks for a return at n = 2 to half and half', () => {
    expect(10 ** R.log10Recurrence(2, 1)).toBeCloseTo(2, 10);
  });
});

describe('fluctuations', () => {
  it('look the same in both directions of time, and follow the exact curve', () => {
    const n = 40;
    const level = 28;
    const f = R.createFluctuations(n, level, 21);
    for (let t = 0; t < 600_000; t++) R.tickFluctuations(f);
    expect(f.count).toBeGreaterThan(1000);
    const lags = f.reach / f.stride;
    const [diff, error] = R.meanAndError(f.batches);
    expect(error).toBeLessThan(0.3);
    expect(Math.abs(diff)).toBeLessThan(4 * error);
    for (const k of [-20, -5, -1, 0, 1, 5, 20]) {
      const exact = R.urnMean(n, level, Math.abs(k) * f.stride);
      expect(Math.abs(f.sum[k + lags] / f.count - exact)).toBeLessThan(0.6);
    }
  });
});

describe('Kac’s ring', () => {
  it('is restored exactly after 2n ticks, and is all one colour after n', () => {
    for (const [n, share, seed] of [
      [12, 0.2, 1],
      [60, 0.1, 2],
      [301, 0.3, 3],
    ]) {
      const ring = R.createKacRing(n, share, seed);
      for (let t = 0; t < 2 * n; t++) {
        expect(R.kacBalance(ring)).toBeCloseTo(R.kacBalanceAt(ring.marked, t), 12);
        if (t === n) expect(Math.abs(R.kacBalance(ring))).toBe(1);
        R.tickKac(ring);
      }
      expect(R.kacBalance(ring)).toBe(1);
    }
  });

  it('runs backwards exactly', () => {
    const ring = R.createKacRing(50, 0.2, 9);
    for (let t = 0; t < 33; t++) R.tickKac(ring);
    for (let t = 0; t < 33; t++) R.tickKac(ring, -1);
    expect(ring.t).toBe(0);
    expect(R.kacBalance(ring)).toBe(1);
  });

  it('decays as (1 − 2μ)^t on average at first, and comes back', () => {
    const n = 200;
    const share = 0.05;
    const rings = Array.from({ length: 200 }, (_, s) => R.createKacRing(n, share, 100 + s).marked);
    for (const t of [0, 3, 10, 20, 380, 390, 397]) {
      const [mean, error] = R.meanAndError(rings.map((m) => R.kacBalanceAt(m, t)));
      expect(Math.abs(mean - R.kacAverage(n, share, t))).toBeLessThan(4 * error + 1e-12);
    }
    expect(R.kacChaos(share, 10)).toBeCloseTo(0.9 ** 10, 12);
    expect(R.kacAverage(n, share, 390)).toBeCloseTo(R.kacChaos(share, 10), 12);
    expect(R.kacAverage(n, 0.5, 5)).toBe(0);
    expect(R.kacAverage(n, 0, 5)).toBe(1);
  });
});

describe('films', () => {
  const shoot = (n: number, special: boolean, seed: number) => {
    const film = R.createFilm(n, special, seed);
    while (!R.shootFrame(film));
    return film;
  };

  it('have no arrow on average in equilibrium', () => {
    for (const [n, count] of [
      [2, 300],
      [5, 200],
      [20, 60],
    ]) {
      const [mean, error] = R.meanAndError(Array.from({ length: count }, (_, s) => R.filmArrow(shoot(n, false, 500 + s), false)));
      expect(Math.abs(mean)).toBeLessThan(4 * error);
    }
  });

  it('pass between macrostates equally often both ways in equilibrium', () => {
    let there = 0;
    let back = 0;
    for (let s = 0; s < 800; s++) {
      const film = shoot(2, false, 9000 + s);
      const a = film.left[0] === 2;
      const b = film.left[film.left.length - 1] === 2;
      if (a && !b) there++;
      if (b && !a) back++;
    }
    expect(there).toBeGreaterThan(50);
    expect(Math.abs(there - back)).toBeLessThan(4 * Math.sqrt(there + back));
  });

  it('have a large one from a special start, antisymmetric under reversal', () => {
    const film = shoot(200, true, 1);
    expect(film.left[0]).toBe(200);
    expect(film.frames.length).toBe(R.FILM_FRAMES);
    expect(R.filmArrow(film, false)).toBeGreaterThan(125);
    expect(R.filmArrow(film, true)).toBe(-R.filmArrow(film, false));
    const [five] = R.meanAndError(Array.from({ length: 60 }, (_, s) => R.filmArrow(shoot(5, true, 60 + s), false)));
    expect(five).toBeGreaterThan(1);
    expect(five).toBeLessThan(Math.log(10));
  });
});

describe('ripples on a pond', () => {
  it('spread, and gather again when turned round', () => {
    const pond = R.createPond(120, 80);
    R.dropStone(pond, 40, 30);
    expect(R.pondPeak(pond)).toBeCloseTo(1, 10);
    const before = pond.now.slice();
    for (let k = 0; k < 800; k++) R.stepPond(pond);
    expect(R.pondPeak(pond)).toBeLessThan(0.4);
    R.reversePond(pond);
    for (let k = 0; k < 800; k++) R.stepPond(pond);
    for (let i = 0; i < before.length; i += 97) expect(Math.abs(pond.now[i] - before[i])).toBeLessThan(1e-9);
  });
});

describe('a cloud with gravity', () => {
  it('conserves energy, clumps and heats: positions lose entropy, velocities gain more', () => {
    const cloud = R.createCloud(200, 1, 5);
    const e0 = R.cloudEnergy(cloud);
    const s0 = R.cloudEntropy(cloud);
    for (let k = 0; k < 1000; k++) R.stepCloud(cloud);
    const e1 = R.cloudEnergy(cloud);
    const s1 = R.cloudEntropy(cloud);
    expect(Math.abs(e1.kinetic + e1.potential - e0.kinetic - e0.potential)).toBeLessThan(0.01);
    expect(e1.kinetic).toBeGreaterThan(10 * e0.kinetic);
    expect(s1.position).toBeLessThan(s0.position - 0.3);
    expect(s1.position + s1.velocity).toBeGreaterThan(s0.position + s0.velocity + 1);
  });

  it('stays even without it', () => {
    const cloud = R.createCloud(200, 0, 5);
    const s0 = R.cloudEntropy(cloud);
    for (let k = 0; k < 1000; k++) R.stepCloud(cloud);
    const s1 = R.cloudEntropy(cloud);
    expect(Math.abs(s1.position - s0.position)).toBeLessThan(0.15);
    expect(Math.abs(s1.velocity - s0.velocity)).toBeLessThan(0.1);
  });
});

describe('sunlight and black holes', () => {
  it('make the Earth about 255 K and send out about 23 photons for each one received', () => {
    const e = R.earthLedger();
    expect(e.temperature).toBeCloseTo(254.6, 0);
    expect(e.photons).toBeCloseTo(22.8, 1);
    expect(e.power / 1.2e17).toBeCloseTo(1, 1);
    expect(e.made).toBeGreaterThan(5.5e14);
    expect(R.earthLedger(R.earthLedger().temperature).made).toBeCloseTo(0, 0);
  });

  it('give a black hole of one solar mass about 10^77 k, growing as the square of the mass', () => {
    expect(R.blackHoleEntropy(R.SUN_MASS) / 1.05e77).toBeCloseTo(1, 2);
    expect(R.blackHoleEntropy(2 * R.SUN_MASS) / R.blackHoleEntropy(R.SUN_MASS)).toBeCloseTo(4, 10);
  });
});
