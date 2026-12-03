import { describe, expect, it, vi } from 'vitest';
import { makeRng } from '@/lib/mechanics/numerics';
import { K_B, N_A } from '@/lib/thermo/constants';
import { stepGas } from '@/lib/thermo/gas';
import {
  GRAIN_BOX,
  addWalker,
  bathFriction,
  createEinsteinTrial,
  createEscape,
  createField,
  createGrainGas,
  createLagTracker,
  createLatticeWalks,
  createMembrane,
  createThinBath,
  createWalkers,
  diffusionTime,
  einsteinResult,
  fieldFlux,
  fitLine,
  fitNoise,
  inChannel,
  johnsonReading,
  johnsonSquare,
  lagPoints,
  langevinPath,
  langevinVariance,
  layerHeight,
  layerMean,
  logLags,
  lorentzian,
  meanPiece,
  meanWithError,
  periodogram,
  perrinEstimate,
  polyaConstant,
  pushSample,
  ratchetEnergy,
  ratchetPrediction,
  returnChances,
  runEinsteinTrial,
  runningIntegral,
  sampledLorentzian,
  sawtooth,
  settling,
  slidingMembrane,
  stepEscape,
  stepField,
  stepLatticeWalks,
  stepMembrane,
  stepRatchet,
  stepThinBath,
  stepWalkers,
  stokesEinstein,
  thinGasFriction,
  trapStep,
  waterViscosity,
  zigzagLength,
} from '@/lib/thermo/brownian';

vi.setConfig({ testTimeout: 60_000 });

describe('a grain among discs', () => {
  it('starts clear of every disc, inside the box', () => {
    const gas = createGrainGas({ n: 350, grainRadius: 0.13, grainMass: 60, temperature: 2, seed: 4 });
    for (let i = 1; i < gas.n; i++) {
      expect(Math.hypot(gas.x[i] - gas.x[0], gas.y[i] - gas.y[0])).toBeGreaterThanOrEqual(0.13 + GRAIN_BOX.discRadius - 1e-12);
      expect(gas.x[i]).toBeGreaterThan(0);
      expect(gas.y[i]).toBeLessThan(GRAIN_BOX.height);
    }
  });

  it('shares the energy equally, and spreads as the thin-gas friction says', () => {
    const T = 1.5;
    const mass = 12;
    const energies: number[] = [];
    const ballistic: number[] = [];
    const diffusive: number[] = [];
    for (let seed = 1; seed <= 4; seed++) {
      const gas = createGrainGas({ n: 120, grainRadius: 0.1, grainMass: mass, temperature: T, seed });
      const tracker = createLagTracker('displacement', 0.02, [1, 40]);
      stepGas(gas, 0.5);
      for (let s = 0; s < 500; s++) {
        stepGas(gas, 0.02);
        pushSample(tracker, gas.x[0], gas.y[0]);
        energies.push(0.5 * mass * (gas.vx[0] ** 2 + gas.vy[0] ** 2));
      }
      const [first, late] = lagPoints(tracker);
      ballistic.push(first.mean);
      diffusive.push(late.mean);
    }
    expect(Math.abs(meanWithError(energies)[0] / T - 1)).toBeLessThan(0.15);
    // Start of the curve: (thermal speed × time)².
    expect(Math.abs(meanWithError(ballistic)[0] / ((2 * T * 0.02 ** 2) / mass) - 1)).toBeLessThan(0.15);
    const friction = thinGasFriction(120 / (GRAIN_BOX.width * GRAIN_BOX.height), 0.108, mass, T);
    const predicted = 2 * langevinVariance(0.8, T / friction, mass / friction);
    expect(meanWithError(diffusive)[0] / predicted).toBeGreaterThan(0.6);
    expect(meanWithError(diffusive)[0] / predicted).toBeLessThan(1.4);
  });
});

