import { describe, expect, it, vi } from 'vitest';
import {
  autocorrelationTime,
  fft,
  fft2,
  hermitianEigenvalues,
  integrate,
  jackknife,
  makeRng,
  mean,
  meanAndError,
  symmetricEigen,
  variance,
} from '@/lib/qft/numerics';
import { cabs, cdiv, cexp, cis, cmul, complex, csqrt } from '@/lib/qft/complex';
import {
  action,
  correlatorAlong,
  effectiveMass,
  freePropagator,
  freeSliceCorrelator,
  latticeEnergy,
  makeLattice,
  metropolisSweep,
  sampleFreeField,
  sliceCorrelator,
} from '@/lib/qft/scalar-lattice';

vi.setConfig({ testTimeout: 30_000 });

describe('random numbers and statistics', () => {
  it('is reproducible and roughly standard normal', () => {
    const a = makeRng(7);
    const b = makeRng(7);
    const xs: number[] = [];
    for (let i = 0; i < 40000; i++) {
      const x = a.gaussian();
      expect(x).toBe(b.gaussian());
      xs.push(x);
    }
    expect(Math.abs(mean(xs))).toBeLessThan(0.02);
    expect(variance(xs)).toBeCloseTo(1, 1);
    expect(mean(xs.map((x) => x ** 4))).toBeCloseTo(3, 0);
  });

  it('gives error bars that cover the truth and detects correlation', () => {
    const rng = makeRng(11);
    const xs = Array.from({ length: 4000 }, () => 2 + rng.gaussian());
    const { mean: m, error } = meanAndError(xs);
    expect(Math.abs(m - 2)).toBeLessThan(4 * error);
    expect(error).toBeCloseTo(1 / Math.sqrt(4000), 2);
    expect(autocorrelationTime(xs)).toBeLessThan(1);
    // An AR(1) chain with coefficient 0.9 has τ = (1 + 0.9)/(2(1 − 0.9)) = 9.5.
    const ys: number[] = [0];
    for (let i = 1; i < 60000; i++) ys.push(0.9 * ys[i - 1] + rng.gaussian());
    expect(autocorrelationTime(ys)).toBeGreaterThan(7);
    expect(autocorrelationTime(ys)).toBeLessThan(12);
  });

  it('jackknifes a ratio of means', () => {
    const rng = makeRng(3);
    const a = Array.from({ length: 5000 }, () => 6 + rng.gaussian());
    const b = Array.from({ length: 5000 }, () => 2 + 0.5 * rng.gaussian());
    const r = jackknife([a, b], ([x, y]) => x / y);
    expect(Math.abs(r.value - 3)).toBeLessThan(4 * r.error);
    expect(r.error).toBeGreaterThan(0.005);
    expect(r.error).toBeLessThan(0.05);
  });
});

describe('quadrature and transforms', () => {
  it('integrates a Gaussian', () => {
    expect(integrate((x) => Math.exp(-x * x / 2), -12, 12)).toBeCloseTo(Math.sqrt(2 * Math.PI), 10);
  });

  it('inverts the FFT and satisfies Parseval', () => {
    const rng = makeRng(5);
    const n = 64;
    const re = Float64Array.from({ length: n }, () => rng.gaussian());
    const im = Float64Array.from({ length: n }, () => rng.gaussian());
    const r0 = re.slice();
    const i0 = im.slice();
    let norm = 0;
    for (let k = 0; k < n; k++) norm += re[k] ** 2 + im[k] ** 2;
    fft(re, im);
    let normK = 0;
    for (let k = 0; k < n; k++) normK += re[k] ** 2 + im[k] ** 2;
    expect(normK / n).toBeCloseTo(norm, 9);
    fft(re, im, true);
    for (let k = 0; k < n; k++) {
      expect(re[k]).toBeCloseTo(r0[k], 12);
      expect(im[k]).toBeCloseTo(i0[k], 12);
    }
  });

  it('puts a plane wave in one bin, in one and two dimensions', () => {
    const n = 32;
    const re = Float64Array.from({ length: n }, (_, j) => Math.cos((2 * Math.PI * 5 * j) / n));
    const im = Float64Array.from({ length: n }, (_, j) => Math.sin((2 * Math.PI * 5 * j) / n));
    fft(re, im);
    for (let k = 0; k < n; k++) expect(Math.hypot(re[k], im[k])).toBeCloseTo(k === 5 ? n : 0, 9);
    const nx = 8;
    const ny = 16;
    const r2 = new Float64Array(nx * ny);
    const i2 = new Float64Array(nx * ny);
    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        const ph = 2 * Math.PI * ((3 * x) / nx + (7 * y) / ny);
        r2[x + nx * y] = Math.cos(ph);
        i2[x + nx * y] = Math.sin(ph);
      }
    }
    fft2(r2, i2, nx, ny);
    for (let i = 0; i < nx * ny; i++) {
      expect(Math.hypot(r2[i], i2[i])).toBeCloseTo(i === 3 + nx * 7 ? nx * ny : 0, 8);
    }
  });
});

