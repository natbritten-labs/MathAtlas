import { describe, expect, it } from 'vitest';
import { integrate, makeRng, symmetricEigen } from '@/lib/qft/numerics';
import {
  binomial,
  bosonicStates,
  chainEnergy,
  coherentAmplitude,
  coherentDensity,
  coherentDensityFromNumberStates,
  coherentFieldAmplitude,
  coherentMeanQ,
  dispersion,
  evolveChain,
  exciteMode,
  fockEnergy,
  fockMomentum,
  groupVelocity,
  labelledAssignments,
  makeChain,
  makeQuantumPacket,
  modeEnergies,
  occupationOf,
  oscillatorEigenfunctions,
  packetEnergy,
  packetEnergyDensity,
  poissonWeights,
  rightMovingMomenta,
  stiffnessMatrix,
  vacuumFieldSigma,
  zeroPointEnergy,
  zeroPointEnergyPerSite,
  type Boundary,
  type Chain,
} from '@/lib/qft/oscillators';

function randomState(n: number, seed: number) {
  const rng = makeRng(seed);
  const q = new Float64Array(n);
  const p = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    q[i] = rng.gaussian();
    p[i] = rng.gaussian();
  }
  return { q, p };
}

function applyK(chain: Chain, v: ArrayLike<number>): number[] {
  const K = stiffnessMatrix(chain.n, chain.m2, chain.boundary);
  return K.map((row) => row.reduce((s, a, i) => s + a * v[i], 0));
}

describe('the chain: stiffness matrix, modes and dispersion', () => {
  it('ring eigenvalues are m² + 4 sin²(πj/N)', () => {
    for (const [n, m2] of [
      [4, 0],
      [9, 0.3],
      [16, 1.5],
    ] as const) {
      const values = symmetricEigen(stiffnessMatrix(n, m2, 'ring'), false).values;
      const expected = Array.from({ length: n }, (_, j) => m2 + 4 * Math.sin((Math.PI * j) / n) ** 2).sort(
        (a, b) => a - b
      );
      values.forEach((v, i) => expect(v).toBeCloseTo(expected[i], 10));
    }
  });

  it('fixed-end eigenvalues are m² + 4 sin²(πj/(2(N+1)))', () => {
    for (const [n, m2] of [
      [5, 0],
      [12, 0.7],
    ] as const) {
      const values = symmetricEigen(stiffnessMatrix(n, m2, 'fixed'), false).values;
      const expected = Array.from(
        { length: n },
        (_, j) => m2 + 4 * Math.sin((Math.PI * (j + 1)) / (2 * (n + 1))) ** 2
      );
      values.forEach((v, i) => expect(v).toBeCloseTo(expected[i], 10));
    }
  });

  it('the listed modes are eigenvectors of the stiffness matrix with eigenvalue ω²', () => {
    for (const boundary of ['ring', 'fixed'] as Boundary[]) {
      for (const n of [7, 12]) {
        const chain = makeChain(n, 0.4, boundary);
        expect(chain.modes).toHaveLength(n);
        chain.modes.forEach((mode, j) => {
          expect(mode.omega).toBeCloseTo(dispersion(mode.k, 0.4), 12);
          const { q } = exciteMode(chain, j, 1);
          const Kq = applyK(chain, q);
          for (let x = 0; x < n; x++) expect(Kq[x]).toBeCloseTo(mode.omega ** 2 * q[x], 10);
        });
      }
    }
  });

  it('has no gap without pinning springs and a gap m with them', () => {
    expect(dispersion(0, 0)).toBe(0);
    expect(dispersion(0, 0.49)).toBeCloseTo(0.7, 12);
    // long waves: ω² → k² + m², the relativistic relation
    expect(dispersion(0.01, 0.25) ** 2).toBeCloseTo(0.01 ** 2 + 0.25, 8);
    // group velocity is the derivative of the dispersion relation
    const h = 1e-5;
    for (const k of [0.3, 1.1, 2.5]) {
      expect(groupVelocity(k, 0.3)).toBeCloseTo((dispersion(k + h, 0.3) - dispersion(k - h, 0.3)) / (2 * h), 7);
    }
  });

  it('mode energies add up to the total energy', () => {
    for (const boundary of ['ring', 'fixed'] as Boundary[]) {
      for (const [n, m2] of [
        [8, 0],
        [13, 0.6],
        [2, 0.2],
      ] as const) {
        const chain = makeChain(n, m2, boundary);
        const { q, p } = randomState(n, 11 + n);
        const total = modeEnergies(chain, q, p).reduce((a, b) => a + b, 0);
        expect(total).toBeCloseTo(chainEnergy(chain, q, p), 9);
      }
    }
  });

  it('exciting one mode puts all the energy in that mode', () => {
    for (const boundary of ['ring', 'fixed'] as Boundary[]) {
      const chain = makeChain(12, 0.5, boundary);
      for (const j of [0, 3, 7, 11]) {
        const { q, p } = exciteMode(chain, j, 0.8);
        const e = modeEnergies(chain, q, p);
        const total = chainEnergy(chain, q, p);
        expect(total).toBeGreaterThan(0);
        e.forEach((v, i) => expect(v).toBeCloseTo(i === j ? total : 0, 10));
      }
    }
  });

  it('a right-moving pulse has energy only at k ≥ 0, and moves right', () => {
    const chain = makeChain(32, 0, 'ring');
    const q = new Float64Array(32);
    for (let x = 0; x < 32; x++) q[x] = Math.exp(-((x - 8) ** 2) / 8);
    const p = rightMovingMomenta(chain, q);
    const e = modeEnergies(chain, q, p);
    chain.modes.forEach((mode, j) => {
      if (mode.k < -1e-9) expect(e[j]).toBeLessThan(1e-12);
    });
    const centre = (v: Float64Array) => {
      let s = 0;
      let w = 0;
      for (let x = 0; x < 32; x++) {
        s += x * v[x] * v[x];
        w += v[x] * v[x];
      }
      return s / w;
    };
    const before = centre(q);
    evolveChain(chain, q, p, 0.01, 800);
    // sound speed is 1 lattice site per unit time for long waves
    expect(centre(q) - before).toBeGreaterThan(6);
    expect(centre(q) - before).toBeLessThan(8.5);
  });
});

