import { describe, expect, it, vi } from 'vitest';
import { complex } from '@/lib/rh/complex';
import { gramPoint, hardyZ, meanZeroSpacing, zetaEulerMaclaurin, zetaOnCriticalLine, zetaZerosUpTo } from '@/lib/rh/zeta';
import {
  FAST_Z_SWITCH,
  HIGH_ZERO_COMPUTATIONS,
  MAX_CORRECTION,
  ZERO_COMPUTATIONS,
  addGramBlock,
  bracketNextSignChange,
  emptyGramStatistics,
  eulerMaclaurinTerms,
  fastZ,
  goodGramPointAbove,
  gramBlock,
  gramRecord,
  jumpHeight,
  psi,
  psiQuotient,
  refineBracket,
  remainderCoefficient,
  riemannSiegelMainSum,
  riemannSiegelParts,
  riemannSiegelTerms,
  riemannSiegelZ,
  sharedDecimals,
  startBracket,
  type GramStatistics,
} from '@/lib/rh/riemann-siegel';

vi.setConfig({ testTimeout: 30_000 });

const TWO_PI = 2 * Math.PI;

/** Twenty heights between 50 and 5000, evenly spaced in ln t and away from round numbers. */
const HEIGHTS = Array.from({ length: 20 }, (_, i) => 50 * 100 ** ((i + 0.31) / 20));

/** The first `count` zeros at or above the first good Gram point above T, by Riemann–Siegel. */
function zerosAbove(T: number, count: number): number[] {
  let record = goodGramPointAbove(T, riemannSiegelZ);
  const zeros: number[] = [];
  while (zeros.length < count) {
    const block = gramBlock(record.n, riemannSiegelZ, record);
    zeros.push(...block.zeros);
    record = block.points[block.length];
  }
  return zeros;
}

/** Gram statistics for the Gram points g_0 … g_(upTo − 1), block by block. */
function gramStatistics(upTo: number): { stats: GramStatistics; bad: number[] } {
  const stats = emptyGramStatistics();
  const bad: number[] = [];
  let record = gramRecord(0);
  while (record.n < upTo) {
    const block = gramBlock(record.n, fastZ, record);
    addGramBlock(stats, block);
    for (const point of block.points.slice(0, -1)) if (!point.good) bad.push(point.n);
    record = block.points[block.length];
  }
  return { stats, bad };
}

describe('Ψ and the remainder coefficients', () => {
  it('agrees with the quotient away from its 0/0 points', () => {
    for (const p of [0, 0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]) {
      expect(psi(p)).toBeCloseTo(psiQuotient(p), 13);
    }
    expect(psi(0)).toBeCloseTo(Math.cos(Math.PI / 8), 13);
    expect(psi(0.5)).toBeCloseTo(Math.sin(Math.PI / 8), 13);
  });

  it('is finite at p = ¼ and ¾, with the value ½ that l’Hôpital’s rule gives', () => {
    expect(psi(0.25)).toBeCloseTo(0.5, 13);
    expect(psi(0.75)).toBeCloseTo(0.5, 13);
    // The quotient as written is useless next to those points; the series is not.
    expect(psi(0.25 + 1e-9)).toBeCloseTo(0.5, 8);
  });

  it('has the symmetries of Ψ: even coefficients are symmetric about p = ½, odd ones antisymmetric', () => {
    for (const p of [0, 0.13, 0.25, 0.41]) {
      for (let k = 0; k <= MAX_CORRECTION; k++) {
        const sign = k % 2 === 0 ? 1 : -1;
        expect(remainderCoefficient(k, 1 - p)).toBeCloseTo(sign * remainderCoefficient(k, p), 12);
      }
    }
  });

  it('gives C₁ as −Ψ‴/(96π²), checked by finite differences of the quotient', () => {
    const h = 1e-3;
    for (const p of [0.1, 0.45, 0.6, 0.9]) {
      const third = (psiQuotient(p + 2 * h) - 2 * psiQuotient(p + h) + 2 * psiQuotient(p - h) - psiQuotient(p - 2 * h)) / (2 * h ** 3);
      expect(remainderCoefficient(1, p)).toBeCloseTo(-third / (96 * Math.PI ** 2), 5);
    }
  });
});