describe('a grain in an endless thin gas', () => {
  it('has an average kinetic energy of kT, whatever its mass', () => {
    for (const M of [3, 25]) {
      const b = createThinBath({ n: 240, side: 1, contact: 0.08, M, T: 2, seed: 8 });
      stepThinBath(b, 2);
      let e = 0;
      for (let i = 0; i < 6000; i++) {
        stepThinBath(b, 0.04);
        e += 0.5 * M * (b.VX * b.VX + b.VY * b.VY);
      }
      expect(Math.abs(e / 6000 / 2 - 1)).toBeLessThan(0.1);
    }
  });

  it('has a spread and a velocity correlation that give the same diffusion constant, kT over the friction', () => {
    const b = createThinBath({ n: 240, side: 1, contact: 0.08, M: 12, T: 1, seed: 2 });
    const friction = bathFriction(b);
    const tau = b.M / friction;
    const dt = tau / 8;
    const speeds = createLagTracker('correlation', dt, Array.from({ length: 49 }, (_, i) => i));
    const places = createLagTracker('displacement', dt, [80]);
    for (let i = 0; i < 50_000; i++) {
      stepThinBath(b, dt);
      pushSample(speeds, b.VX, b.VY);
      pushSample(places, b.X, b.Y);
    }
    const c = lagPoints(speeds);
    const kubo = runningIntegral(c.map((p) => p.mean), dt)[48];
    const spread = lagPoints(places)[0].mean / (4 * 80 * dt * (1 - 1 / 10));
    expect(Math.abs(kubo * friction - 1)).toBeLessThan(0.15);
    expect(Math.abs(spread * friction - 1)).toBeLessThan(0.15);
    expect(Math.abs(kubo / spread - 1)).toBeLessThan(0.15);
    // The correlation starts at kT/M and falls by e in a time τ.
    expect(Math.abs(c[0].mean * 12 - 1)).toBeLessThan(0.06);
    expect(Math.abs(c[8].mean / c[0].mean - Math.exp(-1))).toBeLessThan(0.06);
  });

  it('has D/μ = kT, for two sizes and two temperatures', () => {
    for (const [T, contact] of [
      [0.6, 0.06],
      [2, 0.11],
    ]) {
      const e = createEinsteinTrial(T, contact, 17);
      for (let i = 0; i < 400; i++) runEinsteinTrial(e);
      const r = einsteinResult(e);
      expect(Math.abs(r.ratio / T - 1)).toBeLessThan(0.18);
      expect(Math.abs(r.ratio - T)).toBeLessThan(4 * r.rError);
      expect(Math.abs(r.mobility * bathFriction(e.left) - 1)).toBeLessThan(0.15);
    }
  });

  it('loses a kick at the rate the friction says', () => {
    const b = createThinBath({ n: 240, side: 1, contact: 0.08, M: 12, T: 1, seed: 5 });
    const tau = b.M / bathFriction(b);
    let kept = 0;
    for (let k = 0; k < 400; k++) {
      stepThinBath(b, 4 * tau);
      const sign = k % 2 ? 1 : -1;
      b.VX += sign * 0.8;
      stepThinBath(b, tau);
      kept += (sign * b.VX) / 0.8 / 400;
    }
    expect(Math.abs(kept - Math.exp(-1))).toBeLessThan(0.07);
  });
});

describe('Langevin motion', () => {
  it('has the exact variance: ballistic, then diffusive', () => {
    expect(langevinVariance(0.001, 2, 1) / ((2 / 1) * 0.001 ** 2)).toBeCloseTo(1, 2);
    expect(langevinVariance(1000, 2, 1) / (2 * 2 * 999)).toBeCloseTo(1, 6);
    expect(langevinVariance(3, 2, 0)).toBe(12);
    for (const dt of [0.1, 1, 5]) {
      const rng = makeRng(3);
      const path = langevinPath(40_000, dt, 0.5, 1, rng);
      for (const stride of [1, 4]) {
        let s = 0;
        let n = 0;
        for (let i = stride; i < path.x.length; i++) {
          s += (path.x[i] - path.x[i - stride]) ** 2;
          n++;
        }
        expect(Math.abs(s / n / langevinVariance(stride * dt, 0.5, 1) - 1)).toBeLessThan(0.06);
      }
    }
  });

  it('gives a zigzag whose length grows as one over the root of the interval, then stops growing', () => {
    const path = langevinPath(1 << 16, 1 / 16, 1, 1, makeRng(9));
    for (const stride of [1, 16, 256, 1024]) {
      const z = zigzagLength(path, stride);
      expect(Math.abs(z.length / z.pieces / meanPiece(stride / 16, 1, 1) - 1)).toBeLessThan(stride > 500 ? 0.2 : 0.06);
    }
    // Four times finer, twice as long; but not below the memory time.
    expect((4 * meanPiece(25, 1, 1)) / meanPiece(100, 1, 1)).toBeCloseTo(2, 1);
    expect((4 * meanPiece(0.0025, 1, 1)) / meanPiece(0.01, 1, 1)).toBeCloseTo(1, 2);
  });

  it('keeps a trapped grain at the spread kT/κ, with a correlation that fades at the trap rate', () => {
    const rng = makeRng(1);
    const variance = 2.5;
    let x = 0;
    let s = 0;
    let c = 0;
    const n = 100_000;
    for (let i = 0; i < n; i++) {
      const next = trapStep(x, 1, 0.5, 1, variance, rng);
      s += (next - 1) ** 2 / n;
      c += ((next - 1) * (x - 1)) / n;
      x = next;
    }
    expect(Math.abs(s / variance - 1)).toBeLessThan(0.04);
    expect(Math.abs(c / s - Math.exp(-0.5))).toBeLessThan(0.02);
  });

  it('spaces logarithmic lags without repeats', () => {
    const lags = logLags(100, 12);
    expect(lags[0]).toBe(1);
    expect(lags[lags.length - 1]).toBe(100);
    expect(new Set(lags).size).toBe(lags.length);
  });
});