describe('the velocity-Verlet integrator', () => {
  it('conserves each mode’s energy to 1e-6 over many periods', () => {
    for (const boundary of ['ring', 'fixed'] as Boundary[]) {
      const chain = makeChain(12, 0.5, boundary);
      const { q, p } = randomState(12, 5);
      const before = modeEnergies(chain, q, p);
      // the slowest mode has period 2π/√0.5 ≈ 8.9; the fastest about 3
      evolveChain(chain, q, p, 5e-4, 80_000);
      const after = modeEnergies(chain, q, p);
      before.forEach((e, j) => expect(Math.abs(after[j] - e) / e).toBeLessThan(1e-6));
    }
  });

  it('conserves total energy to 1e-8 with a small step', () => {
    const chain = makeChain(10, 0.3, 'ring');
    const { q, p } = randomState(10, 9);
    const before = chainEnergy(chain, q, p);
    evolveChain(chain, q, p, 5e-5, 200_000);
    expect(Math.abs(chainEnergy(chain, q, p) - before) / before).toBeLessThan(1e-8);
  });

  it('a single mode evolves as A cos(kx − ωt) on a ring and A sin(k(x+1)) cos ωt with fixed ends', () => {
    const t = 7.5;
    const ring = makeChain(16, 0.4, 'ring');
    const j = 11;
    const a = exciteMode(ring, j, 0.6);
    evolveChain(ring, a.q, a.p, 1e-3, 7500);
    const { k, omega } = ring.modes[j];
    for (let x = 0; x < 16; x++) expect(a.q[x]).toBeCloseTo(0.6 * Math.cos(k * x - omega * t), 4);

    const fixed = makeChain(16, 0.4, 'fixed');
    const b = exciteMode(fixed, 2, 0.6);
    evolveChain(fixed, b.q, b.p, 1e-3, 7500);
    const mode = fixed.modes[2];
    for (let x = 0; x < 16; x++) {
      expect(b.q[x]).toBeCloseTo(0.6 * Math.sin(mode.k * (x + 1)) * Math.cos(mode.omega * t), 4);
    }
  });

  it('splitting a run into pieces gives the same trajectory', () => {
    const chain = makeChain(8, 0.2, 'ring');
    const a = randomState(8, 3);
    const b = { q: a.q.slice(), p: a.p.slice() };
    evolveChain(chain, a.q, a.p, 0.01, 300);
    for (let i = 0; i < 30; i++) evolveChain(chain, b.q, b.p, 0.01, 10);
    for (let x = 0; x < 8; x++) {
      expect(b.q[x]).toBeCloseTo(a.q[x], 10);
      expect(b.p[x]).toBeCloseTo(a.p[x], 10);
    }
  });
});

