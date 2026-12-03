import { describe, expect, it } from 'vitest';
import { gcd, primesUpTo } from '@/lib/langlands/arith';
import { bigMul, deltaSeries, eisenstein, heckeOperator, ramanujanTau, sigmaTable } from '@/lib/langlands/qseries';
import {
  bigMod,
  bigRatio,
  characteristicPolynomial,
  congruenceRow,
  coordinatesInBasis,
  createTauJob,
  cuspBasis,
  cuspBasisSeries,
  eigenData,
  eigenvalueOf,
  formatBig,
  formatPolynomial,
  formatSurd,
  heckeMatrix,
  heckeProductTerms,
  heckeRows,
  heckeTn,
  heckeTnSurd,
  inSublattice,
  integerCombination,
  matrixMultiply,
  normalisedTau,
  ratioRow,
  sigma1,
  sigma11,
  squarePart,
  sublatticeIndex,
  sublatticesOfIndex,
  surdAdd,
  surdCombination,
  surdEquals,
  surdMul,
  surdScale,
  surdToNumber,
  tauFromPrimes,
  tauTable,
} from '@/lib/langlands/hecke';

const big = (n: number) => BigInt(n);
const TAU = tauTable(3600);

describe('sublattices of Z²', () => {
  it('there are σ₁(n) of index n, all different, each of index n', () => {
    for (let n = 1; n <= 30; n++) {
      const subs = sublatticesOfIndex(n);
      expect(subs.length).toBe(sigma1(n));
      expect(new Set(subs.map((s) => `${s.a},${s.b},${s.d}`)).size).toBe(subs.length);
      for (const s of subs) {
        expect(sublatticeIndex(s)).toBe(n);
        expect(s.b).toBeGreaterThanOrEqual(0);
        expect(s.b).toBeLessThan(s.d);
      }
    }
  });

  it('a prime p has p + 1 sublattices of index p', () => {
    for (const p of [2, 3, 5, 7, 11, 13]) expect(sublatticesOfIndex(p).length).toBe(p + 1);
  });

  it('membership: one point in n of a large box, and different sublattices have different points', () => {
    for (const n of [2, 3, 4, 5, 6, 7, 12]) {
      const size = 2 * n; // a box of side 2n holds exactly (2n)²/n points of each
      const seen = new Set<string>();
      for (const s of sublatticesOfIndex(n)) {
        let key = '';
        let count = 0;
        for (let x = -n; x < n; x++) {
          for (let y = -n; y < n; y++) {
            if (inSublattice(s, x, y)) {
              count++;
              key += `${x},${y};`;
            }
          }
        }
        expect(count).toBe((size * size) / n);
        expect(inSublattice(s, s.a, s.b)).toBe(true);
        expect(inSublattice(s, 0, s.d)).toBe(true);
        expect(seen.has(key)).toBe(false);
        seen.add(key);
      }
    }
  });
});

