import { describe, expect, it } from 'vitest';
import {
  BENCHMARKS,
  bellNumbers,
  blocksToExceed,
  harmonic,
  logFactorial,
  partialSums,
  rearrange,
  rearrangeSquares,
  rearrangementRatio,
  runTests,
  seriesById,
  towerCentres,
  towerEdges,
  zeta,
} from '@/lib/calculus/series';

const last = (spec: string, p = 0, N = 100_000) => {
  const s = partialSums(seriesById(spec), p, N);
  return s[s.length - 1];
};

describe('partial sums', () => {
  it('approach the known sums', () => {
    // ζ(2) = π²/6, with tail ≈ 1/N
    const b = last('basel');
    expect(b.n).toBe(100_000);
    expect(Math.PI ** 2 / 6 - b.s).toBeCloseTo(1e-5, 9);
    expect(last('n2n').s).toBeCloseTo(2, 12);
    expect(last('altHarmonic').s).toBeCloseTo(-Math.LN2, 4);
    expect(last('geometric', 0.5).s).toBeCloseTo(2, 12);
    expect(last('geometric', -0.6).s).toBeCloseTo(1 / 1.6, 12);
  });

  it('confirm Dobiński: ∑ nᵏ/n! = e·Bₖ', () => {
    expect(bellNumbers(6)).toEqual([1, 1, 2, 5, 15, 52, 203]);
    for (const k of [0, 1, 2, 3, 6]) {
      const spec = seriesById('dobinski');
      expect(last('dobinski', k, 200).s).toBeCloseTo(spec.sum!(k)!.value, 9);
    }
  });

  it('show the harmonic series growing like ln N', () => {
    const h = last('harmonic', 0, 1_000_000).s;
    expect(h - Math.log(1e6)).toBeCloseTo(0.5772156649, 5);
    expect(harmonic(1000)).toBeGreaterThan(Math.log(1001));
  });

  it('evaluates ζ(p) with an Euler–Maclaurin tail', () => {
    expect(zeta(2)).toBeCloseTo(Math.PI ** 2 / 6, 12);
    expect(zeta(4)).toBeCloseTo(Math.PI ** 4 / 90, 12);
    expect(zeta(3)).toBeCloseTo(1.2020569031595942, 12);
  });

  it('uses Stirling for large factorials', () => {
    expect(logFactorial(10)).toBeCloseTo(Math.log(3628800), 12);
    let exact = 0;
    for (let k = 2; k <= 2500; k++) exact += Math.log(k);
    expect(logFactorial(2500)).toBeCloseTo(exact, 6);
    // n!/nⁿ, the ratio of consecutive terms tends to 1/e
    const f = seriesById('factorial');
    expect(f.term(201, 0) / f.term(200, 0)).toBeCloseTo(1 / Math.E, 2);
    expect(f.term(2000, 0)).toBe(0); // underflows harmlessly
  });
});

describe('convergence tests', () => {
  const verdicts = (id: string, p = 0, bench = 2) =>
    Object.fromEntries(runTests(seriesById(id), p, BENCHMARKS[bench]).map((t) => [t.id, t.verdict]));

  it('admit the ratio test is inconclusive for p-series', () => {
    for (const p of [0.5, 1, 2, 3]) expect(verdicts('p', p).ratio).toBe('inconclusive');
    expect(verdicts('p', 2).integral).toBe('converges');
    expect(verdicts('p', 0.5).integral).toBe('diverges');
    expect(verdicts('basel').root).toBe('inconclusive');
  });

  it('decide the decisive cases', () => {
    expect(verdicts('factorial').ratio).toBe('converges');
    expect(verdicts('dobinski', 3).ratio).toBe('converges');
    expect(verdicts('geometric', 1.2).nth).toBe('diverges');
    expect(verdicts('geometric', -0.5).alternating).toBe('converges');
    expect(verdicts('altHarmonic').alternating).toBe('converges');
    expect(verdicts('nlogn').integral).toBe('diverges');
    expect(verdicts('sinn').ratio).toBe('does not apply');
    expect(verdicts('sinn', 0, 2).comparison).toBe('converges');
  });

  it('report comparisons that prove nothing as inconclusive', () => {
    // 1/(n ln n) is smaller than the divergent 1/n
    expect(verdicts('nlogn', 0, 1).comparison).toBe('inconclusive');
    // n/2ⁿ is bigger than the convergent (1/2)ⁿ
    expect(verdicts('n2n', 0, 3).comparison).toBe('inconclusive');
    // the alternating harmonic series is not absolutely convergent, which does not mean it diverges
    expect(verdicts('altHarmonic', 0, 1).comparison).toBe('inconclusive');
    expect(verdicts('harmonic', 0, 1).comparison).toBe('diverges');
    expect(verdicts('sqrt', 0, 1).comparison).toBe('diverges');
  });
});

describe('the harmonic tower', () => {
  it('reaches H_N/2 with every sub-stack balanced on the edge below', () => {
    const N = 30;
    const edges = towerEdges(N);
    expect(edges[0]).toBeCloseTo(harmonic(N) / 2, 12);
    const centres = towerCentres(edges);
    // the top k blocks balance exactly on the right edge of block k + 1
    for (let k = 1; k < N; k++) expect(centres[k - 1]).toBeCloseTo(edges[k], 12);
    // and the whole tower on the table’s edge at 0
    expect(centres[N - 1]).toBeCloseTo(0, 12);
  });

  it('needs 4, 31 and 227 blocks to overhang by 1, 2 and 3 lengths', () => {
    expect(blocksToExceed(1)).toBe(4);
    expect(blocksToExceed(2)).toBe(31);
    expect(blocksToExceed(3)).toBe(227);
  });
});

describe('Riemann rearrangement', () => {
  it('converges to any target, using positives and negatives in ratio e^(2T)/4', () => {
    for (const T of [-1, 0, Math.LN2, Math.PI]) {
      const r = rearrange(T, 200_000);
      expect(Math.abs(r.sums[r.sums.length - 1] - T)).toBeLessThan(1e-3);
      expect(r.positives / r.negatives).toBeCloseTo(rearrangementRatio(T), 1);
    }
  });

  it('cannot move an absolutely convergent series', () => {
    for (const T of [-2, 0, 3]) {
      const { signs } = rearrange(T, 200_000);
      const s = rearrangeSquares(signs);
      expect(s[s.length - 1]).toBeCloseTo(Math.PI ** 2 / 12, 3);
    }
  });
});
