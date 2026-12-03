import { describe, expect, it, vi } from 'vitest';
import {
  ATTACK_DELTA,
  ATTACK_Q,
  ML_KEM,
  REGEV_DEMO,
  LllRun,
  applyMatrix,
  attackEquations,
  babaiNearestPlane,
  babaiRound,
  basisLengths,
  bigLength,
  cbd,
  centred,
  checkLwe,
  closestVector2,
  compress,
  decompress,
  decryptionNoise,
  det2,
  eliminationSteps,
  embeddingBasis,
  fitPowerLaw,
  gaussReduce,
  integerDeterminant,
  kemDecaps,
  kemEncaps,
  kemKeyGen,
  latticePointsInWindow,
  lll,
  makeLweInstance,
  matVec,
  modq,
  orthogonalityDefect,
  pkeDecrypt,
  pkeEncrypt,
  pkeKeyGen,
  polyMul,
  randomInvertibleMatrix,
  recoverSecret,
  regevDecrypt,
  regevEncrypt,
  regevFailureProbability,
  regevKeygen,
  regevNoise,
  scrambleBasis,
  toBigBasis,
  unimodularBetween,
  type Basis2,
} from '@/lib/crypto/lattices';
import { randomBytes, randomInt, seededRng } from '@/lib/crypto/random';

vi.setConfig({ testTimeout: 30_000 });

const Z = BigInt(0);
const big = (rows: number[][]) => toBigBasis(rows);

/** The shortest nonzero vector by brute force over coefficients in [−R, R]ⁿ (small dimensions only). */
function bruteShortest(B: bigint[][], R: number): number {
  const n = B.length;
  const dim = B[0].length;
  let best = Infinity;
  const c = new Array(n).fill(-R);
  for (;;) {
    if (c.some((x) => x !== 0)) {
      let s = 0;
      for (let j = 0; j < dim; j++) {
        let v = 0;
        for (let i = 0; i < n; i++) v += c[i] * Number(B[i][j]);
        s += v * v;
      }
      best = Math.min(best, Math.sqrt(s));
    }
    let i = 0;
    while (i < n && c[i] === R) c[i++] = -R;
    if (i === n) break;
    c[i]++;
  }
  return best;
}

/** Floating Gram–Schmidt: squared lengths Bᵢ and coefficients μᵢⱼ. */
function gramSchmidt(B: bigint[][]): { Bs: number[]; mu: number[][] } {
  const n = B.length;
  const v = B.map((r) => r.map(Number));
  const star: number[][] = [];
  const mu = Array.from({ length: n }, () => new Array(n).fill(0));
  const Bs: number[] = [];
  for (let i = 0; i < n; i++) {
    const w = v[i].slice();
    for (let j = 0; j < i; j++) {
      mu[i][j] = v[i].reduce((s, x, t) => s + x * star[j][t], 0) / Bs[j];
      for (let t = 0; t < w.length; t++) w[t] -= mu[i][j] * star[j][t];
    }
    star.push(w);
    Bs.push(w.reduce((s, x) => s + x * x, 0));
  }
  return { Bs, mu };
}

function matMul(U: bigint[][], B: bigint[][]): bigint[][] {
  return U.map((row) => B[0].map((_, j) => row.reduce((s, u, k) => s + u * B[k][j], Z)));
}

function randomBasis(seed: number, n: number, range: number): bigint[][] {
  const rng = seededRng(seed);
  for (;;) {
    const rows = Array.from({ length: n }, () => Array.from({ length: n }, () => randomInt(rng, 2 * range + 1) - range));
    const B = big(rows);
    if (integerDeterminant(B) !== Z) return B;
  }
}

