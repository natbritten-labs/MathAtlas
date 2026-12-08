import { describe, expect, it } from 'vitest';
import { createPrimeStream, primeTable, runPrimeStreamFor, stepPrimeStream } from '@/lib/twin-primes/sieve';
import { createTwinScan, logCheckpoints, runTwinScanFor, scanTwins, snapshotAt, twinScanProgress } from '@/lib/twin-primes/twin-scan';
import { RECOMPUTABLE_EXPONENT, TWIN_COUNTS } from '@/lib/twin-primes/twin-counts';
import { C2_DIGITS, TWIN_PRIME_CONSTANT, c2PartialProducts, li, li2, localFactor, twinPrediction, twinPredictionSimple } from '@/lib/twin-primes/hardy-littlewood';
import { MAXIMAL_GAPS, TWO_POW_64 } from '@/lib/twin-primes/maximal-gaps';
import { NAMED_TUPLES, NARROWEST_WIDTHS, narrowestWidth } from '@/lib/twin-primes/admissible-data';
import { checkAdmissible, coverage, isAdmissible } from '@/lib/twin-primes/admissible';
import { TWIN_RECORDS, recordExpression, recordLog10 } from '@/lib/twin-primes/records';

describe('the segmented sieve', () => {
  it('agrees with a plain sieve across many segment boundaries', () => {
    const N = 2_000_003;
    const table = primeTable(N);
    const seen: number[] = [];
    const s = createPrimeStream(N);
    while (stepPrimeStream(s, (p) => seen.push(p)));
    const expected: number[] = [];
    for (let i = 0; i <= N; i++) if (table[i]) expected.push(i);
    expect(seen).toEqual(expected);
    expect(seen.length).toBe(148_934);
  });

  it('handles tiny limits and stays finite at the extremes', () => {
    for (const [n, count] of [[0, 0], [1, 0], [2, 1], [3, 2], [10, 4], [11, 5]] as const) {
      const out: number[] = [];
      const s = createPrimeStream(n);
      while (runPrimeStreamFor(s, 1e9, (p) => out.push(p)));
      expect(out.length, `n = ${n}`).toBe(count);
    }
    expect(primeTable(-5).length).toBe(1);
  });
});

describe('twin counts', () => {
  it(`recomputes every published π₂(10ⁿ) up to 10^${RECOMPUTABLE_EXPONENT}, and the Brun partial sums`, () => {
    const xs = Array.from({ length: RECOMPUTABLE_EXPONENT }, (_, i) => 10 ** (i + 1));
    const scan = scanTwins(xs);
    for (const row of TWIN_COUNTS.slice(0, RECOMPUTABLE_EXPONENT)) {
      expect(snapshotAt(scan, 10 ** row.exponent)?.twins, `10^${row.exponent}`).toBe(row.count);
    }
    // π(10^8) = 5,761,455.
    expect(snapshotAt(scan, 1e8)?.primes).toBe(5_761_455);
    // B(10^8), the sum over the 440,312 pairs, is 1.7588156 to seven places.
    expect(snapshotAt(scan, 1e8)!.brun).toBeCloseTo(1.7588156, 6);
    expect(snapshotAt(scan, 100)!.brun).toBeCloseTo(1 / 3 + 1 / 5 + 1 / 5 + 1 / 7 + 1 / 11 + 1 / 13 + 1 / 17 + 1 / 19 + 1 / 29 + 1 / 31 + 1 / 41 + 1 / 43 + 1 / 59 + 1 / 61 + 1 / 71 + 1 / 73, 14);
  }, 60_000);

  it('counts a pair whose smaller member is at the checkpoint and whose larger is past it', () => {
    // (101, 103): π₂(101) = 9, π₂(102) = 9, π₂(100) = 8.
    const scan = scanTwins([100, 101, 102, 103]);
    expect(scan.snapshots.map((r) => r.twins)).toEqual([8, 9, 9, 9]);
    expect(scan.snapshots.map((r) => r.primes)).toEqual([25, 26, 26, 27]);
  });

  it('counts the same in slices of any size as in one go', () => {
    const xs = logCheckpoints(3_000_000, 6);
    const whole = scanTwins(xs);
    const sliced = createTwinScan(xs);
    let steps = 0;
    while (runTwinScanFor(sliced, 0)) steps++;
    expect(steps).toBeGreaterThan(5);
    expect(twinScanProgress(sliced)).toBe(1);
    expect(sliced.snapshots).toEqual(whole.snapshots);
    expect(sliced.gapCounts).toEqual(whole.gapCounts);
  });

  it('builds sorted checkpoints that include each power of ten', () => {
    const xs = logCheckpoints(1e6);
    expect(xs).toContain(1e6);
    expect(xs).toContain(1000);
    for (let i = 1; i < xs.length; i++) expect(xs[i]).toBeGreaterThan(xs[i - 1]);
  });
});

