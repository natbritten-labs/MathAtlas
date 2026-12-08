import { describe, expect, it } from 'vitest';
import {
  PATTERNS,
  constellationPrediction,
  constellationProgress,
  createConstellationScan,
  logIntegral,
  runConstellationScanFor,
  scanConstellations,
  singularSeries,
} from '@/lib/twin-primes/constellations';
import { TWIN_PRIME_CONSTANT, li2 } from '@/lib/twin-primes/hardy-littlewood';
import { TWIN_COUNTS } from '@/lib/twin-primes/twin-counts';
import { NARROWEST_WIDTHS, narrowestWidth, NAMED_TUPLES } from '@/lib/twin-primes/admissible-data';
import { isAdmissible } from '@/lib/twin-primes/admissible';
import { createTupleSearch, greedyWindow, searchNarrowTuple, stepTupleSearch } from '@/lib/twin-primes/tuple-search';

const idx = (id: string) => PATTERNS.findIndex((p) => p.id === id);

describe('the Hardy–Littlewood singular series', () => {
  it('reproduces the published constants', () => {
    expect(singularSeries([0, 2])).toBeCloseTo(2 * TWIN_PRIME_CONSTANT, 8);
    // Cousins and twins share a constant; sexy pairs get the extra factor 2 from p = 3.
    expect(singularSeries([0, 4])).toBeCloseTo(2 * TWIN_PRIME_CONSTANT, 8);
    expect(singularSeries([0, 6])).toBeCloseTo(4 * TWIN_PRIME_CONSTANT, 8);
    // OEIS A271886: 2.8582485957…; A061642: 4.1511808632…
    expect(singularSeries([0, 2, 6])).toBeCloseTo(2.8582485957192, 8);
    expect(singularSeries([0, 4, 6])).toBeCloseTo(2.8582485957192, 8);
    expect(singularSeries([0, 2, 6, 8])).toBeCloseTo(4.1511808632374, 8);
    expect(singularSeries([0, 2, 4])).toBe(0);
  });

  it('integrates 1/(log t)^k', () => {
    expect(logIntegral(1e6, 2) / li2(1e6)).toBeCloseTo(1, 9);
    expect(logIntegral(2, 3)).toBe(0);
    expect(constellationPrediction([0, 2], 1e8) / (2 * TWIN_PRIME_CONSTANT * li2(1e8))).toBeCloseTo(1, 6);
  });
});

describe('counting constellations', () => {
  it('matches the published counts below 10^n', () => {
    const N = 8;
    const xs: number[] = [];
    for (let n = 1; n <= N; n++) xs.push(10 ** n - 1, 10 ** n - 7, 10 ** n - 9);
    const scan = scanConstellations(xs);
    const at = (x: number) => scan.snapshots.find((r) => r.x === x)!.counts;
    // Twins (A007508) and cousins by lower member (A152052).
    const cousins = [2, 9, 41, 203, 1216, 8144, 58622, 440258];
    for (let n = 1; n <= N; n++) {
      expect(at(10 ** n - 1)[idx('twin')], `twins 10^${n}`).toBe(TWIN_COUNTS[n - 1].count);
      expect(at(10 ** n - 1)[idx('cousin')], `cousins 10^${n}`).toBe(cousins[n - 1]);
    }
    // Triples with all members below 10^n (A055737): smallest member ≤ 10^n − 7.
    const triples = [0, 8, 30, 112, 507, 2837, 17220, 111156];
    // Quadruplets with largest member below 10^n (A050258): smallest member ≤ 10^n − 9.
    const quads = [0, 2, 5, 12, 38, 166, 899, 4768];
    for (let n = 1; n <= N; n++) {
      const c = at(10 ** n - 7);
      expect(c[idx('triplet-a')] + c[idx('triplet-b')], `triples 10^${n}`).toBe(triples[n - 1]);
      if (n > 1) expect(at(10 ** n - 9)[idx('quadruplet')], `quadruplets 10^${n}`).toBe(quads[n - 1]);
    }
  }, 60_000);

  it('counts the same in slices, and the prediction is close at 10^7', () => {
    const xs = [1e5, 1e6, 1e7];
    const whole = scanConstellations(xs);
    const sliced = createConstellationScan(xs);
    while (runConstellationScanFor(sliced, 0));
    expect(sliced.snapshots).toEqual(whole.snapshots);
    expect(constellationProgress(sliced)).toBe(1);
    const last = whole.snapshots[2].counts;
    PATTERNS.forEach((p, i) => {
      const ratio = last[i] / constellationPrediction(p.offsets, 1e7);
      const tolerance = p.offsets.length === 2 ? 0.03 : p.offsets.length === 3 ? 0.05 : 0.06;
      expect(Math.abs(ratio - 1), p.id).toBeLessThan(tolerance);
    });
  });
});

describe('the greedy search for narrow admissible tuples', () => {
  it('finds admissible tuples, never narrower than H(k), and equal to H(k) for small k', () => {
    for (let k = 2; k <= 12; k++) {
      const r = searchNarrowTuple(k)!;
      expect(r.tuple).toHaveLength(k);
      expect(isAdmissible(r.tuple)).toBe(true);
      expect(r.width).toBe(narrowestWidth(k));
    }
  });

  it('stays within a few percent of H(k) up to k = 50', () => {
    for (const k of [20, 30, 50]) {
      const r = searchNarrowTuple(k)!;
      expect(isAdmissible(r.tuple)).toBe(true);
      expect(r.width).toBeGreaterThanOrEqual(narrowestWidth(k)!);
      expect(r.width / narrowestWidth(k)!).toBeLessThan(1.1);
    }
  });

  it('runs in slices and handles the extremes', () => {
    const t = createTupleSearch(10);
    let slices = 0;
    while (stepTupleSearch(t, 0)) slices++;
    expect(slices).toBeGreaterThan(5);
    expect(t.best!.width).toBe(32);
    expect(greedyWindow(1, 0, 10)!.width).toBe(0);
    expect(greedyWindow(0, 0, 10)).toBeNull();
    expect(greedyWindow(10, 0, 5)).toBeNull();
    expect(createTupleSearch(1e9).k).toBe(400);
  });

  it('agrees with the bundled tables', () => {
    expect(NARROWEST_WIDTHS[49]).toBe(246);
    expect(NAMED_TUPLES.every((t) => isAdmissible(t.tuple))).toBe(true);
  });
});
