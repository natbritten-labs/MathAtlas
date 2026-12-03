import { describe, expect, it, vi } from 'vitest';
import { makeRng } from '@/lib/rh/numerics';
import { li, mertens, primeCounts } from '@/lib/rh/primes';
import { hardyZ, zetaZeros } from '@/lib/rh/zeta';
import { ZERO_COMPUTATIONS } from '@/lib/rh/riemann-siegel';
import {
  BAYS_HUDSON_U,
  BIAS_VARIANCE,
  FAILED_PATTERNS,
  FIRST_CROSSING_U,
  HURST,
  MERTENS_COUNTEREXAMPLE_BELOW_U,
  MERTENS_HOLDS_BELOW,
  MERTENS_MILESTONES,
  MERTENS_RECORD_FROM,
  NO_CROSSING_BELOW_U,
  ODLYZKO_TE_RIELE,
  RACE_MILESTONES,
  RUBINSTEIN_SARNAK_DENSITY,
  SUM_INVERSE_SQUARES,
  advanceMertensScan,
  advanceZeroScan,
  archBetween,
  besselJ0,
  biasDensity,
  biasTail,
  closePairs,
  fastZeros,
  firstGramFailure,
  firstRaceLeadChange,
  gaussianDamping,
  heightOfZeroNumber,
  liouvilleMaximum,
  makeBiasLaw,
  makeMertensScan,
  makePhaseGrid,
  makeWaveSearch,
  makeWaveSet,
  makeZeroScan,
  mertensFormula,
  mertensSmallTerms,
  mertensWave,
  minimise,
  piLiBias,
  piLiFormula,
  piLiWaves,
  scaledEi,
  searchWaveSum,
  stepBiasLaw,
  stepPhaseGrid,
  waveSum,
  zerosBelow,
  zetaPrimeAtZero,
  zetaPrimeFromZ,
} from '@/lib/rh/evidence';

vi.setConfig({ testTimeout: 30_000 });

const LIMIT = 1.1e7;
const pi = primeCounts(LIMIT);
const M = mertens(LIMIT);
/** Every zero up to height 10,000, by the scan the demos run. */
const scan = makeZeroScan();
advanceZeroScan(scan, 10_000);
const zeros = scan.zeros;

/** Ten values of x from 10³ to 10⁷, evenly spaced in ln x. */
const TEST_X = Array.from({ length: 10 }, (_, i) => 10 ** (3 + (4 * i) / 9));
const SIGMA = 0.01;

/**
 * The average of a staircase quantity f(n, u), n = ⌊eᵘ⌋, against a Gaussian of
 * width sigma in u centred at omega: the same smoothing the formula gets from
 * `gaussianDamping`, done directly on sieved values.
 */
function gaussianAverage(omega: number, sigma: number, f: (n: number, u: number) => number): number {
  const a = Math.floor(Math.exp(omega - 6 * sigma));
  const b = Math.ceil(Math.exp(omega + 6 * sigma));
  let numerator = 0;
  let denominator = 0;
  for (let n = a; n <= b; n++) {
    const pieces = n < 5000 ? 16 : n < 1e5 ? 4 : 1;
    for (let j = 0; j < pieces; j++) {
      const x = n + (j + 0.5) / pieces;
      const u = Math.log(x);
      const weight = Math.exp(-0.5 * ((u - omega) / sigma) ** 2) / (x * pieces);
      numerator += weight * f(n, u);
      denominator += weight;
    }
  }
  return numerator / denominator;
}