describe('grains in water', () => {
  it('uses the viscosity of water', () => {
    expect(waterViscosity(293.15)).toBeGreaterThan(0.99e-3);
    expect(waterViscosity(293.15)).toBeLessThan(1.01e-3);
    expect(Math.abs(waterViscosity(323.15) / 0.547e-3 - 1)).toBeLessThan(0.03);
  });

  it('moves a half-micrometre sphere as Stokes and Einstein say', () => {
    // 0.43 µm²/s for a radius of 0.5 µm at 20 °C.
    expect(stokesEinstein(293.15, 1.002e-3, 0.5e-6) * 1e12).toBeCloseTo(0.428, 2);
  });

  it('recovers Avogadro’s number without bias', () => {
    const rng = makeRng(77);
    const o = { T: 293.15, viscosity: waterViscosity(293.15), radius: 0.4e-6, dt: 30 };
    const s = Math.sqrt(2 * stokesEinstein(o.T, o.viscosity, o.radius) * o.dt);
    const found: number[] = [];
    let within = 0;
    for (let k = 0; k < 4000; k++) {
      let sum = 0;
      for (let i = 0; i < 40; i++) sum += (s * rng.gaussian()) ** 2;
      const r = perrinEstimate({ ...o, sumSquares: sum, count: 40 });
      found.push(r.number / N_A);
      if (Math.abs(r.number - N_A) < r.error) within++;
    }
    const [mean, error] = meanWithError(found);
    expect(Math.abs(mean - 1)).toBeLessThan(3.5 * error + 0.002);
    expect(within / 4000).toBeGreaterThan(0.62);
    expect(within / 4000).toBeLessThan(0.76);
    expect(perrinEstimate({ ...o, sumSquares: 0, count: 0 }).number).toBeNaN();
  });

  it('settles into a layer of height kT over the net weight, and D over the falling speed is the same height', () => {
    const s = settling({ T: 293.15, viscosity: 1e-3, radius: 0.212e-6, excess: 200, gravity: 9.81 });
    expect(s.D / s.speed / s.height).toBeCloseTo(1, 12);
    expect(s.height * 1e6).toBeGreaterThan(45);
    expect(s.height * 1e6).toBeLessThan(60);
    expect(settling({ T: 293.15, viscosity: 1e-3, radius: 0.2e-6, excess: 200, gravity: 0 }).height).toBe(Infinity);
  });
});

describe('a layer of grains', () => {
  it('has the mean height of an exponential cut off at the top, and the height can be read back', () => {
    for (const h of [3.8, 8, 52, 200, 900]) expect(layerHeight(layerMean(h, 200), 200) / h).toBeCloseTo(1, 5);
    expect(layerMean(2, 200)).toBeCloseTo(2, 8);
    expect(layerMean(Infinity, 200)).toBe(100);
    expect(layerMean(1e7, 200)).toBeCloseTo(100, 2);
    expect(layerHeight(100, 200)).toBe(Infinity);
    expect(layerHeight(0, 200)).toBeNaN();
  });
});