describe('the Riemann–Siegel formula', () => {
  it('has N = ⌊√(t/2π)⌋ terms in the main sum', () => {
    expect(riemannSiegelTerms(1e6)).toBe(398);
    expect(riemannSiegelTerms(100)).toBe(3);
    for (const t of HEIGHTS) {
      const parts = riemannSiegelParts(t);
      expect(parts.N).toBe(Math.floor(Math.sqrt(t / TWO_PI)));
      expect(parts.terms.length).toBe(parts.N);
      expect(parts.terms.reduce((a, b) => a + b, 0)).toBeCloseTo(riemannSiegelMainSum(t), 12);
      expect(parts.values[0]).toBe(parts.mainSum);
      for (let k = 0; k <= MAX_CORRECTION; k++) expect(parts.values[k + 1]).toBeCloseTo(riemannSiegelZ(t, k), 12);
    }
    expect(jumpHeight(398)).toBeLessThan(1e6);
    expect(jumpHeight(399)).toBeGreaterThan(1e6);
    expect(riemannSiegelTerms(jumpHeight(7) + 1e-9)).toBe(7);
    expect(riemannSiegelTerms(jumpHeight(7) - 1e-9)).toBe(6);
  });

  it('agrees with the Euler–Maclaurin Z(t) to 0.02 t^(−11/4) + 10⁻¹⁰ at twenty heights from 50 to 5000', () => {
    for (const t of HEIGHTS) {
      const error = Math.abs(riemannSiegelZ(t) - hardyZ(t));
      expect(error).toBeLessThan(0.02 * t ** -2.75 + 1e-10);
    }
  });

  it('gains a factor of √(2π/t) in accuracy with each correction', () => {
    // After the corrections C₀ … C_k the error is at most c · a^(−k−3/2), a = √(t/2π).
    // Measured constants (over 600 heights): 0.93, 0.031, 0.0054, 0.00047, 0.00048, 0.00008.
    const constants = [1, 0.035, 0.006, 5.5e-4, 5.5e-4, 1e-4];
    const worst = constants.map(() => 0);
    const logMean = constants.map(() => 0);
    for (const t of HEIGHTS) {
      const a = Math.sqrt(t / TWO_PI);
      const exact = hardyZ(t);
      for (let k = -1; k <= MAX_CORRECTION; k++) {
        const error = Math.abs(riemannSiegelZ(t, k) - exact);
        expect(error).toBeLessThan(constants[k + 1] * a ** -(k + 1.5) + 1e-10);
        worst[k + 1] = Math.max(worst[k + 1], error * a ** (k + 1.5));
        logMean[k + 1] += Math.log(error + 1e-13) / HEIGHTS.length;
      }
    }
    // The bounds are not slack by more than a factor of thirty at any level …
    for (let level = 0; level <= 3; level++) expect(worst[level]).toBeGreaterThan(constants[level] / 30);
    // … and on average each added term makes the error smaller.
    for (let level = 1; level < logMean.length; level++) expect(logMean[level]).toBeLessThan(logMean[level - 1]);
  });

  it('jumps in its main sum at t = 2πN², and the remainder repairs the jump', () => {
    for (const N of [3, 8, 20]) {
      const t = jumpHeight(N);
      const eps = 1e-7;
      const mainJump = Math.abs(riemannSiegelMainSum(t + eps) - riemannSiegelMainSum(t - eps));
      // The new term is 2N^(−½) cos(θ − t ln N), and at the jump that cosine is close to (−1)^(N−1) cos(π/8).
      expect(mainJump).toBeGreaterThan(1.7 / Math.sqrt(N));
      expect(mainJump).toBeLessThan(2 / Math.sqrt(N));
      const repaired = Math.abs(riemannSiegelZ(t + eps) - riemannSiegelZ(t - eps));
      expect(repaired).toBeLessThan(1e-4 * N ** -5.5 + 1e-5);
      expect(Math.abs(riemannSiegelZ(t + eps) - hardyZ(t))).toBeLessThan(0.02 * t ** -2.75 + 1e-5);
    }
  });

  it('counts the Euler–Maclaurin terms the library really uses', () => {
    for (const t of [14.1, 100, 2500.5]) {
      const s = complex(0.5, t);
      const byDefault = zetaEulerMaclaurin(s);
      const explicit = zetaEulerMaclaurin(s, eulerMaclaurinTerms(t));
      expect(explicit.re).toBe(byDefault.re);
      expect(explicit.im).toBe(byDefault.im);
    }
    // Cost grows like t for one method and like √t for the other.
    expect(eulerMaclaurinTerms(1e6) / eulerMaclaurinTerms(1e4)).toBeCloseTo(100, 0);
    expect(riemannSiegelTerms(1e6) / riemannSiegelTerms(1e4)).toBeCloseTo(10, 0);
  });

  it('switches methods in fastZ without a visible seam', () => {
    expect(fastZ(FAST_Z_SWITCH - 1)).toBe(hardyZ(FAST_Z_SWITCH - 1));
    expect(fastZ(FAST_Z_SWITCH + 1)).toBe(riemannSiegelZ(FAST_Z_SWITCH + 1));
    expect(Math.abs(riemannSiegelZ(FAST_Z_SWITCH) - hardyZ(FAST_Z_SWITCH))).toBeLessThan(1e-8);
  });
});