describe('the zero scan', () => {
  it('finds the 10,142 zeros below height 10,000, the known count', () => {
    expect(zerosBelow(scan, 10_000)).toBe(10142);
    expect(zerosBelow(scan, 1000)).toBe(649);
    expect(zerosBelow(scan, 100)).toBe(29);
  });

  it('agrees with the module’s Euler–Maclaurin search on the first thousand zeros', () => {
    const reference = zetaZeros(1000);
    let worst = 0;
    for (let i = 0; i < 1000; i++) worst = Math.max(worst, Math.abs(reference[i] - zeros[i]));
    expect(worst).toBeLessThan(1e-7);
    expect(fastZeros(30)[29]).toBeCloseTo(101.3178510057, 7);
  });

  it('records the largest |Z| below 10,000', () => {
    expect(scan.largest.value).toBeGreaterThan(16);
    expect(scan.largest.value).toBeLessThan(17);
    expect(Math.abs(hardyZ(scan.largest.at))).toBeCloseTo(scan.largest.value, 6);
  });

  it('minimise finds the bottom of a dip', () => {
    const bottom = minimise((t) => (t - 1.25) ** 2 + 3, 0, 2);
    expect(bottom.at).toBeCloseTo(1.25, 7);
    expect(bottom.value).toBeCloseTo(3, 12);
  });

  it('turns a number of zeros into a height', () => {
    // Titchmarsh's 1,041 zeros reach height 1,468; Platt and Trudgian's 1.2363 × 10¹³ reach 3 × 10¹².
    expect(heightOfZeroNumber(1041)).toBeCloseTo(1468, -1);
    expect(heightOfZeroNumber(1.2363e13) / 3e12).toBeCloseTo(1, 3);
    expect(heightOfZeroNumber(10142) / zeros[10141]).toBeCloseTo(1, 3);
    const counts = ZERO_COMPUTATIONS.filter((c) => [1903, 1936, 1956, 1986, 2021].includes(c.year)).map((c) => c.count);
    const lnln = counts.map((n) => Math.log(Math.log(heightOfZeroNumber(n))));
    // All of history has moved ln ln T from about 1.4 to about 3.4.
    expect(lnln[0]).toBeGreaterThan(1.3);
    expect(lnln[0]).toBeLessThan(1.5);
    expect(lnln[lnln.length - 1]).toBeGreaterThan(3.3);
    expect(lnln[lnln.length - 1]).toBeLessThan(3.4);
  });
});

describe('Lehmer’s near miss', () => {
  const pairs = closePairs(zeros, 0.05);

  it('is found by the scan: zeros 6709 and 6710', () => {
    const lehmer = pairs.find((p) => p.index === 6709);
    expect(lehmer).toBeDefined();
    // Published values: 7005.06286617 and 7005.1005646.
    expect(Math.abs(lehmer!.lower - 7005.062866)).toBeLessThan(1e-5);
    expect(Math.abs(lehmer!.upper - 7005.100565)).toBeLessThan(1e-5);
    expect(lehmer!.normalisedGap).toBeLessThan(0.045);
  });

  it('has an arch between 0.003 and 0.005 high, by two formulas for Z', () => {
    const arch = archBetween(zeros[6708], zeros[6709]);
    expect(arch.height).toBeGreaterThan(0.003);
    expect(arch.height).toBeLessThan(0.005);
    expect(arch.at).toBeGreaterThan(zeros[6708]);
    expect(arch.at).toBeLessThan(zeros[6709]);
    // Euler–Maclaurin summation, about 7,000 terms, against Riemann–Siegel, about 33.
    expect(hardyZ(arch.at)).toBeCloseTo(arch.height, 8);
    expect(hardyZ(zeros[6708])).toBeCloseTo(0, 7);
    expect(hardyZ(zeros[6709])).toBeCloseTo(0, 7);
  });

  it('is the closest pair below 10,000 but not the only close one', () => {
    expect(pairs.map((p) => p.index)).toEqual([4765, 6709]);
    const wider = closePairs(zeros, 0.12);
    expect(wider.length).toBeGreaterThan(5);
    for (const p of wider) expect(Math.abs(p.archHeight)).toBeLessThan(0.05);
    expect(closePairs(zeros, 0.12, 1000)).toEqual([]);
  });
});

describe('the derivative of zeta at a zero', () => {
  it('matches the known |ζ′(½ + 14.1347i)| = 0.79316…', () => {
    const d = zetaPrimeAtZero(zeros[0]);
    expect(Math.hypot(d.re, d.im)).toBeCloseTo(0.7931604, 6);
    expect(d.re).toBeCloseTo(0.783296511, 7);
    expect(d.im).toBeCloseTo(0.124699829, 7);
  });

  it('agrees with a second, independent derivative taken from Z(t)', () => {
    for (const k of [0, 1, 9, 99, 999, 4999, 9999]) {
      const a = zetaPrimeAtZero(zeros[k]);
      const b = zetaPrimeFromZ(zeros[k]);
      const size = Math.hypot(a.re, a.im);
      expect(Math.hypot(a.re - b.re, a.im - b.im) / size).toBeLessThan(1e-6);
    }
  });
});

