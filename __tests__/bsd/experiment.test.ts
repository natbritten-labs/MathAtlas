import { describe, expect, it, vi } from 'vitest';
import { CATALOGUE, getEntry } from '@/lib/bsd/catalogue';
import { badPrimes, invariants, rpoint } from '@/lib/bsd/curve';
import { torsionPoints } from '@/lib/bsd/torsion';
import { lCoefficients } from '@/lib/bsd/formula';
import { countPoints, traceOfFrobenius } from '@/lib/langlands/elliptic';
import { legendre, primesUpTo } from '@/lib/langlands/arith';
import { analyticRank } from '@/lib/langlands/lfunction';
import {
  advanceRun,
  createRun,
  DIRECT_COUNT_BELOW,
  FIT_FROM,
  fitExponent,
  isFundamentalDiscriminant,
  kroneckerAtPrime,
  kroneckerTable,
  logProductAt,
  pointCount,
  pointCountBSGS,
  quadraticTwist,
  reducedSubgroup,
  reduceModP,
  solutionsModP,
  runningProduct,
  scatterStats,
  surplusHistogram,
  twistData,
} from '@/lib/bsd/experiment';

vi.setConfig({ testTimeout: 30_000 });

/** The slowest possible count: every (x, y) modulo p plugged into the equation. */
function bruteCount(E: ReturnType<typeof getEntry>['curve'], p: number): number {
  let n = 1;
  for (let x = 0; x < p; x++) {
    for (let y = 0; y < p; y++) {
      const lhs = y * y + E.a1 * x * y + E.a3 * y;
      const rhs = x * x * x + E.a2 * x * x + E.a4 * x + E.a6;
      if ((((lhs - rhs) % p) + p) % p === 0) n++;
    }
  }
  return n;
}

describe('point counts', () => {
  it('N_p equals the count of every (x, y) for small p', () => {
    for (const label of ['11a3', '37a1', '5077a1', '210e8']) {
      const E = getEntry(label).curve;
      for (const p of primesUpTo(97)) expect(pointCount(E, p), `${label} at ${p}`).toBe(bruteCount(E, p));
    }
  });

  it('baby-step giant-step agrees with direct counting at every good prime 5 ≤ p < 6000', () => {
    let resolved = 0;
    for (const label of ['11a1', '37a1', '389a1', '5077a1', '234446a1', '210e8']) {
      const E = getEntry(label).curve;
      const bad = new Set(badPrimes(E));
      for (const p of primesUpTo(6000)) {
        if (p < 5 || bad.has(p)) continue;
        const N = pointCountBSGS(E, p);
        if (N === null) continue;
        resolved++;
        expect(N, `${label} at ${p}`).toBe(countPoints(E, p));
      }
    }
    // Ambiguous cases (null, then counted directly) are rare.
    expect(resolved).toBeGreaterThan(0.99 * 6 * 780);
  });

  it('pointCount respects Hasse’s bound |a_p| ≤ 2√p up to 10⁵ and matches direct counts at large primes', () => {
    const E = getEntry('5077a1').curve;
    for (const p of primesUpTo(100000).filter((p) => p >= DIRECT_COUNT_BELOW)) {
      const a = p + 1 - pointCount(E, p);
      expect(a * a).toBeLessThanOrEqual(4 * p);
    }
    for (const p of [99991, 99989, 65537, 10007]) expect(pointCount(E, p)).toBe(countPoints(E, p));
  });
});