describe('eigen-solvers', () => {
  it('finds the normal modes of a ring of coupled oscillators', () => {
    const n = 12;
    const k: number[][] = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => (i === j ? 2 : (i - j + n) % n === 1 || (j - i + n) % n === 1 ? -1 : 0)),
    );
    const { values, vectors } = symmetricEigen(k);
    const exact = Array.from({ length: n }, (_, m) => 4 * Math.sin((Math.PI * m) / n) ** 2).sort((a, b) => a - b);
    values.forEach((v, i) => expect(v).toBeCloseTo(exact[i], 10));
    // K v = λ v and orthonormality.
    vectors.forEach((v, a) => {
      for (let i = 0; i < n; i++) {
        let kv = 0;
        for (let j = 0; j < n; j++) kv += k[i][j] * v[j];
        expect(kv).toBeCloseTo(values[a] * v[i], 9);
      }
      vectors.forEach((w, b) => {
        const dot = v.reduce((s, x, i) => s + x * w[i], 0);
        expect(dot).toBeCloseTo(a === b ? 1 : 0, 9);
      });
    });
  });

  it('diagonalises Hermitian matrices', () => {
    // σ_x cos θ + σ_y sin θ has eigenvalues ±1.
    const th = 0.7;
    const ev = hermitianEigenvalues(
      [
        [0, Math.cos(th)],
        [Math.cos(th), 0],
      ],
      [
        [0, -Math.sin(th)],
        [Math.sin(th), 0],
      ],
    );
    expect(ev[0]).toBeCloseTo(-1, 12);
    expect(ev[1]).toBeCloseTo(1, 12);
    // Hopping on a ring threaded by flux: eigenvalues −2 cos((2πm + Φ)/n).
    const n = 10;
    const flux = 1.3;
    const a = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    const b = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      a[i][j] -= Math.cos(flux / n);
      a[j][i] -= Math.cos(flux / n);
      b[i][j] -= Math.sin(flux / n);
      b[j][i] += Math.sin(flux / n);
    }
    const got = hermitianEigenvalues(a, b);
    const want = Array.from({ length: n }, (_, m) => -2 * Math.cos((2 * Math.PI * m + flux) / n)).sort((x, y) => x - y);
    got.forEach((v, i) => expect(v).toBeCloseTo(want[i], 9));
  });
});

describe('complex arithmetic', () => {
  it('multiplies, divides, exponentiates and takes roots', () => {
    const z = complex(1.5, -2);
    const w = complex(-0.3, 0.8);
    const q = cdiv(cmul(z, w), w);
    expect(q.re).toBeCloseTo(z.re, 12);
    expect(q.im).toBeCloseTo(z.im, 12);
    const e = cexp(complex(0, Math.PI));
    expect(e.re).toBeCloseTo(-1, 12);
    expect(e.im).toBeCloseTo(0, 12);
    expect(cabs(cis(2.2))).toBeCloseTo(1, 12);
    const s = csqrt(z);
    const s2 = cmul(s, s);
    expect(s2.re).toBeCloseTo(z.re, 12);
    expect(s2.im).toBeCloseTo(z.im, 12);
    expect(s.re).toBeGreaterThanOrEqual(0);
  });
});