describe('wave sums', () => {
  const set = makeWaveSet(zeros, 300, (g) => ({ amplitude: 1 / g, phase: 0.3 * g }));

  it('a grid built wave by wave equals the sum taken point by point', () => {
    const grid = makePhaseGrid(700, 760, 501);
    expect(stepPhaseGrid(grid, set, 300, 120)).toBe(120);
    stepPhaseGrid(grid, set, 300);
    for (const j of [0, 1, 137, 500]) expect(grid.sum[j]).toBeCloseTo(waveSum(set, 700 + j * grid.step), 10);
    stepPhaseGrid(grid, set, 40);
    expect(grid.count).toBe(40);
    for (const j of [0, 250, 500]) expect(grid.sum[j]).toBeCloseTo(waveSum(set, 700 + j * grid.step, 40), 10);
  });

  it('a Gaussian average shrinks a wave by exp(−γ²σ²/2)', () => {
    const gamma = 40;
    const sigma = 0.03;
    let numerator = 0;
    let denominator = 0;
    for (let i = -3000; i <= 3000; i++) {
      const v = (i / 3000) * 8 * sigma;
      const w = Math.exp(-0.5 * (v / sigma) ** 2);
      numerator += w * Math.cos(gamma * (5 + v));
      denominator += w;
    }
    expect(numerator / denominator).toBeCloseTo(gaussianDamping(gamma, sigma) * Math.cos(gamma * 5), 9);
  });

  it('a search climbs to a true local maximum and minimum', () => {
    const search = makeWaveSearch();
    const rng = makeRng(7);
    searchWaveSum(search, set, 300, 10, 1000, 400, rng.uniform);
    expect(search.samples).toBe(400);
    for (const record of [search.max, search.min]) {
      const here = waveSum(set, record.at);
      expect(here).toBeCloseTo(record.value, 9);
      const sign = record === search.max ? 1 : -1;
      expect(sign * here).toBeGreaterThanOrEqual(sign * waveSum(set, record.at + 1e-5) - 1e-12);
      expect(sign * here).toBeGreaterThanOrEqual(sign * waveSum(set, record.at - 1e-5) - 1e-12);
    }
    expect(search.max.value).toBeGreaterThan(-search.min.value * 0.3);
  });
});