describe('one quantum oscillator', () => {
  it('the eigenfunctions are orthonormal', () => {
    for (const omega of [1, 0.6]) {
      const L = 14 / Math.sqrt(omega);
      for (const [a, b] of [
        [0, 0],
        [3, 3],
        [12, 12],
        [0, 2],
        [5, 7],
        [11, 12],
        [4, 9],
      ]) {
        const overlap = integrate(
          (q) => {
            const psi = oscillatorEigenfunctions(12, q, omega);
            return psi[a] * psi[b];
          },
          -L,
          L,
          4000
        );
        expect(overlap).toBeCloseTo(a === b ? 1 : 0, 9);
      }
    }
  });

  it('⟨q²⟩ = (n + ½)/ω in the nth level', () => {
    for (const omega of [1, 1.7]) {
      const L = 14 / Math.sqrt(omega);
      for (const n of [0, 1, 4, 12]) {
        const q2 = integrate((q) => q * q * oscillatorEigenfunctions(n, q, omega)[n] ** 2, -L, L, 4000);
        expect(q2).toBeCloseTo((n + 0.5) / omega, 8);
        const q1 = integrate((q) => q * oscillatorEigenfunctions(n, q, omega)[n] ** 2, -L, L, 4000);
        expect(q1).toBeCloseTo(0, 10);
      }
    }
  });
});

describe('coherent states', () => {
  it('the number distribution is Poisson with mean and variance n̄', () => {
    for (const nbar of [0, 0.5, 7, 40]) {
      const w = poissonWeights(nbar, 200);
      const total = w.reduce((a, b) => a + b, 0);
      const mean = w.reduce((a, b, n) => a + n * b, 0);
      const second = w.reduce((a, b, n) => a + n * n * b, 0);
      expect(total).toBeCloseTo(1, 12);
      expect(mean).toBeCloseTo(nbar, 10);
      expect(second - mean * mean).toBeCloseTo(nbar, 9);
    }
    expect(poissonWeights(3, 5)[2]).toBeCloseTo((Math.exp(-3) * 9) / 2, 14);
  });

  it('⟨q⟩(t) follows the classical trajectory √(2n̄/ω) cos ωt', () => {
    for (const [nbar, omega] of [
      [0, 1],
      [2.5, 1],
      [40, 0.8],
    ]) {
      for (const t of [0, 0.7, 3.1, 11]) {
        expect(coherentMeanQ(nbar, omega, t)).toBeCloseTo(coherentAmplitude(nbar, omega) * Math.cos(omega * t), 9);
      }
    }
  });

  it('the density built from number states is the moving Gaussian', () => {
    for (const [nbar, omega, t] of [
      [0, 1, 0.4],
      [3, 1, 0],
      [3, 1, 2.2],
      [12, 1.3, 5.1],
      [40, 1, 1.9],
    ]) {
      for (const q of [-6, -2.5, 0, 1.2, 4, 8]) {
        expect(coherentDensityFromNumberStates(q, nbar, omega, t)).toBeCloseTo(coherentDensity(q, nbar, omega, t), 9);
      }
    }
  });

  it('the spread stays at the vacuum value, so fuzz/amplitude = 1/(2√n̄)', () => {
    const omega = 1.3;
    const nbar = 9;
    const t = 0.9;
    const centre = coherentAmplitude(nbar, omega) * Math.cos(omega * t);
    const variance = integrate((q) => (q - centre) ** 2 * coherentDensity(q, nbar, omega, t), -15, 15, 4000);
    expect(variance).toBeCloseTo(1 / (2 * omega), 9);
    expect(Math.sqrt(variance) / coherentAmplitude(nbar, omega)).toBeCloseTo(1 / (2 * Math.sqrt(nbar)), 9);
  });
});