describe('Hecke operators on q-expansions', () => {
  const N = 900;
  const delta = deltaSeries(N);
  const e4 = eisenstein(4, N);
  const deltaSquared = bigMul(delta, delta, N);
  const forms: Array<[string, bigint[], number]> = [
    ['Δ', delta, 12],
    ['E₄', e4, 4],
    ['Δ²', deltaSquared, 24],
  ];

  it('T_p agrees with the prime formula in qseries', () => {
    for (const [, f, k] of forms) {
      for (const p of [2, 3, 5, 7]) expect(heckeTn(f, p, k)).toEqual(heckeOperator(f, p, k));
    }
  });

  it('T_m T_n = T_mn for coprime m and n', () => {
    const pairs: Array<[number, number]> = [[2, 3], [3, 4], [2, 5], [4, 5], [3, 7], [2, 9], [5, 6]];
    for (const [, f, k] of forms) {
      for (const [m, n] of pairs) {
        const direct = heckeTn(f, m * n, k);
        const composed = heckeTn(heckeTn(f, n, k), m, k);
        const len = Math.min(direct.length, composed.length);
        expect(len).toBeGreaterThan(10);
        expect(composed.slice(0, len)).toEqual(direct.slice(0, len));
        // and the operators commute
        expect(heckeTn(heckeTn(f, m, k), n, k).slice(0, len)).toEqual(direct.slice(0, len));
      }
    }
  });

  it('T_p T_p = T_(p²) + p^(k−1) · identity', () => {
    for (const [, f, k] of forms) {
      for (const p of [2, 3, 5]) {
        const twice = heckeTn(heckeTn(f, p, k), p, k);
        const square = heckeTn(f, p * p, k);
        const pk = big(p) ** big(k - 1);
        expect(twice.length).toBe(square.length);
        twice.forEach((v, m) => expect(v).toBe(square[m] + pk * f[m]));
      }
    }
  });

  it('T_p Δ = τ(p) Δ and T_p E₄ = (1 + p³) E₄ for p ≤ 13', () => {
    for (const p of [2, 3, 5, 7, 11, 13]) {
      expect(eigenvalueOf(delta, heckeTn(delta, p, 12))).toBe(TAU[p]);
      expect(eigenvalueOf(e4, heckeTn(e4, p, 4))).toBe(big(1 + p ** 3));
    }
    // composite n too: the eigenvalue of T_n on Δ is τ(n)
    for (const n of [4, 6, 8, 9, 12]) expect(eigenvalueOf(delta, heckeTn(delta, n, 12))).toBe(TAU[n]);
  });

  it('Δ² is not an eigenform', () => {
    expect(eigenvalueOf(deltaSquared, heckeTn(deltaSquared, 2, 24))).toBeNull();
  });

  it('heckeRows splits (T_p f)(m) into its two pieces', () => {
    for (const p of [2, 3, 5]) {
      const full = heckeTn(delta, p, 12);
      const rows = heckeRows(delta, p, 12, 12, 1);
      expect(rows.length).toBe(12);
      for (const row of rows) {
        expect(row.original).toBe(delta[row.m]);
        expect(row.sampled).toBe(delta[p * row.m]);
        expect(row.shifted === null).toBe(row.m % p !== 0);
        expect(row.result).toBe(full[row.m]);
      }
    }
    expect(heckeRows(e4, 2, 4, 1, 0)[0].result).toBe(big(9));
  });
});