describe('the race between π(x) and li(x)', () => {
  it('scaledEi is li(eᵛ)·v/eᵛ and tends to 1 + 1/v', () => {
    expect(scaledEi(10)).toBeCloseTo((li(Math.exp(10)) * 10) / Math.exp(10), 12);
    expect(scaledEi(40 - 1e-9)).toBeCloseTo(scaledEi(40 + 1e-9), 10);
    expect(scaledEi(500)).toBeCloseTo(1 + 1 / 500 + 2 / 500 ** 2 + 6 / 500 ** 3, 9);
  });

  it('the bias tends to −1 from below, like −1 − 2/u', () => {
    expect(piLiBias(1000)).toBeCloseTo(-1 - 2 / 1000 - 8 / 1000 ** 2, 6);
    expect(piLiBias(100)).toBeLessThan(-1);
    expect(piLiBias(100)).toBeGreaterThan(-1.03);
    expect(piLiBias(30)).toBeLessThan(piLiBias(300));
  });

  it('the formula with 1,000 zeros matches sieved primes within 0.04 at ten x from 10³ to 10⁷', () => {
    const waves = piLiWaves(zeros, 1000, SIGMA);
    for (const x of TEST_X) {
      const omega = Math.log(x);
      const sieved = gaussianAverage(omega, SIGMA, (n, u) => (pi[n] - li(Math.exp(u))) * u * Math.exp(-u / 2));
      expect(Math.abs(piLiFormula(omega, waves) - sieved)).toBeLessThan(0.04);
      // li is ahead at every one of them.
      expect(sieved).toBeLessThan(-1);
    }
  });

  it('improves with x: within 0.015 from 10⁵ on', () => {
    const waves = piLiWaves(zeros, 1000, SIGMA);
    for (const x of TEST_X.filter((v) => v > 5e4)) {
      const omega = Math.log(x);
      const sieved = gaussianAverage(omega, SIGMA, (n, u) => (pi[n] - li(Math.exp(u))) * u * Math.exp(-u / 2));
      expect(Math.abs(piLiFormula(omega, waves) - sieved)).toBeLessThan(0.015);
    }
  });

  it('the truncated sum comes close to zero near u = 727.95 but, with these zeros, does not cross', () => {
    const waves = piLiWaves(zeros, 10_000);
    let best = -Infinity;
    let at = 0;
    for (let u = 727.9; u <= 728; u += 0.0002) {
      const v = piLiFormula(u, waves);
      if (v > best) {
        best = v;
        at = u;
      }
    }
    expect(best).toBeGreaterThan(-0.1);
    expect(best).toBeLessThan(0.05);
    expect(Math.abs(at - FIRST_CROSSING_U)).toBeLessThan(0.01);
    // Far from typical: over the whole range it sits near −1.
    const rng = makeRng(3);
    let sum = 0;
    for (let i = 0; i < 400; i++) sum += piLiFormula(50 + 950 * rng.uniform(), waves, 500);
    expect(sum / 400).toBeGreaterThan(-1.1);
    expect(sum / 400).toBeLessThan(-0.95);
  });

  it('J₀ is right at small and large arguments', () => {
    expect(besselJ0(0)).toBe(1);
    expect(besselJ0(1)).toBeCloseTo(0.7651976865579666, 14);
    expect(besselJ0(2.404825557695773)).toBeCloseTo(0, 13);
    expect(besselJ0(10)).toBeCloseTo(-0.2459357644513483, 12);
    expect(besselJ0(20)).toBeCloseTo(0.1670246643405832, 7);
    expect(besselJ0(11.9999)).toBeCloseTo(besselJ0(12.0001), 4);
  });

  it('the sum of 1/(¼ + γ²) over zeros approaches its closed form', () => {
    let sum = 0;
    for (const g of zeros) sum += 1 / (0.25 + g * g);
    expect(SUM_INVERSE_SQUARES).toBeCloseTo(0.0230957, 6);
    expect(sum).toBeLessThan(SUM_INVERSE_SQUARES);
    expect(sum).toBeGreaterThan(0.99 * SUM_INVERSE_SQUARES);
    expect(BIAS_VARIANCE).toBeCloseTo(2 * SUM_INVERSE_SQUARES, 15);
  });

  it('reproduces Rubinstein and Sarnak’s density 0.00000026', () => {
    const law = makeBiasLaw();
    expect(stepBiasLaw(law, zeros, 1000, 400)).toBe(400);
    stepBiasLaw(law, zeros, 1000);
    const density = biasTail(law);
    expect(density).toBeGreaterThan(2.55e-7);
    expect(density).toBeLessThan(2.7e-7);
    expect(Math.abs(density - RUBINSTEIN_SARNAK_DENSITY)).toBeLessThan(0.05e-7);
    // The answer does not depend on the grid or, once the tail is filled in, on how many zeros are used.
    const coarse = makeBiasLaw(40, 401);
    stepBiasLaw(coarse, zeros, 1000);
    expect(biasTail(coarse) / density).toBeCloseTo(1, 4);
    const few = makeBiasLaw();
    stepBiasLaw(few, zeros, 100);
    expect(biasTail(few) / density).toBeCloseTo(1, 1);
    // Without the stand-in for the missing zeros the tail is badly underestimated.
    expect(biasTail(few, 0, false)).toBeLessThan(0.1 * density);
  });

  it('the limiting distribution is a probability density centred on −1', () => {
    const law = makeBiasLaw();
    stepBiasLaw(law, zeros, 1000);
    let total = 0;
    let mean = 0;
    let second = 0;
    const h = 0.005;
    for (let x = -3; x <= 1; x += h) {
      const p = biasDensity(law, x);
      total += p * h;
      mean += x * p * h;
      second += (x + 1) ** 2 * p * h;
    }
    expect(total).toBeCloseTo(1, 4);
    expect(mean).toBeCloseTo(-1, 4);
    expect(second).toBeCloseTo(BIAS_VARIANCE, 4);
    expect(biasTail(law, -1)).toBeCloseTo(0.5, 9);
    expect(biasTail(law, -1.3) + biasTail(law, -0.7)).toBeCloseTo(1, 9);
  });
});