describe('diffusion', () => {
  it('takes the textbook times', () => {
    expect(diffusionTime(10e-6, 2e-9)).toBeCloseTo(0.025, 10);
    expect(diffusionTime(1, 2e-9) / (365.25 * 86400)).toBeCloseTo(7.92, 1);
  });

  it('solves the diffusion equation: a Gaussian of variance 2Dt, and nothing lost', () => {
    const f = createField(200, 100, 3);
    f.u[99] = f.u[100] = 0.5;
    const t = 20;
    stepField(f, t);
    let total = 0;
    let variance = 0;
    for (let i = 0; i < 200; i++) {
      const x = (i + 0.5) * 0.5 - 50;
      total += f.u[i];
      variance += x * x * f.u[i];
      const exact = (Math.exp((-x * x) / (4 * 3 * t)) / Math.sqrt(4 * Math.PI * 3 * t)) * 0.5;
      expect(Math.abs(f.u[i] - exact)).toBeLessThan(2e-4);
    }
    expect(total).toBeCloseTo(1, 12);
    expect(Math.abs(variance / (2 * 3 * t) - 1)).toBeLessThan(0.01);
  });

  it('relaxes with a drift to the exponential in which drift and diffusion balance', () => {
    const f = createField(80, 8, 1, -0.5);
    f.u.fill(1);
    stepField(f, 120);
    for (let i = 0; i < 79; i++) expect(f.u[i + 1] / f.u[i]).toBeCloseTo(Math.exp(-0.5 * 0.1), 6);
    expect(Math.abs(fieldFlux(f, 4))).toBeLessThan(1e-8);
  });

  it('has walkers that spread as 2Dt and cross a line as Fick says', () => {
    const w = createWalkers(6000, 120, 60, 2000, 6);
    const f = createField(120, 120, 2000);
    for (let i = 0; i < 6000; i++) {
      addWalker(w, 60, 30);
    }
    f.u[59] = f.u[60] = 3000;
    const before = f.through[79];
    let net = 0;
    for (let s = 0; s < 40; s++) {
      net += stepWalkers(w, 0.001, 80);
      stepField(f, 0.001);
    }
    let v = 0;
    for (let i = 0; i < w.n; i++) v += (w.x[i] - 60) ** 2 / w.n;
    expect(Math.abs(v / (2 * 2000 * 0.04) - 1)).toBeLessThan(0.06);
    const fick = f.through[79] - before;
    expect(Math.abs(net - fick)).toBeLessThan(5 * Math.sqrt(fick));
    expect(fieldFlux(f, 80)).toBeGreaterThan(0);
    expect(addWalker(w, 1, 1)).toBe(false);
  });

  it('has drifting walkers that reach the Boltzmann distribution', () => {
    const w = createWalkers(3000, 10, 1, 1, 12, -1);
    for (let i = 0; i < 3000; i++) addWalker(w, 10 * w.rng.uniform(), 0.5);
    for (let s = 0; s < 4000; s++) stepWalkers(w, 0.005);
    const mean = w.x.reduce((a, b) => a + b, 0) / 3000;
    // ⟨x⟩ of e^{−x} on [0, 10].
    const exact = 1 - 10 / (Math.exp(10) - 1);
    expect(Math.abs(mean / exact - 1)).toBeLessThan(0.06);
  });

  it('gets out of a strip in the time L²/2D, on average', () => {
    const e = createEscape(3000, 5);
    while (e.inside > 0 && e.t < 30) stepEscape(e, 0.01);
    const [mean, error] = meanWithError(e.times);
    expect(e.times.length).toBe(3000);
    expect(Math.abs(mean - 1)).toBeLessThan(3.5 * error);
  });
});

describe('coming home', () => {
  it('knows the first few chances', () => {
    expect(returnChances(1, 3)[1]).toBeCloseTo(1 / 2, 12);
    expect(returnChances(1, 3)[2]).toBeCloseTo(1 / 2 + 1 / 8, 12);
    expect(returnChances(2, 3)[1]).toBeCloseTo(1 / 4, 12);
    expect(returnChances(3, 3)[1]).toBeCloseTo(1 / 6, 12);
    // Six and ninety of the 36² four-step walks: 90/1296 less those already home once.
    expect(returnChances(3, 3)[2]).toBeCloseTo(1 / 6 + 90 / 1296 - 1 / 36, 12);
  });

  it('finds Pólya’s constant, and only in three dimensions does the chance stop short of 1', () => {
    expect(polyaConstant()).toBeCloseTo(0.340537, 5);
    expect(returnChances(1, 1000)[1000]).toBeGreaterThan(0.98);
    expect(returnChances(3, 1000)[1000]).toBeLessThan(0.3405);
    expect(returnChances(3, 1000)[1000]).toBeGreaterThan(0.325);
  });

  it('agrees with simulated walks', () => {
    for (const d of [1, 2, 3] as const) {
      const w = createLatticeWalks(d, 8000, 40 + d);
      for (let s = 0; s < 400; s++) stepLatticeWalks(w);
      const exact = returnChances(d, 200)[200];
      expect(Math.abs(w.returned / 8000 - exact)).toBeLessThan(3.5 * Math.sqrt((exact * (1 - exact)) / 8000));
    }
  });
});