describe('2D lattices', () => {
  const good: Basis2 = [
    [3, 1],
    [-1, 3],
  ];

  it('Gauss reduction reaches a shortest basis of the same lattice', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const rng = seededRng(seed);
      const B: Basis2 = [
        [randomInt(rng, 41) - 20, randomInt(rng, 41) - 20],
        [randomInt(rng, 41) - 20, randomInt(rng, 41) - 20],
      ];
      if (det2(B) === 0) continue;
      const steps = gaussReduce(B)!;
      const R = steps[steps.length - 1].basis;
      expect(steps[steps.length - 1].op).toBe('done');
      expect(Math.abs(det2(R))).toBe(Math.abs(det2(B)));
      const U = unimodularBetween(B, R)!;
      expect(U).not.toBeNull();
      expect(Math.abs(U[0][0] * U[1][1] - U[0][1] * U[1][0])).toBe(1);
      const lambda1 = bruteShortest(big(B.map((v) => [...v])), 25);
      expect(basisLengths(R)[0]).toBeCloseTo(lambda1, 9);
      expect(basisLengths(R)[0]).toBeLessThanOrEqual(basisLengths(R)[1] + 1e-9);
    }
  });

  it('a degenerate basis gives null, not NaN', () => {
    const flat: Basis2 = [
      [1, 2],
      [2, 4],
    ];
    expect(gaussReduce(flat)).toBeNull();
    expect(orthogonalityDefect(flat)).toBeNull();
    expect(babaiRound(flat, [1, 1])).toBeNull();
    expect(babaiNearestPlane(flat, [1, 1])).toBeNull();
    expect(closestVector2(flat, [1, 1])).toBeNull();
    expect(latticePointsInWindow(flat, { xMin: -5, xMax: 5, yMin: -5, yMax: 5 })).toEqual([]);
    expect(scrambleBasis(flat, seededRng(1))).toBeNull();
  });

  it('scrambling keeps the lattice and makes the basis long and skewed', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const s = scrambleBasis(good, seededRng(seed))!;
      expect(s).not.toBeNull();
      expect(applyMatrix(s.U, good)).toEqual(s.basis);
      expect(Math.abs(s.U[0][0] * s.U[1][1] - s.U[0][1] * s.U[1][0])).toBe(1);
      expect(Math.abs(det2(s.basis))).toBe(10);
      expect(Math.min(...basisLengths(s.basis))).toBeGreaterThanOrEqual(14);
      expect(orthogonalityDefect(s.basis)!).toBeGreaterThan(6);
      // Reducing the scrambled basis gets back vectors as short as the good ones.
      const steps = gaussReduce(s.basis)!;
      expect(basisLengths(steps[steps.length - 1].basis)[1]).toBeCloseTo(Math.sqrt(10), 9);
    }
  });

  it('Babai with a reduced basis finds the true nearest point; the closest-vector search is exact', () => {
    const rng = seededRng(5);
    let roundHits = 0;
    let badHits = 0;
    const bad = scrambleBasis(good, seededRng(3))!.basis;
    const pts = latticePointsInWindow(good, { xMin: -30, xMax: 30, yMin: -30, yMax: 30 });
    for (let i = 0; i < 300; i++) {
      const t: [number, number] = [rng() * 20 - 10, rng() * 20 - 10];
      const exact = closestVector2(good, t)!;
      // Check against every point in a big window.
      const brute = Math.min(...pts.map((p) => Math.hypot(p[0] - t[0], p[1] - t[1])));
      expect(exact.distance).toBeCloseTo(brute, 9);
      expect(closestVector2(bad, t)!.distance).toBeCloseTo(brute, 9);
      const np = babaiNearestPlane(good, t)!.point;
      expect(Math.hypot(np[0] - t[0], np[1] - t[1])).toBeCloseTo(brute, 9);
      const r = babaiRound(good, t)!.point;
      if (Math.abs(Math.hypot(r[0] - t[0], r[1] - t[1]) - brute) < 1e-9) roundHits++;
      const rb = babaiRound(bad, t)!.point;
      if (Math.abs(Math.hypot(rb[0] - t[0], rb[1] - t[1]) - brute) < 1e-9) badHits++;
    }
    // This basis is perpendicular, so rounding is exact; the skewed basis usually misses.
    expect(roundHits).toBe(300);
    expect(badHits).toBeLessThan(150);
  });

  it('lattice points in a window lie in the lattice and the count matches the area', () => {
    const pts = latticePointsInWindow(good, { xMin: -20, xMax: 20, yMin: -20, yMax: 20 });
    for (const p of pts) expect(unimodularBetween(good, [p as [number, number], good[1]]) !== null || (p[0] === 0 && p[1] === 0)).toBe(true);
    // Area 1600, cell area 10: about 160 points.
    expect(pts.length).toBeGreaterThan(140);
    expect(pts.length).toBeLessThan(180);
  });
});

