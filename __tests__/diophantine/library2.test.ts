import { describe, expect, it } from 'vitest';
import { CBRT2_MEASURES, cbrt2SolutionsUpTo, cbrt2YBoundLog10, curvePoints, evalForm, FORMS, realRoots, searchThue, solveCbrt2Certified, solutionsForY } from '@/lib/diophantine/thue';
import { bakerDavenport, classNumber, classNumberOne, expPiSqrt, fibonacciPowers, isFundamental, powerPairs, searchThreeTwo } from '@/lib/diophantine/linear-forms';
import { lll, lllApproximations, norm2, simultaneousRecords, sUnitSolutions, smoothNumbers } from '@/lib/diophantine/subspace';
import { numberValue } from '@/lib/diophantine/numbers';
import { aperyMeasure, aperyRows, MEASURES, PI_HISTORY } from '@/lib/diophantine/measures';
import { digitHistogram, expectedCount, gaussKuzmin, geometricMean, khintchineCounts, KHINCHIN, LEVY, levyCurve, PSI, randomAlpha15, sampleContinuedFractions, seededRandom } from '@/lib/diophantine/metric';
import { factorSeries, padicAbs, splitReal, startLittlewood, stepLittlewood } from '@/lib/diophantine/littlewood';
import { DIOPHANTINE_STATEMENT_FILES, ridoutThreshold, rothThreshold, STATUS_BOARD, subspaceThreshold, TIMELINE } from '@/lib/diophantine/status';
import { DIOPHANTINE_PAGES } from '@/lib/diophantine-approximation-config';
import { computeZeta3, distanceToInteger } from '@/lib/diophantine/real';

const B = (n: number | string) => BigInt(n);
const key = (s: [number, number][]) => s.map(([x, y]) => `${x},${y}`).sort();

describe('Thue equations', () => {
  it('finds every published solution of F(x, y) = 1, and nothing else, for |y| ≤ 500', () => {
    for (const f of FORMS) {
      const found = searchThue(f.coeffs, 1, 500);
      expect(key(found), f.id).toEqual(key(f.knownOne!.map(([x, y]) => [x, y] as [number, number])));
      for (const [x, y] of found) expect(evalForm(f.coeffs, B(x), B(y))).toBe(B(1));
    }
  });

  it('finds real roots', () => {
    expect(realRoots([-2, 0, 0, 1]).map((r) => r.toFixed(9))).toEqual([Math.cbrt(2).toFixed(9)]);
    expect(realRoots([6, -5, 1]).map((r) => Math.round(r))).toEqual([2, 3]);
    expect(realRoots([0])).toEqual([]);
    expect(solutionsForY([1, 0, 0, -2], 1, -1)).toEqual([-1]);
    expect(curvePoints([1, 0, 0, -2], 1, 5, 20).every(([x, y]) => Number.isFinite(x) && Number.isFinite(y))).toBe(true);
  });

  it('turns explicit measures of ∛2 into bounds on y', () => {
    expect(cbrt2YBoundLog10(1, 0.2, 3)).toBe(Infinity);
    const [baker, , bennett, voutier] = CBRT2_MEASURES.slice(1).map((m) => cbrt2YBoundLog10(100, m.c, m.kappa));
    expect(voutier).toBeLessThan(bennett);
    expect(bennett).toBeLessThan(baker);
  });

  it('solves x³ − 2y³ = m completely for small m', () => {
    expect(solveCbrt2Certified(1).solutions).toEqual([[-1, -1], [1, 0]]);
    expect(solveCbrt2Certified(-1).solutions).toEqual([[-1, 0], [1, 1]]);
    // Certified lists agree with a plain search over a wider range.
    for (const m of [3, 5, 6, 10, 25, 46, -27, 100]) {
      const { solutions, yBound } = solveCbrt2Certified(m);
      const wide = searchThue([1, 0, 0, -2], m, Math.max(2000, yBound));
      expect(key(solutions), String(m)).toEqual(key(wide));
    }
    expect(cbrt2SolutionsUpTo(6, 0, 10)).toEqual([[2, 1]]);
    expect(solveCbrt2Certified(Number.NaN).solutions).toEqual([[-1, -1], [1, 0]]);
  });
});