describe('a membrane', () => {
  it('lets the small ones even out and keeps the big ones back', () => {
    const m = createMembrane({ left: 400, right: 0, bigLeft: 100, bigRight: 0, channels: 8, free: false, seed: 1 });
    for (let s = 0; s < 12_000; s++) stepMembrane(m, 0.004);
    let small = 0;
    let big = 0;
    for (let i = 0; i < m.n; i++) {
      if (m.x[i] >= m.at) continue;
      if (m.big[i]) big++;
      else small++;
    }
    expect(big).toBe(100);
    expect(Math.abs(small - 200)).toBeLessThan(45);
    expect(inChannel(m, 1 / 16)).toBe(true);
    expect(inChannel(m, 1 / 8)).toBe(false);
    expect(inChannel({ ...m, channels: 0 }, 0.5)).toBe(false);
  });

  it('slides until the two sides are equally crowded', () => {
    const m = createMembrane({ left: 0, right: 0, bigLeft: 90, bigRight: 30, channels: 0, free: true, seed: 3 });
    let mean = 0;
    for (let s = 0; s < 12_000; s++) {
      stepMembrane(m, 0.004);
      if (s >= 4000) mean += m.at / m.width / 8000;
    }
    const exact = slidingMembrane(90, 30);
    expect(Math.abs(mean - exact.mean)).toBeLessThan(0.03);
    expect(slidingMembrane(0, 0).mean).toBe(0.5);
    let left = 0;
    for (let i = 0; i < m.n; i++) if (m.x[i] < m.at) left++;
    expect(left).toBe(90);
  });
});

describe('spectra and noise', () => {
  it('puts the whole mean square into the spectrum, with the corner where the trap says', () => {
    const rng = makeRng(21);
    const dt = 0.05;
    const tau = 0.4;
    const variance = 3;
    const average = new Float64Array(513);
    let x = 0;
    for (let w = 0; w < 150; w++) {
      const s = new Float64Array(1024);
      for (let i = 0; i < 1024; i++) s[i] = x = trapStep(x, 0, dt, tau, variance, rng);
      const p = periodogram(s, dt);
      let power = 0;
      let square = 0;
      for (let k = 0; k <= 512; k++) {
        power += p[k] / (1024 * dt);
        average[k] += p[k] / 150;
      }
      for (const v of s) square += (v * v) / 1024;
      expect(power).toBeCloseTo(square, 8);
    }
    const at = (f: number) => {
      const k = Math.round(f * 1024 * dt);
      let s = 0;
      for (let j = k - 3; j <= k + 3; j++) s += average[j] / 7;
      return s;
    };
    const corner = 1 / (2 * Math.PI * tau);
    for (const f of [0.1, corner, 3, 8]) expect(Math.abs(at(f) / sampledLorentzian(f, dt, tau, variance) - 1)).toBeLessThan(0.12);
    expect(lorentzian(corner, tau, variance) / lorentzian(0, tau, variance)).toBeCloseTo(0.5, 12);
    expect(sampledLorentzian(0.1, 0.001, tau, variance) / lorentzian(0.1, tau, variance)).toBeCloseTo(1, 3);
  });

  it('gives 12.9 µV for a megohm over 10 kHz at 300 K', () => {
    expect(Math.sqrt(johnsonSquare(1e6, 300, 1e4)) * 1e6).toBeCloseTo(12.87, 2);
  });

  it('recovers Boltzmann’s constant from the slope, whatever the amplifier adds', () => {
    const rng = makeRng(8);
    const slopes: number[] = [];
    for (let k = 0; k < 60; k++) {
      const points = [1e5, 3e5, 6e5, 1e6].map((R) => {
        const r = johnsonReading({ R, T: 300, band: 1e4, duration: 0.2, amplifier: 4e-11 }, rng);
        return { x: R, y: r.square, error: r.error };
      });
      slopes.push(fitLine(points).slope / (4 * 300 * 1e4));
    }
    const [mean, error] = meanWithError(slopes);
    expect(Math.abs(mean / K_B - 1)).toBeLessThan(3.5 * (error / K_B) + 0.01);
    // A narrow band gives each reading an error of a fifth; the average of many fits is still right.
    const rough: number[] = [];
    for (let k = 0; k < 800; k++) {
      const points = [1e5, 3e5, 1e6, 3e6, 1e7].map((R) => {
        const r = johnsonReading({ R, T: 300, band: 100, duration: 0.2, amplifier: 0 }, rng);
        return { x: R, y: r.square, error: r.error };
      });
      rough.push(fitNoise(points).slope / (4 * 300 * 100));
    }
    expect(Math.abs(meanWithError(rough)[0] / K_B - 1)).toBeLessThan(0.03);
    expect(fitNoise([]).slope).toBeNaN();
    expect(fitLine([{ x: 1, y: 1, error: 1 }]).slope).toBeNaN();
  });
});