describe('the running product', () => {
  it('matches a direct loop for 37a1 up to 1,000', () => {
    const E = getEntry('37a1').curve;
    const run = runningProduct(E, 1000);
    let log = 0;
    const good: number[] = [];
    for (const p of primesUpTo(1000)) {
      if (p === 37) continue;
      log += Math.log(countPoints(E, p) / p);
      good.push(p);
    }
    expect(run.primes).toEqual(good);
    expect(run.bad).toEqual([37]);
    expect(run.logProduct[run.logProduct.length - 1]).toBeCloseTo(log, 12);
    expect(logProductAt(run, 1000)).toBeCloseTo(log, 12);
    expect(run.traces[0]).toBe(traceOfFrobenius(E, 2));
    expect(logProductAt(run, 1)).toBe(0);
  });

  it('advancing in pieces, with a time budget, equals one shot', () => {
    const E = getEntry('389a1').curve;
    const whole = runningProduct(E, 20000);
    const run = createRun(E);
    for (const X of [10, 11, 500, 3000, 3000, 20000]) {
      while (!advanceRun(run, X, 1));
      expect(run.reached).toBe(X);
    }
    expect(run.primes).toEqual(whole.primes);
    expect(run.counts).toEqual(whole.counts);
    expect(run.logProduct).toEqual(whole.logProduct);
    expect(run.bad).toEqual([389]);
  });

  it('refuses a singular curve', () => {
    expect(() => createRun({ a1: 0, a2: 0, a3: 0, a4: 0, a6: 0 })).toThrow(/Singular/);
  });

  // Measured at X = 10⁵, fitting from X = 50: 11a1 ≈ 0.0, 37a1 ≈ 1.1, 389a1 ≈ 2.1,
  // 5077a1 ≈ 3.2, 234446a1 ≈ 4.3. The slope approaches the rank only like 1/log log X, so
  // the tolerances are generous on purpose.
  it('fitted slopes at X = 10⁵ sit near the rank, slowly', () => {
    const slope = (label: string) => {
      const fit = fitExponent(runningProduct(getEntry(label).curve, 100000), FIT_FROM);
      expect(fit).not.toBeNull();
      expect(Number.isFinite(fit!.slope) && Number.isFinite(fit!.spread)).toBe(true);
      return fit!.slope;
    };
    expect(Math.abs(slope('11a1'))).toBeLessThan(0.6);
    expect(slope('37a1')).toBeGreaterThan(0.6);
    expect(slope('37a1')).toBeLessThan(1.6);
    const s3 = slope('5077a1');
    expect(s3).toBeGreaterThan(2);
    expect(s3).toBeLessThan(4);
    expect(s3).not.toBeCloseTo(3, 2); // near 3, not equal: the convergence is slow
  });

  it('fitExponent returns null for an empty or degenerate range', () => {
    const run = runningProduct(getEntry('11a1').curve, 1000);
    expect(fitExponent(run, 1000)).toBeNull();
    expect(fitExponent(run, 2)).toBeNull();
    expect(fitExponent(createRun(getEntry('11a1').curve), FIT_FROM, 1000)).toBeNull();
    const fit = fitExponent(run, FIT_FROM, 1000)!;
    expect(fit.to).toBe(1000);
    expect(fit.spread).toBeCloseTo(Math.abs(fit.halves[1] - fit.halves[0]) / 2, 12);
  });

  it('the surplus histogram stays inside Hasse’s interval and its means agree with the traces', () => {
    const run = runningProduct(getEntry('5077a1').curve, 10000);
    const h = surplusHistogram(run, 10000, 12)!;
    expect(h.counts.reduce((a, b) => a + b, 0)).toBe(h.total);
    expect(h.total).toBe(run.primes.length);
    let mean = 0;
    for (let i = 0; i < run.primes.length; i++) mean += -run.traces[i] / Math.sqrt(run.primes[i]);
    expect(h.meanSurplus).toBeCloseTo(mean / h.total, 12);
    expect(h.meanNormalisedTrace).toBeCloseTo(-h.meanSurplus / 2, 12);
    // A rank-3 curve has more points than p + 1 on average; a rank-0 curve does not lean that way.
    expect(h.meanSurplus).toBeGreaterThan(0.01);
    const h0 = surplusHistogram(runningProduct(getEntry('11a3').curve, 10000), 10000)!;
    expect(h0.meanSurplus).toBeLessThan(h.meanSurplus);
    expect(surplusHistogram(run, 1)).toBeNull();
  });
});

describe('quadratic twists', () => {
  it('recognises fundamental discriminants and computes the Kronecker character', () => {
    expect([-3, -4, 5, -7, 8, -8, 12, 13, -15, -20, 21, 24, 28].every(isFundamentalDiscriminant)).toBe(true);
    expect([0, 1, 2, 3, -1, 4, 9, 16, -12, 18, 20].some(isFundamentalDiscriminant)).toBe(false);
    for (const D of [-3, 5, -7, 13]) {
      for (const p of primesUpTo(200).slice(1)) expect(kroneckerAtPrime(D, p)).toBe(legendre(D, p));
    }
    expect(kroneckerAtPrime(-7, 2)).toBe(1);
    expect(kroneckerAtPrime(5, 2)).toBe(-1);
    expect(kroneckerAtPrime(-8, 2)).toBe(0);
    const chi = kroneckerTable(-3, 100);
    for (let m = 1; m <= 10; m++) for (let n = 1; n * m <= 100; n++) expect(chi[m * n]).toBe(chi[m] * chi[n] + 0);
  });

  it('the twist equation has p + 1 − (D/p)·a_p points modulo every good prime', () => {
    for (const [label, D] of [['37a1', -3], ['37a1', 5], ['11a1', -7], ['389a1', 8]] as const) {
      const E = getEntry(label).curve;
      const T = quadraticTwist(E, D);
      const disc = invariants(T).discriminant;
      for (const p of primesUpTo(400)) {
        if (disc % BigInt(p) === BigInt(0)) continue;
        expect(countPoints(T, p), `${label} by ${D} at ${p}`).toBe(p + 1 - kroneckerAtPrime(D, p) * traceOfFrobenius(E, p));
      }
    }
  });

  it('finds the conductor of a twist of 37a1 from the functional equation alone', () => {
    const E = getEntry('37a1').curve;
    for (const D of [-3, 5, -7, -8, 12, -15]) {
      const t = twistData(E, 37, D)!;
      expect(t.conductor).toBe(37 * D * D);
      // The right guess satisfies the functional equation to rounding; every wrong guess fails by far more.
      const sorted = [...t.trials].sort((a, b) => a.residual - b.residual);
      expect(sorted[0].residual).toBeLessThan(1e-10);
      expect(sorted[1].residual).toBeGreaterThan(1e-4);
      // The sign of the twist: w(E)·χ_D(−N), with w(37a1) = −1.
      const chiMinusN = D < 0 ? -kroneckerTable(D, 37)[37] : kroneckerTable(D, 37)[37];
      expect(t.rootNumber).toBe(-1 * chiMinusN);
      // The analytic rank has the parity of the sign.
      const r = analyticRank(t.lData);
      expect(r % 2 === 0 ? 1 : -1).toBe(t.rootNumber);
    }
  });

  it('when D divides the conductor, the smaller candidate N·|D| wins (11a1 by −11)', () => {
    const t = twistData(getEntry('11a1').curve, 11, -11)!;
    expect(t.conductor).toBe(121);
    expect(twistData(getEntry('11a1').curve, 11, 3)).toBeNull();
  });

  it('twisted coefficients are a(n)·χ_D(n)', () => {
    const E = getEntry('37a1').curve;
    const t = twistData(E, 37, -7)!;
    const base = lCoefficients(E, 200);
    const chi = kroneckerTable(-7, 200);
    for (let n = 1; n <= 200; n++) expect(t.lData.coefficients[n]).toBe(base[n] * chi[n]);
  });

  it('every catalogue curve runs without non-finite values', () => {
    for (const e of CATALOGUE) {
      const run = runningProduct(e.curve, 2000);
      expect(run.logProduct.every(Number.isFinite)).toBe(true);
      expect(run.counts.every((N) => N > 0)).toBe(true);
    }
  });
});