describe('the two-dimensional space of weight 24 cusp forms', () => {
  it('the monomial bases are triangular and have the right size', () => {
    expect(cuspBasis(12).map((v) => v.label)).toEqual(['Δ']);
    expect(cuspBasis(24).map((v) => v.label)).toEqual(['ΔE₄³', 'Δ²']);
    expect(cuspBasis(14)).toEqual([]);
    expect(cuspBasis(26).map((v) => v.label)).toEqual(['ΔE₄²E₆']);
    expect(cuspBasis(36).length).toBe(3);
    for (const k of [12, 16, 18, 20, 22, 24, 26, 28, 30, 36, 38]) {
      cuspBasisSeries(k, 6).forEach((g, i) => {
        for (let m = 0; m <= i; m++) expect(g[m]).toBe(big(0));
        expect(g[i + 1]).toBe(big(1));
      });
    }
  });

  it('coordinates in the basis recover a combination', () => {
    const [g1, g2] = cuspBasisSeries(24, 12);
    const f = g1.map((v, m) => big(7) * v - big(31) * g2[m]);
    expect(coordinatesInBasis(f, [g1, g2])).toEqual([big(7), big(-31)]);
  });

  it('T_2 has trace 1080, determinant −20468736 and the published characteristic polynomial', () => {
    const m = heckeMatrix(24, 2);
    expect(m).toEqual([
      [big(696), big(1)],
      [big(20736000), big(384)],
    ]);
    expect(m[0][0] + m[1][1]).toBe(big(1080));
    expect(m[0][0] * m[1][1] - m[0][1] * m[1][0]).toBe(big(-20468736));
    expect(characteristicPolynomial(m)).toEqual([big(-20468736), big(-1080), big(1)]);
    expect(formatPolynomial(characteristicPolynomial(m))).toBe('x² − 1080x − 20468736');
  });

  it('the matrix really is T_2: it reproduces T_2 on both basis vectors, coefficient by coefficient', () => {
    const basis = cuspBasisSeries(24, 80);
    for (const p of [2, 3, 5]) {
      const m = heckeMatrix(24, p);
      basis.forEach((g, j) => {
        const tg = heckeTn(g, p, 24);
        tg.forEach((v, e) => expect(v).toBe(m[0][j] * basis[0][e] + m[1][j] * basis[1][e]));
      });
    }
  });

  it('Hecke matrices commute and multiply like the operators', () => {
    const t2 = heckeMatrix(24, 2);
    const t3 = heckeMatrix(24, 3);
    expect(matrixMultiply(t2, t3)).toEqual(matrixMultiply(t3, t2));
    expect(matrixMultiply(t2, t3)).toEqual(heckeMatrix(24, 6));
  });

  it('the eigenvalues are 540 ± 12√144169', () => {
    const data = eigenData(24);
    expect(data.radicand).toBe(144169);
    expect(squarePart(4 * 20760336)).toEqual({ root: 24, radicand: 144169 });
    expect(data.eigenvalues[0]).toEqual({ x: big(540), y: big(12) });
    expect(data.eigenvalues[1]).toEqual({ x: big(540), y: big(-12) });
    expect(data.mix[0]).toEqual({ x: big(-156), y: big(12) });
    expect(formatSurd(data.eigenvalues[0], data.radicand)).toBe('540 + 12√144169');
    expect(formatSurd(data.eigenvalues[1], data.radicand)).toBe('540 − 12√144169');
    expect(surdToNumber(data.eigenvalues[0], data.radicand)).toBeCloseTo(540 + 12 * Math.sqrt(144169), 6);
    // each eigenvalue is a root of the characteristic polynomial
    const d = big(data.radicand);
    for (const lambda of data.eigenvalues) {
      const value = surdAdd(surdAdd(surdMul(lambda, lambda, d), surdScale(lambda, big(-1080))), { x: big(-20468736), y: big(0) });
      expect(surdEquals(value, { x: big(0), y: big(0) })).toBe(true);
    }
  });

  it('the two eigenforms are eigenforms of T_2, T_3, T_5 and T_7 as well, exactly in Z[√144169]', () => {
    const data = eigenData(24);
    const d = big(data.radicand);
    const [g1, g2] = cuspBasisSeries(24, 140);
    for (const c of data.mix) {
      const f = surdCombination(g1, g2, c);
      expect(f[1]).toEqual({ x: big(1), y: big(0) });
      for (const p of [2, 3, 5, 7]) {
        const tf = heckeTnSurd(f, p, 24);
        const lambda = f[p]; // normalised eigenform: the eigenvalue of T_p is a(p)
        expect(tf.length).toBeGreaterThanOrEqual(20);
        tf.forEach((v, m) => expect(surdEquals(v, surdMul(lambda, f[m], d))).toBe(true));
      }
      // and the coefficients multiply: a(6) = a(2)a(3), a(4) = a(2)² − 2²³
      expect(surdEquals(f[6], surdMul(f[2], f[3], d))).toBe(true);
      expect(surdEquals(f[4], surdAdd(surdMul(f[2], f[2], d), { x: -(big(2) ** big(23)), y: big(0) }))).toBe(true);
    }
    expect(surdCombination(g1, g2, data.mix[0])[2]).toEqual(data.eigenvalues[0]);
  });

  it('the ratio row is constant only in the eigen-directions', () => {
    const [g1, g2] = cuspBasisSeries(24, 40);
    const spread = (c: number) => {
      const f = integerCombination(g1, g2, c);
      const row = ratioRow(f, heckeTn(f, 2, 24), 8).filter((v): v is number => v !== null);
      return Math.max(...row) - Math.min(...row);
    };
    const plus = -156 + 12 * Math.sqrt(144169);
    // the nearest whole number to an eigen-direction is far closer to constant than a generic c
    expect(spread(Math.round(plus))).toBeLessThan(spread(0) / 50);
    expect(spread(0)).toBeGreaterThan(1000);
    const delta = deltaSeries(40);
    expect(ratioRow(delta, heckeTn(delta, 2, 12), 8)).toEqual(new Array(8).fill(-24));
    expect(bigRatio(big(10) ** big(30), big(4) * big(10) ** big(29))).toBeCloseTo(2.5, 10);
  });
});