describe('a flashing ratchet', () => {
  const shape = { V: 10, peak: 0.2, load: 0 };

  it('has a sawtooth that is low at 0 and high at the peak', () => {
    expect(sawtooth(0, shape)).toBe(0);
    expect(sawtooth(3.2, shape)).toBeCloseTo(10, 10);
    expect(sawtooth(-0.4, shape)).toBeCloseTo(5, 10);
  });

  it('predicts no drift when static, or symmetric, or off, and a forward one when it flashes', () => {
    expect(Math.abs(ratchetPrediction(shape, 0.1, 0).shift)).toBeLessThan(1e-7);
    expect(Math.abs(ratchetPrediction({ ...shape, peak: 0.5 }, 0.1, 0.05).shift)).toBeLessThan(1e-7);
    expect(Math.abs(ratchetPrediction(shape, 0, 0.1).shift)).toBeLessThan(1e-7);
    const flashing = ratchetPrediction(shape, 0.15, 0.04);
    expect(flashing.shift).toBeGreaterThan(0.1);
    expect(ratchetPrediction({ ...shape, peak: 0.8 }, 0.15, 0.04).shift).toBeCloseTo(-flashing.shift, 4);
    expect(flashing.energyIn).toBeGreaterThan(0);
    // With the sawtooth off a load simply drags: shift = −load × time.
    expect(ratchetPrediction({ V: 0, peak: 0.2, load: 3 }, 0.05, 0.05).shift).toBeCloseTo(-0.3, 3);
  });

  it('never does more work than switching puts in', () => {
    for (const load of [0.5, 1, 2]) {
      const r = ratchetPrediction({ ...shape, load }, 0.15, 0.04);
      expect(r.shift * load).toBeLessThan(r.energyIn);
    }
  });

  it('moves simulated walkers as predicted', () => {
    const n = 1500;
    const dt = 2e-4;
    const cycles = 16;
    for (const flashing of [true, false]) {
      const x = new Float64Array(n);
      const rng = makeRng(flashing ? 4 : 5);
      let on = 0;
      const cycle = (off: number) => {
        for (let s = 0; s < Math.round(0.12 / dt); s++) stepRatchet(x, shape, true, dt, rng);
        for (let s = 0; s < Math.round(off / dt); s++) stepRatchet(x, shape, false, dt, rng);
      };
      cycle(flashing ? 0.04 : 0);
      on = ratchetEnergy(x, shape);
      const start = x.slice();
      for (let k = 0; k < cycles; k++) cycle(flashing ? 0.04 : 0);
      const [shift, error] = meanWithError(x.map((v, i) => (v - start[i]) / cycles));
      const exact = ratchetPrediction(shape, 0.12, flashing ? 0.04 : 0).shift;
      if (flashing) {
        expect(shift).toBeGreaterThan(0);
        expect(Math.abs(shift - exact)).toBeLessThan(4 * error + 0.04 * exact);
        expect(on).toBeGreaterThan(0);
      } else {
        expect(Math.abs(shift)).toBeLessThan(4 * error + 1e-4);
      }
    }
  });
});