describe('maximal gaps', () => {
  it('has the 85 OEIS rows, gaps increasing, and the first 80 below 2^64', () => {
    expect(MAXIMAL_GAPS).toHaveLength(85);
    for (let i = 1; i < MAXIMAL_GAPS.length; i++) {
      expect(MAXIMAL_GAPS[i].gap).toBeGreaterThan(MAXIMAL_GAPS[i - 1].gap);
      expect(BigInt(MAXIMAL_GAPS[i].p) > BigInt(MAXIMAL_GAPS[i - 1].p)).toBe(true);
    }
    expect(BigInt(MAXIMAL_GAPS[79].p) < BigInt(TWO_POW_64)).toBe(true);
    expect(BigInt(MAXIMAL_GAPS[80].p) > BigInt(TWO_POW_64)).toBe(true);
  });

  it('recomputes every maximal gap below 10^8', () => {
    const scan = scanTwins([1e8]);
    const published = MAXIMAL_GAPS.filter((r) => Number(r.p) + r.gap <= 1e8).map((r) => ({ p: Number(r.p), gap: r.gap }));
    expect(published.length).toBe(25);
    expect(scan.maximalGaps).toEqual(published);
  }, 60_000);
});

describe('the Hardy–Littlewood prediction', () => {
  it('computes li(x) to published values', () => {
    expect(li(2)).toBeCloseTo(1.045163780117492, 12);
    expect(li(1e6)).toBeCloseTo(78627.54915946732, 6);
    expect(li(1e10) / 455055614.5866 - 1).toBeLessThan(1e-11);
    expect(Number.isNaN(li(1))).toBe(true);
    expect(Number.isNaN(li(-3))).toBe(true);
  });

  it('matches the integral by direct quadrature', () => {
    for (const x of [10, 1e3, 1e6]) {
      // Simpson in u = log t: ∫ e^u / u² du.
      const a = Math.log(2);
      const b = Math.log(x);
      const n = 20_000;
      const h = (b - a) / n;
      let s = 0;
      for (let i = 0; i <= n; i++) {
        const u = a + i * h;
        const f = Math.exp(u) / (u * u);
        s += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * f;
      }
      expect(li2(x) / ((s * h) / 3)).toBeCloseTo(1, 9);
    }
    expect(li2(1)).toBe(0);
  });

  it('predicts the published counts ever more closely', () => {
    for (const row of TWIN_COUNTS.filter((r) => r.exponent >= 6)) {
      const ratio = row.count / twinPrediction(10 ** row.exponent);
      const tolerance = row.exponent >= 13 ? 1e-5 : row.exponent >= 8 ? 3e-4 : 0.01;
      expect(Math.abs(ratio - 1), `10^${row.exponent}`).toBeLessThan(tolerance);
    }
    // At 10^18 the prediction is off by less than one part in ten million.
    expect(Math.abs(TWIN_COUNTS[17].count / twinPrediction(1e18) - 1)).toBeLessThan(1e-7);
    // The cruder x/(log x)² is far lower.
    expect(twinPredictionSimple(1e18) / TWIN_COUNTS[17].count).toBeLessThan(0.98);
    expect(twinPredictionSimple(0.5)).toBe(0);
  });

  it('has C₂ to 30 places, and the partial products converge to it', () => {
    expect(C2_DIGITS.startsWith('0.6601618158468695739278121')).toBe(true);
    expect(TWIN_PRIME_CONSTANT).toBeCloseTo(0.66016181584687, 14);
    const pts = c2PartialProducts(1e6);
    const last = pts[pts.length - 1];
    expect(last.p).toBe(999_983);
    expect(Math.abs(last.value - TWIN_PRIME_CONSTANT)).toBeLessThan(1e-6);
    for (let i = 1; i < pts.length; i++) expect(pts[i].value).toBeLessThanOrEqual(pts[i - 1].value);
    expect(localFactor(3)).toBeCloseTo(0.75, 15);
    expect(c2PartialProducts(2)).toEqual([{ p: 3, value: 0.75 }]);
  });
});