describe('zeros by Riemann–Siegel', () => {
  it('finds the zeros near t = 1000 that the Euler–Maclaurin search finds, to 10⁻⁶', () => {
    const mine = zerosAbove(1000, 20);
    const reference = zetaZerosUpTo(mine[mine.length - 1] + 1).filter((z) => z >= mine[0] - 1e-3);
    expect(reference.length).toBeGreaterThanOrEqual(20);
    for (let i = 0; i < mine.length; i++) expect(Math.abs(mine[i] - reference[i])).toBeLessThan(1e-6);
  });

  // Published zeros from the LMFDB (computed by D. Platt to ±2.5 × 10⁻³¹), as offsets from the height.
  const PUBLISHED: { T: number; tolerance: number; offsets: number[] }[] = [
    {
      // Zeros number 1,747,147 onwards.
      T: 1e6,
      tolerance: 1e-7,
      offsets: [0.5840976963, 0.8283434910, 1.4352652672, 1.9056484056, 2.8776177398, 3.3327004368, 3.8377126181, 4.4397420666],
    },
    {
      T: 1e7,
      tolerance: 1e-7,
      offsets: [0.2400235562, 0.6301599266, 1.1631018546, 1.6680266675, 1.8891576500, 2.4305368081, 2.9301056684, 3.2490303205, 3.7104680143],
    },
    {
      T: 1e8,
      tolerance: 2e-7,
      offsets: [0.6429256386, 1.0795734255, 1.4746776765, 1.6847480757, 2.0346210571, 2.4156899425, 2.9614779825, 3.1260438720, 3.7466341970],
    },
    {
      T: 1e9,
      tolerance: 2e-6,
      offsets: [
        0.1156508900, 0.4340268959, 0.5303428567, 1.0190201775, 1.2937394927, 1.6054652820, 1.9098505173, 2.0443556475,
        2.5732204215, 2.9317190077, 3.0039839506, 3.6781749208, 3.9768408421,
      ],
    },
  ];

  for (const { T, tolerance, offsets } of PUBLISHED) {
    it(`finds the published zeros just above height ${T.toExponential(0)} to ${tolerance}`, () => {
      // The search starts at the first good Gram point above T, which may be a zero or three up.
      const mine = zerosAbove(T, 5).slice(0, 5);
      const first = offsets.findIndex((z) => Math.abs(z - (mine[0] - T)) < 1e-4);
      expect(first).toBeGreaterThanOrEqual(0);
      expect(first + mine.length).toBeLessThanOrEqual(offsets.length);
      for (let i = 0; i < mine.length; i++) expect(Math.abs(mine[i] - T - offsets[first + i])).toBeLessThan(tolerance);
    });
  }
});

describe('hunting one zero by hand', () => {
  const FIRST_ZERO = 14.134725141734693;

  it('needs a sign change to start', () => {
    expect(startBracket(hardyZ, 10, 13)).toBeNull();
    const bracket = startBracket(hardyZ, 15, 13);
    expect(bracket).not.toBeNull();
    expect(bracket!.a).toBe(13);
    expect(bracket!.evaluations).toBe(2);
  });

  it('halves the bracket at each bisection step and keeps the zero inside', () => {
    let bracket = startBracket(hardyZ, 13, 15)!;
    for (let i = 1; i <= 30; i++) {
      bracket = refineBracket(hardyZ, bracket, 'bisection');
      expect(bracket.b - bracket.a).toBeCloseTo(2 / 2 ** i, 12);
      expect(bracket.a).toBeLessThanOrEqual(FIRST_ZERO);
      expect(bracket.b).toBeGreaterThanOrEqual(FIRST_ZERO);
    }
    expect(bracket.evaluations).toBe(32);
    expect(sharedDecimals(bracket.a, bracket.b)).toBeGreaterThanOrEqual(8);
  });

  it('reaches the first zero in far fewer evaluations by false position', () => {
    let bracket = startBracket(hardyZ, 13, 15)!;
    while (bracket.b - bracket.a > 1e-10 && bracket.evaluations < 60) bracket = refineBracket(hardyZ, bracket, 'false-position');
    expect(bracket.evaluations).toBeLessThan(16);
    expect(bracket.a).toBeLessThanOrEqual(FIRST_ZERO + 1e-11);
    expect(bracket.b).toBeGreaterThanOrEqual(FIRST_ZERO - 1e-11);
    expect((bracket.a + bracket.b) / 2).toBeCloseTo(FIRST_ZERO, 9);
  });

  it('walks forward to the next sign change', () => {
    const bracket = bracketNextSignChange(hardyZ, 15, (t) => meanZeroSpacing(t) / 8, 100)!;
    // The second zero is at 21.0220396…
    expect(bracket.a).toBeLessThan(21.0220396);
    expect(bracket.b).toBeGreaterThan(21.0220396);
    expect(bracket.evaluations).toBeGreaterThan(5);
    expect(bracketNextSignChange(hardyZ, 15, () => 0.5, 20)).toBeNull();
  });

  it('counts the decimals two numbers share', () => {
    expect(sharedDecimals(14.13, 14.14)).toBe(1);
    expect(sharedDecimals(14.134725, 14.134726)).toBe(5);
    expect(sharedDecimals(13.9, 14.1)).toBe(0);
    expect(sharedDecimals(2.5, 2.5)).toBe(12);
  });
});