describe('linear forms in logarithms', () => {
  it('finds the near misses of powers of 2 and 3 at the convergents of log 3 / log 2', () => {
    const pairs = powerPairs(700);
    const records: number[] = [];
    let best = Infinity;
    for (const p of pairs) if (p.log10Lambda < best) {
      best = p.log10Lambda;
      records.push(p.b);
    }
    expect(records).toEqual([1, 2, 5, 12, 41, 53, 306, 665]);
    expect(pairs.find((p) => p.b === 12)!.a).toBe(19);
  });

  it('solves 3^b − 2^a = c by search', () => {
    expect(searchThreeTwo(1, 200)).toEqual([[1, 1], [3, 2]]);
    expect(searchThreeTwo(-1, 200)).toEqual([[1, 0], [2, 1]]);
    expect(searchThreeTwo(5, 200)).toEqual([[2, 2]]);
  });

  it('reduces a Baker-sized bound to a small one', () => {
    const steps = bakerDavenport(1, 60);
    expect(steps.length).toBeGreaterThan(0);
    expect(steps[0].after).toBeLessThan(400);
    expect(steps[steps.length - 1].after).toBeLessThan(steps[0].after + 1);
    // The reduced bound is large enough to contain the real solutions.
    expect(steps[steps.length - 1].after).toBeGreaterThanOrEqual(3);
    expect(bakerDavenport(1, Number.NaN).length).toBeGreaterThan(0);
  });

  it('recomputes the Fibonacci perfect powers of Bugeaud, Mignotte and Siksek', () => {
    const found = fibonacciPowers(300).map(([n]) => n);
    expect(found).toEqual([1, 2, 6, 12]);
  });

  it('finds the nine class-number-one discriminants', () => {
    expect(classNumberOne(5000)).toEqual([-3, -4, -7, -8, -11, -19, -43, -67, -163]);
    expect(classNumber(-23)).toBe(3);
    expect(classNumber(-20)).toBe(2);
    expect(isFundamental(-12)).toBe(false);
    expect(expPiSqrt(163, 15)).toBe('262537412640768743.999999999999250');
  });
});

describe('simultaneous approximation and LLL', () => {
  it('reduces a lattice and finds good q for (√2, √3)', () => {
    const alphas = [numberValue('sqrt2', 80), numberValue('sqrt3', 80)];
    const { results, basis, steps } = lllApproximations(alphas, 8);
    expect(steps.length).toBeGreaterThan(0);
    expect(basis).toHaveLength(3);
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].dirichletRatio).toBeLessThan(3);
    const recs = simultaneousRecords(alphas, 2000);
    expect(recs[0].q).toBe(B(1));
    expect(recs.every((r, i) => i === 0 || Math.max(...r.dists) < Math.max(...recs[i - 1].dists))).toBe(true);
  });

  it('LLL finds the short vector of a textbook lattice', () => {
    const { basis } = lll([[B(1), B(1), B(1)], [B(-1), B(0), B(2)], [B(3), B(5), B(6)]]);
    const shortest = basis.map(norm2).sort((a, b) => (a < b ? -1 : 1))[0];
    expect(shortest).toBeLessThanOrEqual(B(3));
  });

  it('solves S-unit equations', () => {
    expect(smoothNumbers([2, 3], 20)).toEqual([1, 2, 3, 4, 6, 8, 9, 12, 16, 18]);
    expect(sUnitSolutions([2, 3], 1e6).map((s) => s.join('+'))).toEqual(['1+1+2', '1+2+3', '1+3+4', '1+8+9']);
    const s235 = sUnitSolutions([2, 3, 5], 1e8);
    expect(s235.every(([a, b, c]) => a + b === c)).toBe(true);
    expect(sUnitSolutions([2, 3, 5], 1e7).length).toBe(s235.length);
  });
});

describe('irrationality measures and Apéry', () => {
  it('keeps the records in order', () => {
    expect(MEASURES.find((m) => m.id === 'pi')!.refereed).toBeCloseTo(7.1032, 4);
    for (let i = 1; i < PI_HISTORY.length; i++) expect(PI_HISTORY[i][1]).toBeLessThan(PI_HISTORY[i - 1][1]);
    expect(aperyMeasure()).toBeCloseTo(13.41782, 4);
  });

  it('shrinks Apéry’s integer combinations towards 0', () => {
    const z = computeZeta3(400);
    const rows = aperyRows(40);
    const vals = rows.slice(1).map((r) => {
      // 2dₙ³(bₙζ(3) − aₙ)
      const k = B(2) * r.d ** B(3);
      const num = k * r.aNum;
      expect(num % r.aDen).toBe(B(0));
      const scaled = { lo: k * r.b * z.lo, hi: k * r.b * z.hi, scale: z.scale };
      return distanceToInteger(scaled, B(1)).dist;
    });
    expect(vals[39]).toBeLessThan(1e-7);
    expect(vals[39]).toBeGreaterThan(0);
  });
});