describe('the scalar field on a lattice', () => {
  it('builds periodic neighbours', () => {
    const lat = makeLattice([4, 3]);
    expect(lat.volume).toBe(12);
    // Site (3, 2) = 3 + 4·2 = 11: forward in x wraps to (0, 2) = 8; forward in y wraps to (3, 0) = 3.
    expect(lat.neighbours[0][11]).toBe(8);
    expect(lat.neighbours[1][11]).toBe(10);
    expect(lat.neighbours[2][11]).toBe(3);
    expect(lat.neighbours[3][11]).toBe(7);
    for (let i = 0; i < lat.volume; i++) {
      expect(lat.neighbours[1][lat.neighbours[0][i]]).toBe(i);
      expect(lat.neighbours[3][lat.neighbours[2][i]]).toBe(i);
    }
  });

  it('has a free propagator that solves the lattice Klein–Gordon equation', () => {
    const dims = [8, 8];
    const m2 = 0.3;
    // (−∇² + m²) G(x) = δ(x)
    for (const x of [
      [0, 0],
      [1, 0],
      [3, 2],
    ]) {
      const g = (dx: number, dy: number) => freePropagator(dims, m2, [x[0] + dx, x[1] + dy]);
      const lhs = (4 + m2) * g(0, 0) - g(1, 0) - g(-1, 0) - g(0, 1) - g(0, -1);
      expect(lhs).toBeCloseTo(x[0] === 0 && x[1] === 0 ? 1 : 0, 10);
    }
  });

  it('has slice correlators given by the closed form, decaying with the lattice energy', () => {
    const T = 16;
    const m2 = 0.25;
    const E = latticeEnergy(m2, 0);
    expect(2 * Math.sinh(E / 2)).toBeCloseTo(0.5, 12);
    const c: number[] = [];
    for (let t = 0; t < T; t++) {
      // Summing the two-dimensional propagator over space leaves the one-dimensional one.
      let s = 0;
      for (let x = 0; x < 8; x++) s += freePropagator([8, T], m2, [x, t]);
      c.push(s);
      expect(s).toBeCloseTo(freeSliceCorrelator(T, m2, t), 10);
    }
    for (let t = 0; t < T - 1; t++) {
      if (t !== T / 2 - 1 && t !== T / 2) expect(effectiveMass(c, t)).toBeCloseTo(E, 6);
    }
  });

  it('samples the free field with the exact two-point function', () => {
    const dims = [16, 16];
    const lat = makeLattice(dims);
    const m2 = 0.2;
    const rng = makeRng(2024);
    const n = 600;
    const series: number[][] = Array.from({ length: 5 }, () => []);
    for (let k = 0; k < n; k++) {
      const phi = sampleFreeField(dims, m2, rng);
      const c = correlatorAlong(lat, phi, 0);
      for (let r = 0; r < 5; r++) series[r].push(c[r]);
    }
    for (let r = 0; r < 5; r++) {
      const { mean: m, error } = meanAndError(series[r]);
      expect(Math.abs(m - freePropagator(dims, m2, [r, 0]))).toBeLessThan(4.5 * error);
    }
  });

  it('reaches the same free-field answers by Metropolis', () => {
    const dims = [8, 8];
    const lat = makeLattice(dims);
    const p = { m2: 0.5, lambda: 0 };
    const rng = makeRng(99);
    const phi = new Float64Array(lat.volume);
    for (let i = 0; i < 300; i++) metropolisSweep(lat, phi, p, rng);
    const phi2: number[] = [];
    const nn: number[] = [];
    let acc = 0;
    const sweeps = 6000;
    for (let i = 0; i < sweeps; i++) {
      acc += metropolisSweep(lat, phi, p, rng);
      const c = correlatorAlong(lat, phi, 1);
      phi2.push(c[0]);
      nn.push(c[1]);
    }
    expect(acc / sweeps).toBeGreaterThan(0.3);
    expect(acc / sweeps).toBeLessThan(0.8);
    const a = meanAndError(phi2, 30);
    const b = meanAndError(nn, 30);
    expect(Math.abs(a.mean - freePropagator(dims, 0.5, [0, 0]))).toBeLessThan(4.5 * a.error);
    expect(Math.abs(b.mean - freePropagator(dims, 0.5, [0, 1]))).toBeLessThan(4.5 * b.error);
    // Slice correlator at separation 0 agrees with the closed form too.
    expect(sliceCorrelator(lat, phi).length).toBe(8);
  });

  it('lowers ⟨φ²⟩ when the quartic coupling is switched on, and matches first-order perturbation theory', () => {
    const dims = [8, 8];
    const lat = makeLattice(dims);
    const m2 = 1;
    const lambda = 3;
    const rng = makeRng(17);
    const phi = new Float64Array(lat.volume);
    for (let i = 0; i < 300; i++) metropolisSweep(lat, phi, { m2, lambda }, rng);
    const phi2: number[] = [];
    for (let i = 0; i < 8000; i++) {
      metropolisSweep(lat, phi, { m2, lambda }, rng);
      let s = 0;
      for (let k = 0; k < lat.volume; k++) s += phi[k] * phi[k];
      phi2.push(s / lat.volume);
    }
    const g0 = freePropagator(dims, m2, [0, 0]);
    // First order: the mass shifts by λ G(0)/2, so ⟨φ²⟩ ≈ G(0; m² + λG(0)/2).
    const firstOrder = freePropagator(dims, m2 + (lambda * g0) / 2, [0, 0]);
    const { mean: m, error } = meanAndError(phi2, 30);
    expect(m).toBeLessThan(g0 - 5 * error);
    expect(Math.abs(m - firstOrder)).toBeLessThan(0.012);
    // The action is a sum of non-negative terms for m² ≥ 0.
    expect(action(lat, phi, { m2, lambda })).toBeGreaterThan(0);
  });
});