describe('LLL', () => {
  it('returns a size-reduced basis of the same lattice satisfying the Lovász condition', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const n = 2 + (seed % 7);
      const B = randomBasis(seed, n, 30);
      const run = new LllRun(B, 0.75, true);
      run.run();
      expect(run.dependent).toBe(false);
      const R = run.basis;
      const U = run.transform!;
      expect(matMul(U, B)).toEqual(R);
      const dU = integerDeterminant(U);
      expect(dU === BigInt(1) || dU === BigInt(-1)).toBe(true);
      const dB = integerDeterminant(B);
      const dR = integerDeterminant(R);
      expect(dR === dB || dR === -dB).toBe(true);
      const { Bs, mu } = gramSchmidt(R);
      for (let i = 1; i < n; i++) {
        for (let j = 0; j < i; j++) expect(Math.abs(mu[i][j])).toBeLessThanOrEqual(0.5 + 1e-9);
        expect(Bs[i]).toBeGreaterThanOrEqual((0.75 - mu[i][i - 1] ** 2) * Bs[i - 1] - 1e-6 * Bs[i - 1]);
      }
    }
  });

  it('the first vector is within 2^((n−1)/2) of the shortest (brute force, dimension ≤ 4)', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const n = 2 + (seed % 3);
      const B = randomBasis(100 + seed, n, 12);
      const R = lll(B)!.basis;
      const shortest = bruteShortest(R, n === 4 ? 3 : 4);
      expect(bigLength(R[0])).toBeLessThanOrEqual(2 ** ((n - 1) / 2) * shortest + 1e-9);
    }
  });

  it('dependent rows give null', () => {
    expect(
      lll(
        big([
          [1, 2, 3],
          [2, 4, 6],
          [0, 1, 1],
        ]),
      ),
    ).toBeNull();
    expect(lll(big([[0, 0]]))).toBeNull();
  });

  it('integer determinant (Bareiss) matches small cases', () => {
    expect(integerDeterminant(big([[3]]))).toBe(BigInt(3));
    expect(
      integerDeterminant(
        big([
          [2, -1, 0],
          [-1, 2, -1],
          [0, -1, 2],
        ]),
      ),
    ).toBe(BigInt(4));
    expect(
      integerDeterminant(
        big([
          [0, 1],
          [1, 0],
        ]),
      ),
    ).toBe(BigInt(-1));
  });
});

describe('linear equations mod q', () => {
  it('elimination solves an exact system and turns small noise into A⁻¹e', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const rng = seededRng(seed);
      const q = 97;
      const n = 4 + (seed % 3);
      const A = randomInvertibleMatrix(rng, n, q);
      const s = Array.from({ length: n }, () => randomInt(rng, q));
      const b = matVec(A, s, q);
      const steps = eliminationSteps(A, b, q)!;
      const final = steps[steps.length - 1].matrix;
      expect(final.map((r) => r[n])).toEqual(s);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) expect(final[i][j]).toBe(i === j ? 1 : 0);
      const e = Array.from({ length: n }, () => randomInt(rng, 3) - 1);
      const noisy = b.map((x, i) => modq(x + e[i], q));
      const nsteps = eliminationSteps(A, noisy, q, e)!;
      const last = nsteps[nsteps.length - 1];
      // The answer is s plus the carried noise, which equals A⁻¹e: A · noise ≡ e.
      expect(last.matrix.map((r, i) => modq(r[n] - last.noise[i], q))).toEqual(s);
      expect(matVec(A, last.noise, q)).toEqual(e.map((x) => modq(x, q)));
    }
  });

  it('a singular matrix gives null', () => {
    expect(
      eliminationSteps(
        [
          [1, 2],
          [2, 4],
        ],
        [0, 0],
        97,
      ),
    ).toBeNull();
    expect(eliminationSteps([], [], 97)).toBeNull();
  });
});