describe('metric theory', () => {
  it('matches Gauss–Kuzmin, Khinchin and Lévy roughly', () => {
    const s = sampleContinuedFractions(7, 400, 80);
    const { counts, total } = digitHistogram(s, 10);
    expect(counts[0] / total).toBeCloseTo(gaussKuzmin(1), 1);
    expect(Math.abs(geometricMean(s) - KHINCHIN)).toBeLessThan(0.3);
    const lev = levyCurve(s);
    expect(Math.abs(lev[lev.length - 1] - LEVY)).toBeLessThan(0.1);
    let sum = 0;
    for (let k = 1; k < 5000; k++) sum += gaussKuzmin(k);
    expect(sum).toBeCloseTo(1, 3);
  });

  it('counts Khintchine solutions near the expected number', () => {
    const rand = seededRandom(3);
    const alphas = Array.from({ length: 20 }, () => randomAlpha15(rand));
    const counts = khintchineCounts(alphas, PSI['one-over-q'].psi, 100_000, [100_000]);
    const mean = counts.reduce((s, c) => s + c[0], 0) / counts.length;
    expect(mean / expectedCount(PSI['one-over-q'].psi, 100_000)).toBeGreaterThan(0.5);
    expect(mean / expectedCount(PSI['one-over-q'].psi, 100_000)).toBeLessThan(1.5);
    const reduced = khintchineCounts(alphas, PSI['one-over-q'].psi, 10_000, [10_000], true);
    const all = khintchineCounts(alphas, PSI['one-over-q'].psi, 10_000, [10_000]);
    reduced.forEach((r, i) => expect(r[0]).toBeLessThanOrEqual(all[i][0]));
  });
});

describe('Littlewood', () => {
  it('drives q‖q√2‖‖q√3‖ down', () => {
    const a = splitReal(numberValue('sqrt2', 60));
    const b = splitReal(numberValue('sqrt3', 60));
    const st = startLittlewood();
    while (stepLittlewood(st, a, b, null, 50_000, 200_000));
    expect(st.q).toBe(200_000);
    expect(st.best).toBeLessThan(0.05);
    expect(st.records.every((r) => Number.isFinite(r.value))).toBe(true);
    expect(padicAbs(24, 2)).toBe(1 / 8);
    expect(padicAbs(24, 1)).toBe(1);
    expect(padicAbs(24, Number.NaN)).toBe(1);
    const p = startLittlewood();
    stepLittlewood(p, a, null, 3, 10_000, 10_000);
    expect(p.best).toBeLessThan(0.2);
    // Each factor alone stays away from 0 for a quadratic irrational.
    expect(Math.min(...factorSeries(a, 5000))).toBeGreaterThan(0.3);
    expect(splitReal(numberValue('sqrt2', 60)).k).toBe(414213562373095);
  });
});

describe('status', () => {
  it('links only to lessons that exist and marks the Lean proofs as checked, not refereed', () => {
    const slugs = new Set(DIOPHANTINE_PAGES.map((p) => p.slug));
    for (const s of STATUS_BOARD) if (s.lesson) expect(slugs.has(s.lesson), s.id).toBe(true);
    expect(STATUS_BOARD.find((s) => s.id === 'alpoge')!.kind).toBe('checked');
    expect(STATUS_BOARD.find((s) => s.id === 'pi-measure')!.kind).toBe('checked');
    expect(STATUS_BOARD.find((s) => s.id === 'roth')!.kind).toBe('ineffective');
    expect(DIOPHANTINE_STATEMENT_FILES.every((f) => f[2] === 1)).toBe(true);
    expect(TIMELINE[TIMELINE.length - 1].year).toBe(2026);
  });

  it('sizes the thresholds in the Lean statements', () => {
    const r = rothThreshold(3, 0, 3);
    expect(r.log2T).toBe(2 ** 64 * 243);
    expect(r.log10Digits).toBeGreaterThan(21);
    expect(Number.isFinite(rothThreshold(Number.NaN, Number.NaN, 0).log10Digits)).toBe(true);
    expect(ridoutThreshold(3, 0).log2log2log2C).toBeGreaterThan(90);
    expect(subspaceThreshold(2, 2, 1, 0).log10log2).toBeGreaterThan(70);
  });
});