describe('Fock states', () => {
  it('energy and momentum add over quanta', () => {
    const chain = makeChain(8, 0.25, 'ring');
    const occ = [0, 2, 0, 0, 0, 1, 0, 0];
    expect(fockEnergy(occ, chain.modes)).toBeCloseTo(2 * chain.modes[1].omega + chain.modes[5].omega, 12);
    expect(fockMomentum(occ, chain.modes)).toBeCloseTo(2 * chain.modes[1].k + chain.modes[5].k, 12);
    expect(fockEnergy(new Array(8).fill(0), chain.modes)).toBe(0);
    // opposite modes cancel in momentum but not in energy
    const pair = [0, 1, 0, 0, 0, 1, 0, 0];
    expect(chain.modes[1].k).toBeCloseTo(-chain.modes[5].k, 12);
    expect(fockMomentum(pair, chain.modes)).toBeCloseTo(0, 12);
    expect(fockEnergy(pair, chain.modes)).toBeCloseTo(2 * chain.modes[1].omega, 12);
  });

  it('zero-point energy grows in proportion to the number of sites', () => {
    expect(zeroPointEnergyPerSite(0)).toBeCloseTo(2 / Math.PI, 6);
    for (const m2 of [0.25, 1]) {
      const perSite = zeroPointEnergyPerSite(m2);
      const e64 = zeroPointEnergy(makeChain(64, m2, 'ring').modes);
      const e128 = zeroPointEnergy(makeChain(128, m2, 'ring').modes);
      expect(e64 / 64).toBeCloseTo(perSite, 6);
      expect(e128 / e64).toBeCloseTo(2, 6);
    }
  });

  it('the number of bosonic states is C(M + n − 1, n), by enumeration', () => {
    for (let modes = 1; modes <= 6; modes++) {
      for (let quanta = 0; quanta <= 5; quanta++) {
        const states = bosonicStates(modes, quanta);
        expect(states).toHaveLength(binomial(modes + quanta - 1, quanta));
        expect(new Set(states.map((s) => s.join(','))).size).toBe(states.length);
        for (const s of states) {
          expect(s).toHaveLength(modes);
          expect(s.reduce((a, b) => a + b, 0)).toBe(quanta);
        }
      }
    }
    expect(binomial(5, 2)).toBe(10);
    expect(binomial(4, 5)).toBe(0);
  });

  it('labelled assignments number Mⁿ and collapse onto exactly the bosonic states', () => {
    for (const [modes, quanta] of [
      [2, 2],
      [3, 2],
      [4, 3],
    ]) {
      const labelled = labelledAssignments(modes, quanta);
      expect(labelled).toHaveLength(modes ** quanta);
      const collapsed = new Set(labelled.map((a) => occupationOf(a, modes).join(',')));
      const bosonic = new Set(bosonicStates(modes, quanta).map((s) => s.join(',')));
      expect(collapsed).toEqual(bosonic);
    }
  });
});