describe('Regev encryption', () => {
  it('never fails at the demo parameters over many bits', () => {
    let wrong = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const rng = seededRng(seed);
      const key = regevKeygen(rng, REGEV_DEMO);
      for (let i = 0; i < 200; i++) {
        const bit = (rng() < 0.5 ? 0 : 1) as 0 | 1;
        const ct = regevEncrypt(key, bit, rng);
        const out = regevDecrypt(key, ct);
        if (out.bit !== bit) wrong++;
        // The value is exactly noise (+ ⌊q/2⌋ for a 1).
        expect(modq(out.value - regevNoise(key, ct) - bit * 128, 257)).toBe(0);
      }
    }
    expect(wrong).toBe(0);
    expect(regevFailureProbability(REGEV_DEMO)).toBeLessThan(1e-20);
  });

  it('failures appear as the noise grows, at the rate the exact formula predicts', () => {
    let previous = 0;
    for (const eta of [2, 40, 100, 200, 400]) {
      const p = regevFailureProbability({ ...REGEV_DEMO, eta });
      expect(p).toBeGreaterThanOrEqual(previous);
      expect(p).toBeLessThan(0.5);
      previous = p;
    }
    // Measured over fresh keys at η = 150.
    const params = { ...REGEV_DEMO, eta: 150 };
    const predicted = regevFailureProbability(params);
    const rng = seededRng(77);
    let wrong = 0;
    const trials = 6000;
    for (let t = 0; t < trials; t++) {
      const key = regevKeygen(rng, params);
      const bit = (t % 2) as 0 | 1;
      if (regevDecrypt(key, regevEncrypt(key, bit, rng)).bit !== bit) wrong++;
    }
    const rate = wrong / trials;
    const sd = Math.sqrt((predicted * (1 - predicted)) / trials);
    expect(Math.abs(rate - predicted)).toBeLessThan(5 * sd);
    expect(predicted).toBeGreaterThan(0.05);
  });

  it('η = 0 means no noise at all', () => {
    expect(regevFailureProbability({ ...REGEV_DEMO, eta: 0 })).toBe(0);
    expect(cbd(seededRng(1), 0)).toBe(0);
  });
});

describe('toy ML-KEM', () => {
  it('produces the official FIPS 203 sizes for every parameter set', () => {
    for (const p of ML_KEM) {
      const keys = kemKeyGen(new Uint8Array(32).fill(1), new Uint8Array(32).fill(2), p);
      const enc = kemEncaps(keys.ek, new Uint8Array(32).fill(3), p);
      expect(keys.ek.length).toBe(p.officialEk);
      expect(keys.dk.length).toBe(p.officialDk);
      expect(enc.c.length).toBe(p.officialCt);
    }
  });

  it('encapsulation and decapsulation agree, and the noise stays within q/4', () => {
    let maxNoise = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const rng = seededRng(seed);
      const p = ML_KEM[seed % 3];
      const keys = kemKeyGen(randomBytes(rng, 32), randomBytes(rng, 32), p);
      const m = randomBytes(rng, 32);
      const enc = kemEncaps(keys.ek, m, p);
      const dec = kemDecaps(keys.dk, enc.c, p);
      expect(dec.accepted).toBe(true);
      expect(dec.K).toEqual(enc.K);
      expect(dec.m).toEqual(m);
      const noise = decryptionNoise(dec.w, m);
      maxNoise = Math.max(maxNoise, ...noise.map(Math.abs));
    }
    expect(maxNoise).toBeLessThan(3329 / 4);
  });

  it('a tampered ciphertext is rejected and gives an unrelated key', () => {
    const p = ML_KEM[1];
    const keys = kemKeyGen(new Uint8Array(32).fill(4), new Uint8Array(32).fill(5), p);
    const enc = kemEncaps(keys.ek, new Uint8Array(32).fill(6), p);
    const bad = enc.c.slice();
    bad[0] ^= 1;
    const dec = kemDecaps(keys.dk, bad, p);
    expect(dec.accepted).toBe(false);
    expect(dec.K).not.toEqual(enc.K);
  });

  it('with far too much noise, decryption fails and the keys disagree', () => {
    const p = ML_KEM[1];
    const noise = { eta1: 20, eta2: 20 };
    let failures = 0;
    for (let seed = 1; seed <= 4; seed++) {
      const rng = seededRng(seed);
      const keys = kemKeyGen(randomBytes(rng, 32), randomBytes(rng, 32), p, noise);
      const m = randomBytes(rng, 32);
      const enc = kemEncaps(keys.ek, m, p, noise);
      const dec = kemDecaps(keys.dk, enc.c, p, noise);
      if (!dec.accepted) {
        failures++;
        expect(dec.K).not.toEqual(enc.K);
        expect(decryptionNoise(dec.w, m).some((x) => Math.abs(x) > 3329 / 4)).toBe(true);
      }
    }
    expect(failures).toBeGreaterThan(0);
  });

  it('K-PKE round-trips messages, and the polynomial ring wraps Xⁿ to −1', () => {
    const p = ML_KEM[0];
    const keys = pkeKeyGen(new Uint8Array(32).fill(7), p);
    for (let i = 0; i < 4; i++) {
      const m = randomBytes(seededRng(i), 32);
      const ct = pkeEncrypt(keys.ek, m, new Uint8Array(32).fill(i), p);
      expect(pkeDecrypt(keys.dk, ct.c, p).m).toEqual(m);
    }
    const x = new Int32Array(256);
    x[255] = 1;
    const x2 = polyMul(x, x);
    // X²⁵⁵ · X²⁵⁵ = X⁵¹⁰ = −X²⁵⁴.
    expect(x2[254]).toBe(3328);
    expect(Array.from(x2).filter((c) => c !== 0).length).toBe(1);
  });

  it('compression and decompression agree with FIPS 203 rounding', () => {
    for (const d of [1, 4, 5, 10, 11]) {
      for (let x = 0; x < 3329; x++) {
        const y = compress(x, d);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThan(2 ** d);
        // The round trip is within q/2^(d+1), rounded.
        const back = decompress(y, d);
        expect(Math.abs(centred(back - x, 3329))).toBeLessThanOrEqual(Math.round(3329 / 2 ** (d + 1)));
      }
    }
    expect(decompress(1, 1)).toBe(1665);
    expect(compress(1665, 1)).toBe(1);
    expect(compress(832, 1)).toBe(0);
    expect(compress(833, 1)).toBe(1);
  });
});