describe('the Mertens function', () => {
  const derivatives = zeros.slice(0, 1000).map((g) => zetaPrimeAtZero(g));

  it('the formula with 1,000 zeros matches the sieved M(x)/√x within 0.001 at ten x from 10³ to 10⁷', () => {
    const waves = makeWaveSet(zeros, 1000, (g, k) => mertensWave(g, derivatives[k], SIGMA));
    for (const x of TEST_X) {
      const omega = Math.log(x);
      const sieved = gaussianAverage(omega, SIGMA, (n, u) => M[n] * Math.exp(-u / 2));
      expect(Math.abs(mertensFormula(omega, waves) - sieved)).toBeLessThan(0.001);
    }
  });

  it('without smoothing it still follows the staircase to within one step and the truncation', () => {
    const waves = makeWaveSet(zeros, 1000, (g, k) => mertensWave(g, derivatives[k]));
    for (const x of [1000.5, 31622.5, 1_000_000.5, 9_999_999.5]) {
      expect(Math.abs(mertensFormula(Math.log(x), waves) - M[Math.floor(x)] / Math.sqrt(x))).toBeLessThan(0.03);
    }
  });

  it('the terms not from zeros on the line are −2/√x and smaller', () => {
    const q = ((2 * Math.PI) / 100) ** 2;
    // ζ(3) = 1.2020569…, ζ(5) = 1.0369277….
    expect(mertensSmallTerms(Math.log(100))).toBeCloseTo((-2 + q / (2 * 1.2020569031595942) - (q * q) / (48 * 1.0369277551433699)) / 10, 10);
    expect(mertensSmallTerms(30)).toBeCloseTo(-2 * Math.exp(-15), 15);
  });

  it('the coefficients decrease on average, and their sum keeps growing', () => {
    const waves = makeWaveSet(zeros, 1000, (g, k) => mertensWave(g, derivatives[k]));
    const mean = (from: number, to: number) => {
      let s = 0;
      for (let k = from; k < to; k++) s += waves.amplitudes[k];
      return s / (to - from);
    };
    expect(waves.amplitudes[0]).toBeCloseTo(2 / (Math.hypot(0.5, zeros[0]) * 0.7931604), 6);
    const blocks = [mean(0, 10), mean(10, 100), mean(100, 300), mean(300, 1000)];
    for (let i = 1; i < blocks.length; i++) expect(blocks[i]).toBeLessThan(blocks[i - 1]);
    // The first thousand already add up to more than 1: lined up, they would break Mertens's bound.
    expect(mean(0, 1000) * 1000).toBeGreaterThan(1.9);
    expect(mean(0, 100) * 100).toBeGreaterThan(1.06);
  });

  it('a random search with these waves does not reach 1', () => {
    const waves = makeWaveSet(zeros, 300, (g, k) => mertensWave(g, derivatives[k]));
    const search = makeWaveSearch();
    searchWaveSum(search, waves, 300, 20, 1e6, 3000, makeRng(11).uniform);
    expect(search.max.value).toBeGreaterThan(0.4);
    expect(search.max.value).toBeLessThan(1);
    expect(search.min.value).toBeLessThan(-0.4);
    expect(search.min.value).toBeGreaterThan(-1);
  });

  it('the chunked sieve reproduces M(x) and its extremes up to 10⁷', () => {
    const sieve = makeMertensScan(1e7);
    let slices = 0;
    while (advanceMertensScan(sieve, 2)) slices++;
    expect(slices).toBeGreaterThan(1);
    expect(sieve.done).toBe(true);
    expect(sieve.value).toBe(1037);
    expect(sieve.value).toBe(M[1e7]);
    let high = -Infinity;
    let low = Infinity;
    for (let n = MERTENS_RECORD_FROM; n <= 1e7; n++) {
      const r = M[n] / Math.sqrt(n);
      if (r > high) high = r;
      if (r < low) low = r;
    }
    expect(sieve.highest.value).toBeCloseTo(high, 12);
    expect(sieve.lowest.value).toBeCloseTo(low, 12);
    expect(M[sieve.highest.at] / Math.sqrt(sieve.highest.at)).toBeCloseTo(high, 12);
    // Mertens's bound holds with room to spare as far as this goes.
    expect(high).toBeLessThan(0.6);
    expect(low).toBeGreaterThan(-0.6);
    const { min, max } = sieve.columns;
    let filled = 0;
    for (let c = 0; c < min.length; c++) {
      // At the left, a column can be narrower than the gap between whole numbers.
      if (min[c] === Infinity) continue;
      filled++;
      expect(min[c]).toBeLessThanOrEqual(max[c]);
      expect(max[c]).toBeLessThan(1);
      expect(min[c]).toBeGreaterThan(-1);
    }
    expect(filled).toBeGreaterThan(300);
  });
});