describe('Gram points and Gram’s law', () => {
  it('makes zeta real at a Gram point', () => {
    for (const n of [0, 1, 50, 126, 999]) {
      const record = gramRecord(n);
      const direct = zetaOnCriticalLine(record.g);
      expect(Math.abs(direct.im)).toBeLessThan(1e-8);
      expect(record.zetaValue).toBeCloseTo(direct.re, 6);
      expect(record.good).toBe(direct.re > 0);
    }
  });

  it('first fails at n = 126', () => {
    const { stats, bad } = gramStatistics(300);
    expect(stats.firstBad).toBe(126);
    expect(bad.slice(0, 6)).toEqual([126, 134, 195, 211, 232, 254]);
    expect(gramPoint(126)).toBeCloseTo(282.455, 3);
    // The block that starts at g_125: no zero before g_126, two after it.
    const block = gramBlock(125);
    expect(block.length).toBe(2);
    expect(block.counts).toEqual([0, 2]);
    expect(block.rosser).toBe(true);
    expect(block.zeros[0]).toBeGreaterThan(gramPoint(126));
    expect(block.zeros[0] - gramPoint(126)).toBeLessThan(0.02);
    // And the hundred and twenty-five blocks before it are single intervals with one zero each.
    const early = gramStatistics(125).stats;
    expect(early.byZeros).toEqual([0, 125, 0, 0, 0]);
  });

  it('accounts for every zero among the first 1000 Gram intervals', () => {
    const { stats } = gramStatistics(1000);
    expect(stats.points).toBe(1000);
    expect(stats.byZeros.reduce((a, b) => a + b, 0)).toBe(1000);
    const zerosCounted = stats.byZeros.reduce((sum, intervals, k) => sum + k * intervals, 0);
    expect(zerosCounted).toBe(stats.zeros);
    // One zero, 14.13…, lies below g_0 = 17.85.
    expect(stats.zeros).toBe(zetaZerosUpTo(gramPoint(1000)).length - 1);
    expect(stats.rosserFailures).toBe(0);
    // Measured: 958 good Gram points; 42 empty intervals, 916 with one zero, 42 with two.
    expect(stats.good).toBe(958);
    expect(stats.byZeros).toEqual([42, 916, 42, 0, 0]);
    expect(stats.blocks[1] + 2 * stats.blocks[2] + 3 * stats.blocks[3]).toBe(1000);
  });

  it('averages zeta over the first 2000 Gram points to 2, within 0.005', () => {
    const { stats } = gramStatistics(2000);
    expect(stats.points).toBe(2000);
    expect(Math.abs(stats.zetaSum / stats.points - 2)).toBeLessThan(0.005);
  });
});

describe('the history of zero computations', () => {
  it('is in order, with positive counts and a source for every entry', () => {
    for (const list of [ZERO_COMPUTATIONS, HIGH_ZERO_COMPUTATIONS]) {
      for (let i = 0; i < list.length; i++) {
        const entry = list[i];
        expect(entry.count).toBeGreaterThan(0);
        expect(entry.source.startsWith('https://')).toBe(true);
        expect(entry.who.length).toBeGreaterThan(3);
        expect(entry.countLabel.length).toBeGreaterThan(0);
        if (i > 0) expect(entry.year).toBeGreaterThanOrEqual(list[i - 1].year);
      }
    }
    expect(ZERO_COMPUTATIONS.length).toBe(13);
    expect(ZERO_COMPUTATIONS[0].year).toBe(1859);
    expect(ZERO_COMPUTATIONS.filter((entry) => entry.kind === 'rigorous').map((entry) => entry.year)).toEqual([2021]);
    expect(HIGH_ZERO_COMPUTATIONS.every((entry) => entry.kind === 'high')).toBe(true);
  });

  it('records counts that only grow', () => {
    for (let i = 1; i < ZERO_COMPUTATIONS.length; i++) {
      expect(ZERO_COMPUTATIONS[i].count).toBeGreaterThan(ZERO_COMPUTATIONS[i - 1].count);
    }
  });
});