describe('the quantum field on a ring', () => {
  it('vacuum fluctuation at a site is ½ (K^(−1/2))_xx', () => {
    const n = 12;
    const m2 = 0.25;
    const chain = makeChain(n, m2, 'ring');
    const { values, vectors } = symmetricEigen(stiffnessMatrix(n, m2, 'ring'));
    for (const x of [0, 5]) {
      let v = 0;
      for (let j = 0; j < n; j++) v += vectors[j][x] ** 2 / (2 * Math.sqrt(values[j]));
      expect(vacuumFieldSigma(chain) ** 2).toBeCloseTo(v, 10);
    }
  });

  it('a coherent mode’s mean field carries energy n̄ ω', () => {
    const chain = makeChain(16, 0.25, 'ring');
    const j = 10;
    const nbar = 6;
    const { q, p } = exciteMode(chain, j, coherentFieldAmplitude(nbar, chain.modes[j].omega, 16));
    expect(chainEnergy(chain, q, p)).toBeCloseTo(nbar * chain.modes[j].omega, 10);
  });

  it('a one-quantum packet is normalised and its energy density adds up to Σ |c|² ω', () => {
    const chain = makeChain(64, 0.25, 'ring');
    const packet = makeQuantumPacket(chain, 0.9, 0.15, 16);
    let norm = 0;
    for (let j = 0; j < 64; j++) norm += packet.re[j] ** 2 + packet.im[j] ** 2;
    expect(norm).toBeCloseTo(1, 12);
    const energy = packetEnergy(chain, packet);
    expect(energy).toBeGreaterThan(Math.sqrt(0.25));
    for (const t of [0, 3.3, 20]) {
      const h = packetEnergyDensity(chain, packet, t);
      expect(h.reduce((a, b) => a + b, 0)).toBeCloseTo(energy, 10);
      h.forEach((v) => expect(v).toBeGreaterThanOrEqual(0));
    }
  });

  it('the packet starts centred where it was put and moves at dω/dk within 2%', () => {
    const n = 128;
    for (const [k0, m2] of [
      [0.8, 0.25],
      [1.2, 1],
      [0.5, 0.04],
    ]) {
      const chain = makeChain(n, m2, 'ring');
      const packet = makeQuantumPacket(chain, k0, 0.1, 30);
      const centre = (t: number) => {
        const h = packetEnergyDensity(chain, packet, t);
        let s = 0;
        let w = 0;
        for (let x = 0; x < n; x++) {
          s += x * h[x];
          w += h[x];
        }
        return s / w;
      };
      expect(centre(0)).toBeCloseTo(30, 1);
      const T = 60;
      const v = (centre(T) - centre(0)) / T;
      const expected = groupVelocity(k0, m2);
      expect(expected).toBeLessThan(1);
      expect(Math.abs(v - expected) / expected).toBeLessThan(0.02);
    }
  });

  it('the packet spreads as it travels, at the rate set by the curvature of ω(k)', () => {
    const m2 = 1;
    const k0 = 0.3;
    const sigmaK = 0.2;
    const chain = makeChain(128, m2, 'ring');
    const packet = makeQuantumPacket(chain, k0, sigmaK, 30);
    const width = (t: number) => {
      const h = packetEnergyDensity(chain, packet, t);
      let s = 0;
      let s2 = 0;
      let w = 0;
      for (let x = 0; x < 128; x++) {
        s += x * h[x];
        s2 += x * x * h[x];
        w += h[x];
      }
      return Math.sqrt(s2 / w - (s / w) ** 2);
    };
    const w0 = width(0);
    expect(w0).toBeCloseTo(1 / (2 * sigmaK), 0);
    const h = 1e-4;
    const curvature = (groupVelocity(k0 + h, m2) - groupVelocity(k0 - h, m2)) / (2 * h);
    const T = 40;
    const predicted = Math.sqrt(w0 * w0 + (curvature * sigmaK * T) ** 2);
    expect(predicted).toBeGreaterThan(2 * w0);
    expect(Math.abs(width(T) - predicted) / predicted).toBeLessThan(0.1);
  });
});