describe('patterns checked here', () => {
  it('Gram’s law first fails at n = 126', () => {
    expect(firstGramFailure()).toBe(126);
    expect(firstGramFailure(100)).toBe(-1);
  });

  it('primes 4k + 1 first take the lead at 26,861', () => {
    expect(firstRaceLeadChange(30_000)).toBe(26861);
    expect(firstRaceLeadChange(26_860)).toBe(-1);
  });

  it('Liouville’s sum is never positive from 2 to 10⁶ (Pólya’s conjecture holds this far)', () => {
    const { value, at, final } = liouvilleMaximum(1e6);
    expect(value).toBe(0);
    expect(at).toBe(2);
    expect(final).toBe(-530);
    expect(liouvilleMaximum(10).final).toBe(0);
  });
});

describe('the record', () => {
  it('every failed pattern has a year, a first failure and an https source', () => {
    expect(FAILED_PATTERNS.length).toBe(6);
    expect(new Set(FAILED_PATTERNS.map((p) => p.id)).size).toBe(6);
    for (const p of FAILED_PATTERNS) {
      expect(p.year).toBeGreaterThan(1900);
      expect(p.year).toBeLessThan(2026);
      expect(p.firstFailure.length).toBeGreaterThan(5);
      expect(Number.isFinite(p.log10Failure)).toBe(true);
      expect(p.log10Failure).toBeGreaterThan(2);
      expect(p.source.startsWith('https://')).toBe(true);
      expect(p.failedBy.length).toBeGreaterThan(3);
    }
    const byId = Object.fromEntries(FAILED_PATTERNS.map((p) => [p.id, p]));
    expect(byId.gram.log10Failure).toBeCloseTo(Math.log10(firstGramFailure()), 12);
    expect(byId['race-mod-4'].log10Failure).toBeCloseTo(Math.log10(firstRaceLeadChange(30_000)), 12);
    expect(byId.polya.firstFailure).toContain('906,150,257');
    expect(byId.rosser.firstFailure).toContain('13,999,525');
    expect(FAILED_PATTERNS.filter((p) => !p.exact).map((p) => p.id)).toEqual(['mertens', 'race-li']);
  });

  it('milestones are in order, sourced, and say how each is known', () => {
    for (const list of [RACE_MILESTONES, MERTENS_MILESTONES]) {
      for (let i = 0; i < list.length; i++) {
        if (i > 0) expect(list[i].year).toBeGreaterThanOrEqual(list[i - 1].year);
        expect(list[i].source.startsWith('https://')).toBe(true);
        expect(['theorem', 'conditional', 'numerical', 'conjecture', 'heuristic']).toContain(list[i].standing);
      }
    }
    // Skewes's 1933 bound assumed the hypothesis, which was proved in 2026; Stoll and Demichel's location is evidence.
    expect(RACE_MILESTONES.find((m) => m.year === 1933)!.standing).toBe('theorem');
    expect(RACE_MILESTONES.find((m) => m.year === 2011)!.standing).toBe('numerical');
  });

  it('the constants are consistent with one another', () => {
    expect(Math.exp(FIRST_CROSSING_U - 316 * Math.LN10)).toBeCloseTo(1.3972, 3);
    expect(BAYS_HUDSON_U).toBeGreaterThan(FIRST_CROSSING_U);
    expect(BAYS_HUDSON_U - FIRST_CROSSING_U).toBeLessThan(0.001);
    expect(NO_CROSSING_BELOW_U).toBeCloseTo(43.749, 3);
    expect(Math.log(MERTENS_HOLDS_BELOW)).toBeLessThan(MERTENS_COUNTEREXAMPLE_BELOW_U);
    expect(HURST.limsup).toBeGreaterThan(ODLYZKO_TE_RIELE.limsup);
    expect(HURST.liminf).toBeLessThan(ODLYZKO_TE_RIELE.liminf);
  });
});