describe('modulo p', () => {
  it('the listed solutions, plus O, number N_p (bad primes included)', () => {
    for (const label of ['11a3', '5077a1', '234446a1']) {
      const E = getEntry(label).curve;
      for (const p of primesUpTo(199)) expect(solutionsModP(E, p).length + 1, `${label} at ${p}`).toBe(pointCount(E, p));
    }
  });

  it('rational points reduce onto a subgroup whose size divides N_p', () => {
    const entry = getEntry('5077a1');
    for (const p of primesUpTo(199)) {
      const sub = reducedSubgroup(entry.curve, entry.generators, p);
      expect(pointCount(entry.curve, p) % sub.length, `at ${p}`).toBe(0);
      for (const P of entry.generators) {
        const R = reduceModP(P, p);
        expect(R === null || sub.some((S) => S !== null && S.x === R.x && S.y === R.y)).toBe(true);
      }
    }
    // The five torsion points of 11a3 stay distinct modulo every good prime other than 5.
    const t = torsionPoints(getEntry('11a3').curve).map((x) => x.point);
    for (const p of [3, 7, 13, 101, 199]) expect(reducedSubgroup(getEntry('11a3').curve, t, p).length).toBe(5);
  });

  it('a point whose denominator p divides reduces to O', () => {
    expect(reduceModP(rpoint([1, 4], [1, 8]), 2)).toBeNull();
    expect(reduceModP(rpoint([1, 4], [3, 8]), 5)).toEqual({ x: 4, y: 1 });
    expect(reduceModP(null, 7)).toBeNull();
  });
});

describe('scatter statistics', () => {
  it('measures distance from the diagonal and ignores non-finite slopes', () => {
    const s = scatterStats([
      { rank: 0, slope: 0.5 },
      { rank: 1, slope: 0.5 },
      { rank: 3, slope: 4 },
      { rank: 2, slope: NaN },
    ]);
    expect(s.count).toBe(3);
    expect(s.meanDistance).toBeCloseTo(2 / 3, 12);
    expect(s.maxDistance).toBe(1);
    expect(s.meanSlopeByRank).toEqual([0.5, 0.5, null, 4, null]);
    const empty = scatterStats([]);
    expect(empty.meanDistance).toBeNull();
    expect(empty.maxDistance).toBeNull();
  });

  // Measured over the whole catalogue (16 curves), fitting from X = 50: mean |slope − rank| is
  // about 0.20 at X = 10³, 0.13 at 10⁴ and 0.11 at 10⁵; with 40 twists of 37a1 and 11a1 added,
  // about 0.64, 0.36 and 0.24. Tightening, slowly. (10⁵ is left out here for time.)
  it('the scatter tightens from X = 10³ to 10⁴ over the catalogue', () => {
    const runs = CATALOGUE.map((e) => ({ rank: e.rank, run: runningProduct(e.curve, 10000) }));
    const at = (X: number) => scatterStats(runs.map(({ rank, run }) => ({ rank, slope: fitExponent(run, FIT_FROM, X)!.slope }))).meanDistance!;
    expect(at(10000)).toBeLessThan(at(1000));
    expect(at(10000)).toBeLessThan(0.3);
  });
});