describe('reading the thresholds in the Lean statements', () => {
  it('computes the Roth exponent exactly, as Lean’s Nat.log does', async () => {
    const { rothLog2TExact, coefficientNorm, tripleLog10, rothThreshold } = await import('@/lib/diophantine/status');
    // d = 3, n = 0: ⌊log₂ 3⌋ = 1, so 2⁶⁴·1·3⁵.
    expect(rothLog2TExact(3, 0)).toBe(B(2) ** B(64) * B(243));
    // d = 4, n = 1: ⌊log₂ 8⌋ = 3, so 2⁶⁴·2⁶·5⁵.
    expect(rothLog2TExact(4, 1)).toBe(B(2) ** B(64) * B(64) * B(3125));
    expect(Number(rothLog2TExact(3, 0))).toBeCloseTo(rothThreshold(3, 0, 3).log2T, -8);
    expect(rothLog2TExact(Number.NaN, Number.NaN)).toBe(rothLog2TExact(2, 0));
    expect(coefficientNorm([-2, 0, 0, 1])).toBe(3);
    expect(tripleLog10(5)).toBe(-1);
    expect(tripleLog10(1e21)).toBeCloseTo(Math.log10(21), 10);
    for (const n of [0, 9]) for (const d of [2, 10]) expect(Number.isFinite(tripleLog10(rothThreshold(d, n, 100).log10Digits))).toBe(true);
  });
});

describe('the exponent race over time', () => {
  it('steps down from Liouville to Roth', async () => {
    const { bestExponentAt } = await import('@/lib/diophantine/status');
    expect(bestExponentAt(3, 1900)).toEqual({ mu: 3, who: 'Liouville' });
    expect(bestExponentAt(3, 1930).mu).toBe(2.5);
    expect(bestExponentAt(3, 1950).mu).toBeCloseTo(Math.sqrt(6), 12);
    expect(bestExponentAt(3, 1960)).toEqual({ mu: 2, who: 'Roth' });
    // Siegel beats Thue for larger degrees: d = 10 gives min(10/(s+1) + s) = 10/3 + 2 or 10/4 + 3 → 5.33…
    expect(bestExponentAt(10, 1925).who).toBe('Siegel');
    expect(bestExponentAt(Number.NaN, Number.NaN).mu).toBe(3);
  });
});

describe('Apéry forms', () => {
  it('are nonzero, certain and shrink at the predicted rate', async () => {
    const { aperyForms, APERY_SLOPE } = await import('@/lib/diophantine/measures');
    const { APERY_B } = await import('@/lib/diophantine/oeis-data');
    const f = aperyForms(150);
    expect(f).toHaveLength(150);
    for (const r of f) {
      expect(Number.isFinite(r.log10Form)).toBe(true);
      expect(Number.isFinite(r.log10Gap)).toBe(true);
    }
    // The form for n = 150 is far below 1 but nonzero.
    expect(f[149].log10Form).toBeLessThan(-25);
    // The Q slider in the Apéry demo goes to 10⁴⁰: every such floor is crossed on the chart.
    expect(Math.min(...f.map((r) => r.log10Form))).toBeLessThan(-40);
    const slope = (f[149].log10Form - f[99].log10Form) / 50;
    // dₙ = lcm(1, …, n) grows like e^(n + o(n)), so the measured rate wanders around the limit.
    expect(slope).toBeLessThan(APERY_SLOPE / 2);
    expect(slope).toBeGreaterThan(APERY_SLOPE * 2);
    // The gap alone shrinks like (1 + √2)^(−4n).
    expect((f[149].log10Gap - f[99].log10Gap) / 50).toBeCloseTo(-4 * Math.log10(1 + Math.SQRT2), 1);
    // The coefficients are integers built from the OEIS Apéry numbers.
    expect(aperyForms(19)[18].B % BigInt(APERY_B[19])).toBe(BigInt(0));
    expect(aperyForms(Number.NaN)).toHaveLength(1);
    expect(aperyForms(1e9)).toHaveLength(150);
  });
});

describe('Littlewood helpers', () => {
  it('draws the orbit on the torus and names the pairs', async () => {
    const { orbitPoints, splitById, padicValuation, LITTLEWOOD_PAIRS, startLittlewood, stepLittlewood } = await import('@/lib/diophantine/littlewood');
    const a = splitById('sqrt2');
    const b = splitById('cbrt4');
    const pts = orbitPoints(a, b, 1e9);
    expect(pts).toHaveLength(20_000);
    expect(pts.every(([x, y]) => x >= 0 && x < 1 && y >= 0 && y < 1)).toBe(true);
    expect(pts[0][0]).toBeCloseTo(Math.SQRT2 - 1, 12);
    expect(pts[0][1]).toBeCloseTo(Math.cbrt(4) - 1, 12);
    expect(orbitPoints(a, b, Number.NaN)).toHaveLength(1);
    expect(padicValuation(48, 2)).toBe(4);
    expect(padicValuation(7, 3)).toBe(0);
    for (const pair of LITTLEWOOD_PAIRS) {
      const st = startLittlewood();
      stepLittlewood(st, splitById(pair.a), splitById(pair.b), null, 20_000, 20_000);
      expect(Number.isFinite(st.best), pair.id).toBe(true);
      expect(st.best, pair.id).toBeLessThan(0.1);
    }
  });
});