describe('Ramanujan’s τ', () => {
  it('the sliced computation reproduces the product formula', () => {
    expect(TAU.slice(0, 11).map(Number)).toEqual([0, 1, -24, 252, -1472, 4830, -6048, -16744, 84480, -113643, -115920]);
    expect(TAU.slice(0, 801)).toEqual(ramanujanTau(800));
    const job = createTauJob(300);
    expect(job.progress()).toBe(0);
    let steps = 0;
    while (!job.step(0)) steps++;
    expect(steps).toBeGreaterThan(5);
    expect(job.progress()).toBe(1);
    expect(job.result()).toEqual(ramanujanTau(300));
    expect(tauTable(1)).toEqual([big(0), big(1)]);
  });

  it('is multiplicative exactly on coprime pairs, for m, n ≤ 60', () => {
    for (let m = 1; m <= 60; m++) {
      for (let n = 1; n <= 60; n++) {
        expect(TAU[m] * TAU[n] === TAU[m * n]).toBe(gcd(m, n) === 1);
      }
    }
  });

  it('τ(m)τ(n) = Σ d¹¹ τ(mn/d²) over d | gcd(m, n)', () => {
    for (let m = 1; m <= 60; m++) {
      for (let n = 1; n <= 60; n++) {
        const terms = heckeProductTerms(m, n, TAU);
        expect(terms.reduce((acc, t) => acc + t.value, big(0))).toBe(TAU[m] * TAU[n]);
        expect(terms[0]).toEqual({ d: 1, index: m * n, value: TAU[m * n] });
      }
    }
    expect(TAU[4]).toBe(TAU[2] * TAU[2] - big(2) ** big(11));
  });

  it('rebuilding τ(n) from the τ(p) reproduces the coefficients for n ≤ 2000', () => {
    const reference = ramanujanTau(2000);
    for (let n = 1; n <= 2000; n++) {
      const built = tauFromPrimes(n, (p) => reference[p]);
      expect(built.value).toBe(reference[n]);
      for (const chain of built.chains) {
        expect(chain.values.length).toBe(chain.r + 1);
        expect(chain.values[chain.r]).toBe(reference[chain.p ** chain.r]);
      }
    }
    expect(tauFromPrimes(1, () => big(0))).toEqual({ n: 1, chains: [], value: big(1) });
  });

  it('|τ(p)| ≤ 2p^(11/2) for every prime p < 3600 (Deligne)', () => {
    let closest = 0;
    for (const p of primesUpTo(3599)) {
      const x = normalisedTau(TAU[p], p);
      expect(Math.abs(x)).toBeLessThan(1);
      // the exact statement, in whole numbers: τ(p)² ≤ 4p¹¹
      expect(TAU[p] * TAU[p] <= big(4) * big(p) ** big(11)).toBe(true);
      closest = Math.max(closest, Math.abs(x));
    }
    expect(closest).toBeGreaterThan(0.9);
    expect(normalisedTau(big(-24), 2)).toBeCloseTo(-24 / (2 * 2 ** 5.5), 12);
  });

  it('τ(n) ≡ σ₁₁(n) (mod 691) for n ≤ 1000', () => {
    const sigma = sigmaTable(11, 1000);
    for (let n = 1; n <= 1000; n++) {
      expect(sigma11(n)).toBe(sigma[n]);
      const row = congruenceRow(n, TAU[n], sigma[n]);
      expect(row.tauMod).toBe(row.sigmaMod);
      expect(row.quotient).not.toBeNull();
      expect(row.quotient! * big(691)).toBe(sigma[n] - TAU[n]);
    }
    expect(congruenceRow(2, TAU[2], sigma[2]).quotient).toBe(big(3));
    expect(bigMod(big(-24), 691)).toBe(667);
    expect(congruenceRow(2, big(-23), sigma[2]).quotient).toBeNull();
  });

  it('τ(n) is non-zero as far as this table goes (Lehmer’s question)', () => {
    for (let n = 1; n <= 3600; n++) expect(TAU[n]).not.toBe(big(0));
  });
});

describe('display helpers', () => {
  it('formats whole numbers, surds and polynomials with real minus signs', () => {
    expect(formatBig(big(-113643))).toBe('−113,643');
    expect(formatBig(big(84480))).toBe('84,480');
    expect(formatSurd({ x: big(0), y: big(-1) }, 5)).toBe('−√5');
    expect(formatSurd({ x: big(-4712), y: big(0) }, 5)).toBe('−4,712');
    expect(formatPolynomial([big(1), big(0), big(-1), big(1)])).toBe('x³ − x² + 1');
  });
});
