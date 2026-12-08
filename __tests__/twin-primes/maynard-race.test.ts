import { describe, expect, it } from 'vitest';
import { MAX_K, POLYMATH_MK, buildBasis, maxDegree, evaluateF, exactM2, mkUpperBound, optimiseMk, partitionsNoOnes } from '@/lib/twin-primes/maynard';
import { CONDITIONAL, MILESTONES, RACE_X_DOMAIN, createZhangTuple, racePlotX, runZhangTupleFor, translateCensus } from '@/lib/twin-primes/race';
import { NAMED_TUPLES, narrowestWidth } from '@/lib/twin-primes/admissible-data';

describe('Maynard’s variational problem', () => {
  it('computes M₂ exactly from the Lambert function', () => {
    expect(exactM2()).toBeCloseTo(1.3859332759981942, 12);
  });

  it('approaches the Polymath8b values for k = 2 … 5 without exceeding the truth', () => {
    const expected: Record<number, number> = { 2: 1.38593, 3: 1.64644, 4: 1.8454, 5: 2.00714 };
    for (const k of [2, 3, 4, 5]) {
      const r = optimiseMk(k, k <= 3 ? 10 : 8);
      // Within 2 × 10⁻⁵ of Polymath8b's lower bound (printed to 5 places), and below the upper bound.
      expect(r.value, `k = ${k}`).toBeGreaterThan(expected[k] - 2e-5);
      expect(r.value).toBeLessThan(mkUpperBound(k));
    }
    // M₂ is known exactly; no polynomial may beat it.
    expect(optimiseMk(2, 10).value).toBeLessThanOrEqual(exactM2() + 1e-9);
    // Maynard’s M₅ > 2, the threshold for gaps of 12 under Elliott–Halberstam.
    expect(optimiseMk(5, 6).value).toBeGreaterThan(2);
    expect(optimiseMk(4, 10).value).toBeLessThan(2);
  });

  it('improves (weakly) with the degree and stays finite at the slider extremes', () => {
    for (const [k, top] of [[2, 8], [6, 6]]) {
      let last = 0;
      for (let d = 0; d <= top; d++) {
        const v = optimiseMk(k, d).value;
        expect(Number.isFinite(v)).toBe(true);
        expect(v).toBeGreaterThanOrEqual(last - 1e-9);
        last = v;
      }
    }
    expect(optimiseMk(1, -3).k).toBe(2);
    const big = optimiseMk(99, 99);
    expect([big.k, big.degree]).toEqual([MAX_K, maxDegree(MAX_K)]);
    expect(Number.isFinite(big.value)).toBe(true);
  });

  it('returns an F whose Rayleigh quotient is the reported value', () => {
    // Monte Carlo check of k J / I for the optimal F at k = 2 by quadrature on a grid.
    const r = optimiseMk(2, 6);
    const n = 400;
    let I = 0;
    let J = 0;
    for (let i = 0; i < n; i++) {
      const t1 = (i + 0.5) / n;
      let inner = 0;
      for (let j = 0; j < n; j++) {
        const t2 = (j + 0.5) / n;
        if (t1 + t2 > 1) continue;
        const f = evaluateF(r, [t1, t2]);
        I += f * f;
        inner += f / n;
      }
      J += (inner * inner) / n;
    }
    I /= n * n;
    expect((2 * J) / I).toBeCloseTo(r.value, 2);
    expect(evaluateF(r, [0.8, 0.8])).toBe(0);
  });

  it('builds partitions without parts equal to 1', () => {
    expect(partitionsNoOnes(6, 3)).toEqual([[6], [4, 2], [3, 3], [2, 2, 2]]);
    expect(buildBasis(2, 2).map((b) => [b.c, b.lambda.join('')])).toEqual([
      [0, ''],
      [1, ''],
      [2, ''],
      [0, '2'],
    ]);
    expect(POLYMATH_MK.find((r) => r.k === 54)!.lower).toBeGreaterThan(4);
    expect(POLYMATH_MK.find((r) => r.k === 50)!.lower).toBeLessThan(4);
  });
});

describe('the race from 70 million to 246', () => {
  it('matches every bound to the narrowest admissible tuple of its size', () => {
    for (const m of [...MILESTONES, ...CONDITIONAL].filter((m) => m.k <= 342)) {
      expect(narrowestWidth(m.k), m.id).toBe(m.bound);
    }
    // H(632) is beyond the table of proven minima; Polymath8a's 4680 is the width of the tuple it found.
    expect(narrowestWidth(632)).toBeUndefined();
    for (const t of NAMED_TUPLES) expect(MILESTONES.some((m) => m.k === t.tuple.length && m.bound === Math.max(...t.tuple))).toBe(true);
  });

  it('recomputes Zhang’s tuple: 3,500,000 consecutive primes after 3,500,000 span less than 70 million', () => {
    const z = createZhangTuple(3_500_000);
    let slices = 0;
    while (runZhangTupleFor(z, 5)) slices++;
    expect(slices).toBeGreaterThan(1);
    expect(z.taken).toBe(3_500_000);
    expect(z.first).toBe(3_500_017);
    expect(z.last - z.first).toBe(59_874_594);
    expect(z.last - z.first).toBeLessThan(70_000_000);
  }, 60_000);

  it('handles tiny Zhang tuples', () => {
    const z = createZhangTuple(0);
    while (runZhangTupleFor(z, 1e9));
    // k₀ = 2: the two primes after 2 are 3 and 5.
    expect([z.first, z.last]).toEqual([3, 5]);
  });

  it('counts primes in translates of the width-246 tuple', () => {
    const t = NAMED_TUPLES[0].tuple;
    const c = translateCensus(t, 100_000);
    expect(c.histogram.reduce((a, b) => a + b, 0)).toBe(100_000);
    expect(c.bestCount).toBeGreaterThanOrEqual(10);
    // Translates with at least two primes keep turning up.
    expect(c.histogram.slice(2).reduce((a, b) => a + b, 0)).toBeGreaterThan(1000);
    expect(translateCensus([0, 2], -5).histogram.reduce((a, b) => a + b, 0)).toBe(1);
  });

  it('places every milestone inside the race chart, the 2026 ones apart', () => {
    const all = [...MILESTONES, ...CONDITIONAL];
    for (const m of all) {
      const x = racePlotX(m);
      expect(x, m.id).toBeGreaterThan(RACE_X_DOMAIN[0]);
      expect(x, m.id).toBeLessThan(RACE_X_DOMAIN[1]);
    }
    const recent = MILESTONES.filter((m) => m.year > 2020).map(racePlotX).sort((a, b) => a - b);
    for (let i = 1; i < recent.length; i++) expect(recent[i] - recent[i - 1]).toBeGreaterThan(0.4);
  });
});