describe('the primal attack', () => {
  it('recovers the planted secret for small n over many seeds', () => {
    for (const n of [4, 6, 8, 10, 12, 16]) {
      for (let seed = 1; seed <= 4; seed++) {
        const inst = makeLweInstance(seededRng(1000 * n + seed), n, attackEquations(n), ATTACK_Q);
        const B = embeddingBasis(inst);
        expect(integerDeterminant(B)).toBe(BigInt(ATTACK_Q) ** BigInt(attackEquations(n)));
        const reduced = lll(B, ATTACK_DELTA)!;
        const rec = recoverSecret(inst, reduced.basis, inst.eta)!;
        expect(rec).not.toBeNull();
        expect(rec.s).toEqual(inst.s);
        expect(rec.e).toEqual(inst.e);
        expect(checkLwe(inst, rec.s, rec.e)).toBe(true);
      }
    }
  });

  it('stops working by n = 44 (q = 97, m = 2n): LLL alone no longer finds the short vector', () => {
    // Measured while writing these tests: n = 36 succeeded on every seed tried, n = 40 and above failed.
    const inst = makeLweInstance(seededRng(44_001), 44, attackEquations(44), ATTACK_Q);
    const reduced = lll(embeddingBasis(inst), ATTACK_DELTA)!;
    expect(recoverSecret(inst, reduced.basis, inst.eta)).toBeNull();
  });

  it('the step-by-step run gives the same result as running to completion', () => {
    const inst = makeLweInstance(seededRng(9), 8, 16, ATTACK_Q);
    const B = embeddingBasis(inst);
    const run = new LllRun(B, ATTACK_DELTA);
    let swaps = 0;
    for (let i = 0; i < 1_000_000 && !run.done; i++) if (run.step().type === 'swap') swaps++;
    expect(run.swaps).toBe(swaps);
    expect(run.basis).toEqual(lll(B, ATTACK_DELTA)!.basis);
    expect(run.step().type).toBe('done');
  });

  it('checkLwe rejects a wrong secret', () => {
    const inst = makeLweInstance(seededRng(3), 6, 12, ATTACK_Q);
    expect(checkLwe(inst, inst.s, inst.e)).toBe(true);
    const wrong = inst.s.slice();
    wrong[0] += 1;
    expect(checkLwe(inst, wrong, inst.e)).toBe(false);
  });
});

describe('the crude power-law fit', () => {
  it('recovers an exact power law and refuses too few points', () => {
    const fit = fitPowerLaw([2, 4, 8, 16].map((x) => [x, 3 * x ** 2.5] as [number, number]))!;
    expect(fit.exponent).toBeCloseTo(2.5, 9);
    expect(fit.coefficient).toBeCloseTo(3, 9);
    expect(fit.predict(512)).toBeCloseTo(3 * 512 ** 2.5, 0);
    expect(fitPowerLaw([[4, 1]])).toBeNull();
    expect(fitPowerLaw([[4, 1], [4, 2]])).toBeNull();
    expect(fitPowerLaw([[0, 1], [4, -2], [8, 3]])).toBeNull();
  });
});