describe('admissible tuples', () => {
  it('rejects tuples that cover every class of some prime', () => {
    expect(checkAdmissible([0, 2, 4]).blocker).toBe(3);
    expect(isAdmissible([0, 2, 6])).toBe(true);
    expect(isAdmissible([0, 4, 6])).toBe(true);
    expect(isAdmissible([0, 1])).toBe(false);
    expect(coverage([0, 2, 6], 3).free).toEqual([1]);
  });

  it('checks every bundled tuple: admissible, of the stated size and width', () => {
    const sizes: Record<string, [number, number]> = { 'polymath-246': [50, 246], 'axiom-212': [45, 212], 'openai-186': [40, 186] };
    for (const t of NAMED_TUPLES) {
      const report = checkAdmissible(t.tuple);
      expect(report.admissible, t.id).toBe(true);
      expect(new Set(t.tuple).size, t.id).toBe(sizes[t.id][0]);
      expect(report.width, t.id).toBe(sizes[t.id][1]);
      // Never narrower than the proven minimum.
      expect(report.width).toBeGreaterThanOrEqual(narrowestWidth(t.tuple.length)!);
    }
    expect(narrowestWidth(50)).toBe(246);
    expect(narrowestWidth(105)).toBe(600);
    expect(narrowestWidth(49)).toBe(240);
    expect(narrowestWidth(0)).toBeUndefined();
    expect(NARROWEST_WIDTHS).toHaveLength(342);
  });

  it('recomputes H(k) by exhaustive search for k ≤ 7', () => {
    // Every k-subset of even numbers in [0, w] containing 0 and w, smallest w first.
    const search = (k: number): number => {
      for (let w = 2; ; w += 2) {
        const evens: number[] = [];
        for (let e = 2; e < w; e += 2) evens.push(e);
        const pick = (start: number, chosen: number[]): boolean => {
          if (chosen.length === k - 2) return isAdmissible([0, ...chosen, w]);
          for (let i = start; i < evens.length; i++) if (pick(i + 1, [...chosen, evens[i]])) return true;
          return false;
        };
        if (pick(0, [])) return w;
      }
    };
    for (let k = 2; k <= 7; k++) expect(search(k), `k = ${k}`).toBe(narrowestWidth(k));
  });
});

describe('the record twin primes', () => {
  it('recomputes each digit count from its expression', () => {
    expect(TWIN_RECORDS).toHaveLength(20);
    for (const r of TWIN_RECORDS) expect(Math.floor(recordLog10(r)) + 1, recordExpression(r)).toBe(r.digits);
    expect(recordExpression(TWIN_RECORDS[0])).toBe('2996863034895 · 2^1290000 ± 1');
    expect(recordExpression(TWIN_RECORDS[3])).toBe('669821552^16384 − 669821552^8192 ± 1');
  });
});
