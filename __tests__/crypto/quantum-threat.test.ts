import { describe, expect, it, vi } from 'vitest';
import { seededRng } from '@/lib/crypto/random';
import {
  continuedFraction,
  continuedFractionPeriod,
  DEMO_NS,
  groverBits,
  groverSpeedup,
  log10Years,
  MAX_N,
  moscaRisk,
  orderFindingReduction,
  powMod,
  PRIMITIVES,
  QUANTUM_DEVICES,
  QUANTUM_RECORDS,
  randomCoprime,
  registerSize,
  RESOURCE_ESTIMATES,
  sampleMeasurement,
  shorDistribution,
  shorDistributionBrute,
  successFraction,
  unsuitableN,
} from '@/lib/crypto/quantum-threat';

vi.setConfig({ testTimeout: 30_000 });

const PRIMES = [3, 5, 7, 11, 13, 17, 19, 23, 29, 31];

describe('order finding reduction', () => {
  it('reproduces the textbook example N = 15, a = 7: r = 4, 7² = 4, factors 3 and 5', () => {
    const res = orderFindingReduction(15, 7);
    expect(res.sequence).toEqual([1, 7, 4, 13]);
    expect(res.r).toBe(4);
    expect(res.half).toBe(4);
    expect(res.factors).toEqual([3, 5]);
    expect(res.failure).toBeNull();
  });

  it('reports the two ways an a can fail, and the lucky gcd', () => {
    // N = 21, a = 4: 1, 4, 16, then 64 ≡ 1, so r = 3 is odd.
    expect(orderFindingReduction(21, 4).failure).toBe('odd');
    // Some a mod 33 has a^(r/2) ≡ −1.
    let found = false;
    for (let a = 2; a < 33 && !found; a++) {
      const res = orderFindingReduction(33, a);
      if (res.failure === 'minus-one') {
        found = true;
        expect(res.half).toBe(32);
        expect(res.factors).toBeNull();
      }
    }
    expect(found).toBe(true);
    const lucky = orderFindingReduction(15, 6);
    expect(lucky.failure).toBe('lucky');
    expect(lucky.factors).toEqual([3, 5]);
  });

  it('returns a factorisation for some a, for every demo N', () => {
    for (const N of DEMO_NS) {
      expect(unsuitableN(N)).toBeNull();
      let ok = false;
      for (let a = 2; a < N - 1 && !ok; a++) {
        const res = orderFindingReduction(N, a);
        if (res.failure === null) {
          ok = true;
          const [p, q] = res.factors!;
          expect(p * q).toBe(N);
          expect(p).toBeGreaterThan(1);
          expect(powMod(a, res.r!, N)).toBe(1);
        }
      }
      expect(ok).toBe(true);
    }
  });

  it('succeeds for at least half the units, for every odd N = pq with distinct primes', () => {
    let checked = 0;
    for (const p of PRIMES) {
      for (const q of PRIMES) {
        if (q <= p || p * q > MAX_N) continue;
        const s = successFraction(p * q)!;
        expect(s.total).toBe((p - 1) * (q - 1));
        expect(s.fraction).toBeGreaterThanOrEqual(0.5);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(20);
  });

  it('rejects unsuitable inputs with a reason instead of throwing', () => {
    for (const N of [0, 1, 2, 14, 16, 17, 25, 27, 49, 1024, 2.5, NaN, -15]) {
      expect(unsuitableN(N)).not.toBeNull();
      const res = orderFindingReduction(N, 2);
      expect(res.failure).toBe('invalid');
      expect(res.reason.length).toBeGreaterThan(0);
      expect(successFraction(N)).toBeNull();
    }
    for (const a of [0, 1, 14, 15, 99, 2.5, NaN]) expect(orderFindingReduction(15, a).failure).toBe('invalid');
  });

  it('picks random coprime a from a seeded generator', () => {
    const rng = seededRng(7);
    for (let i = 0; i < 50; i++) {
      const a = randomCoprime(91, rng)!;
      expect(a).toBeGreaterThanOrEqual(2);
      expect(a).toBeLessThanOrEqual(89);
      expect(orderFindingReduction(91, a).failure).not.toBe('lucky');
    }
    expect(randomCoprime(16, rng)).toBeNull();
  });
});

describe('Shor measurement simulation', () => {
  it('chooses Q = 2ᵗ with N² ≤ Q < 2N²', () => {
    for (const N of DEMO_NS) {
      const { t, Q } = registerSize(N);
      expect(Q).toBe(2 ** t);
      expect(Q).toBeGreaterThanOrEqual(N * N);
      expect(Q).toBeLessThan(2 * N * N);
    }
  });

  it('agrees with a brute-force state-vector simulation', () => {
    for (const [N, a, t] of [
      [15, 7, 8],
      [15, 2, 6],
      [21, 2, 9],
      [21, 5, 7],
      [35, 3, 10],
      [33, 5, 10],
    ]) {
      const exact = shorDistribution(N, a, t)!;
      const brute = shorDistributionBrute(N, a, t)!;
      for (let y = 0; y < exact.Q; y++) expect(exact.probs[y]).toBeCloseTo(brute[y], 10);
    }
  });

  it('has probabilities summing to 1, for every demo N', () => {
    for (const N of DEMO_NS) {
      const a = N === 15 ? 7 : 2;
      const d = shorDistribution(N, a)!;
      let sum = 0;
      let min = Infinity;
      for (let y = 0; y < d.Q; y++) {
        min = Math.min(min, d.probs[y]);
        sum += d.probs[y];
      }
      expect(min).toBeGreaterThanOrEqual(0);
      expect(sum).toBeCloseTo(1, 9);
    }
  });

  it('puts exactly 1/r on each multiple of Q/r when r divides Q', () => {
    const d = shorDistribution(15, 7)!; // r = 4, Q = 256
    expect(d.r).toBe(4);
    for (let k = 0; k < 4; k++) expect(d.probs[(k * d.Q) / 4]).toBeCloseTo(0.25, 12);
  });

  it('peaks near multiples of Q/r when r does not divide Q', () => {
    const d = shorDistribution(91, 2)!; // r = 12
    expect(d.r).toBe(12);
    let nearPeaks = 0;
    for (let k = 0; k < d.r; k++) {
      const c = Math.round((k * d.Q) / d.r);
      for (let y = c - 1; y <= c + 1; y++) nearPeaks += d.probs[(y + d.Q) % d.Q];
    }
    // At least 4/π² ≈ 0.405 sits on the nearest integer of each peak; within ±1 it is well over 0.8.
    expect(nearPeaks).toBeGreaterThan(0.8);
  });

  it('recovers r from y = round(kQ/r) whenever gcd(k, r) = 1', () => {
    const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
    for (const [N, a] of [
      [15, 7],
      [21, 2],
      [33, 2],
      [35, 2],
      [91, 2],
      [143, 2],
      [221, 2],
      [1003, 3],
    ]) {
      const d = shorDistribution(N, a)!;
      for (let k = 1; k < d.r; k++) {
        const y = Math.round((k * d.Q) / d.r);
        const rec = continuedFractionPeriod(y, d.Q, N, a);
        if (gcd(k, d.r) === 1) expect(rec.period).toBe(d.r);
        else expect(rec.period === null || rec.period === d.r).toBe(true);
      }
    }
  });

  it('recovers the period from a good share of sampled measurements, and says why otherwise', () => {
    for (const [N, a] of [
      [15, 7],
      [21, 2],
      [33, 5],
      [35, 3],
      [91, 3],
      [143, 2],
    ]) {
      const d = shorDistribution(N, a)!;
      const rng = seededRng(N * 1000 + a);
      let ok = 0;
      const trials = 300;
      for (let i = 0; i < trials; i++) {
        const y = sampleMeasurement(d, rng);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThan(d.Q);
        const rec = continuedFractionPeriod(y, d.Q, N, a);
        if (rec.period !== null) {
          expect(rec.period).toBe(d.r);
          ok++;
        } else {
          expect(rec.reason.length).toBeGreaterThan(0);
        }
      }
      // Shor: a measurement succeeds with probability about φ(r)/r · 4/π², at least ~ 0.2 for these.
      expect(ok / trials).toBeGreaterThan(0.2);
    }
  });

  it('says y = 0 carries no information, and lists only convergents below N', () => {
    const rec = continuedFractionPeriod(0, 256, 15, 7);
    expect(rec.period).toBeNull();
    expect(rec.reason).toMatch(/y = 0/);
    const r2 = continuedFractionPeriod(171, 2048, 33, 2);
    for (const c of r2.convergents) expect(c.d).toBeLessThan(33);
  });

  it('expands continued fractions correctly', () => {
    // The last convergent of y/Q is y/Q itself in lowest terms.
    const { terms, convergents } = continuedFraction(427, 1024);
    const last = convergents[convergents.length - 1];
    expect(last.k / last.d).toBeCloseTo(427 / 1024, 15);
    expect(last.k * 1024).toBe(427 * last.d);
    expect(terms[0]).toBe(0);
    expect(continuedFraction(-1, 10).terms).toEqual([]);
    expect(continuedFraction(3, 0).terms).toEqual([]);
  });

  it('returns null for impossible inputs', () => {
    expect(shorDistribution(15, 5)).toBeNull();
    expect(shorDistribution(16, 3)).toBeNull();
    expect(shorDistribution(15, 7, 0)).toBeNull();
    expect(shorDistribution(15, 7, 21)).toBeNull();
    expect(continuedFractionPeriod(5, 256, 15, 5).period).toBeNull();
  });
});

describe('Grover', () => {
  it('needs about (π/4)·2^(n/2) iterations on one machine', () => {
    const g = groverSpeedup(128)!;
    expect(g.classicalLog2).toBe(128);
    expect(2 ** g.groverLog2).toBeCloseTo((Math.PI / 4) * 2 ** 64, -45);
    expect(groverBits(128)).toBe(64);
    expect(groverBits(256)).toBe(128);
  });

  it('gains only √M from M machines', () => {
    const one = groverSpeedup(128, 1)!;
    const many = groverSpeedup(128, 1e6)!;
    expect(one.groverLog2 - many.groverLog2).toBeCloseTo(Math.log2(1e6) / 2, 10);
    expect(one.classicalLog2 - many.classicalLog2).toBeCloseTo(Math.log2(1e6), 10);
    // AES-128 on a million machines: (π/4)·√(2¹²⁸/10⁶) ≈ 1.45 × 10¹⁶ iterations each.
    expect(2 ** many.groverLog2).toBeGreaterThan(1.4e16);
    expect(2 ** many.groverLog2).toBeLessThan(1.5e16);
    // At a million iterations a second, that is about 460 years.
    const years = 10 ** log10Years(many.groverLog2, 1e6)!;
    expect(years).toBeGreaterThan(400);
    expect(years).toBeLessThan(500);
  });

  it('handles the ends of the sliders and bad input', () => {
    for (const n of [40, 64, 128, 256]) {
      for (const m of [1, 1e3, 1e6, 1e9]) {
        const g = groverSpeedup(n, m)!;
        expect(Number.isFinite(g.groverLog2)).toBe(true);
        expect(g.groverLog2).toBeGreaterThanOrEqual(0);
        expect(g.classicalLog2).toBeGreaterThanOrEqual(g.groverLog2);
      }
    }
    expect(groverSpeedup(0)).toBeNull();
    expect(groverSpeedup(128, 0)).toBeNull();
    expect(groverSpeedup(NaN)).toBeNull();
    expect(log10Years(10, 0)).toBeNull();
  });

  it('classifies the primitives consistently', () => {
    for (const p of PRIMITIVES) {
      if (p.fate === 'broken') expect(p.quantumBits).toBe(0);
      else expect(p.quantumBits).toBeGreaterThan(0);
      expect(p.quantumBits).toBeLessThanOrEqual(p.classicalBits);
      if (p.fate === 'halved') expect(p.quantumBits).toBe(groverBits(p.classicalBits));
    }
    expect(PRIMITIVES.filter((p) => p.fate === 'broken').map((p) => p.name)).toContain('RSA-2048');
  });
});

describe('Mosca', () => {
  it('flags x + y > z', () => {
    expect(moscaRisk(50, 10, 15)).toEqual({ atRisk: true, margin: -45, exposedYears: 45 });
    expect(moscaRisk(1, 5, 15)).toEqual({ atRisk: false, margin: 9, exposedYears: 0 });
    expect(moscaRisk(5, 5, 10)!.atRisk).toBe(false);
    expect(moscaRisk(0, 0, 0)!.atRisk).toBe(false);
    expect(moscaRisk(-1, 0, 0)).toBeNull();
    expect(moscaRisk(NaN, 0, 0)).toBeNull();
  });
});

describe('published estimates and records', () => {
  it('are well formed', () => {
    for (const e of RESOURCE_ESTIMATES) {
      expect(e.year).toBeLessThanOrEqual(2026);
      expect(e.url).toMatch(/^https:\/\//);
      expect(e.physicalQubits === null || e.physicalQubits > 0).toBe(true);
      expect(e.logicalQubits === null || e.logicalQubits > 0).toBe(true);
      expect(e.physicalQubits !== null || e.logicalQubits !== null).toBe(true);
    }
    for (const r of QUANTUM_RECORDS) {
      expect(r.year).toBeLessThanOrEqual(2026);
      expect(r.url).toMatch(/^https:\/\//);
      expect(r.bits).toBeGreaterThan(0);
      if (r.number) expect(Math.ceil(Math.log2(Number(r.number) + 1))).toBe(r.bits);
    }
    for (const d of QUANTUM_DEVICES) {
      expect(d.year).toBeLessThanOrEqual(2026);
      expect(d.qubits).toBeGreaterThan(0);
      expect(d.url).toMatch(/^https:\/\//);
    }
  });

  it('show physical qubits for RSA-2048 falling over time', () => {
    const rsa = RESOURCE_ESTIMATES.filter((e) => e.target === 'RSA-2048').sort((a, b) => a.year - b.year);
    expect(rsa.length).toBeGreaterThanOrEqual(4);
    for (let i = 1; i < rsa.length; i++) expect(rsa[i].physicalQubits!).toBeLessThan(rsa[i - 1].physicalQubits!);
  });

  it('match the Roetteler et al. formula for 256-bit curves', () => {
    const n = 256;
    const e = RESOURCE_ESTIMATES.find((x) => x.year === 2017)!;
    expect(e.logicalQubits).toBe(9 * n + 2 * Math.ceil(Math.log2(n)) + 10);
    const toffoli = 448 * n ** 3 * Math.log2(n) + 4090 * n ** 3;
    expect(toffoli).toBeGreaterThan(1.25e11);
    expect(toffoli).toBeLessThan(1.35e11);
  });
});
