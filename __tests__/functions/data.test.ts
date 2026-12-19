import { describe, expect, it } from 'vitest';
import type { Point } from '@/lib/functions/formula';
import { fitFamily, fitLine, fitPolynomial, leastSquares, logFit, solveLinear } from '@/lib/functions/fit';
import { fitWaves, rms, scanPeriods, wave } from '@/lib/functions/waves';
import { depthFor, filling, VESSEL_HEIGHT, VESSELS, volumeBelow } from '@/lib/functions/vessels';
import { averageRate, crossings, findFeatures, lieFactor, verticalLineTest, walkStory } from '@/lib/functions/graphs';
import { logistic } from '@/lib/functions/growth';
import { BOYLE_1662 } from '@/lib/functions/data/boyle';
import { KLEIBER_1932 } from '@/lib/functions/data/kleiber';
import { PLANETS } from '@/lib/functions/data/planets';
import { EARTHQUAKE_COUNTS } from '@/lib/functions/data/earthquakes';
import { YEAST_1913 } from '@/lib/functions/data/yeast';
import { US_CENSUS } from '@/lib/functions/data/census';
import { MEN_100M, WOMEN_100M } from '@/lib/functions/data/sprint';
import { FORBES_1857 } from '@/lib/functions/data/forbes';
import { BOSTON_TIDE_CM } from '@/lib/functions/data/tides';
import { DAYLIGHT_2026 } from '@/lib/functions/data/daylight';

const xs = Array.from({ length: 12 }, (_, i) => 1 + i * 0.8);
const on = (f: (x: number) => number): Point[] => xs.map((x) => [x, f(x)]);

describe('least squares', () => {
  it('recovers the numbers each family was made with', () => {
    const cases = [
      ['line', (x: number) => 3 - 2 * x, [-2, 3]],
      ['quadratic', (x: number) => 0.5 * x * x - 3 * x + 7, [0.5, -3, 7]],
      ['power', (x: number) => 4 * x ** 0.75, [4, 0.75]],
      ['power', (x: number) => 1400 / x, [1400, -1]],
      ['exponential', (x: number) => 2 * Math.exp(0.3 * x), [2, 0.3]],
      ['logistic', logistic({ limit: 50, rate: 0.9, middle: 5 }), [50, 0.9, 5]],
    ] as const;
    for (const [family, f, want] of cases) {
      const fit = fitFamily(family, on(f))!;
      fit.params.forEach((p, i) => expect(p / want[i], `${family} ${i}`).toBeCloseTo(1, 5));
      expect(fit.r2).toBeCloseTo(1, 9);
    }
  });

  it('is at least as good as any nearby curve', () => {
    const noisy: Point[] = xs.map((x, i) => [x, 5 + 2 * x + (i % 3) - 1]);
    const { m, c } = fitLine(noisy);
    const miss = (a: number, b: number) => noisy.reduce((s, [x, y]) => s + (y - a * x - b) ** 2, 0);
    for (const [dm, dc] of [[0.01, 0], [-0.01, 0], [0, 0.01], [0, -0.01]]) expect(miss(m + dm, c + dc)).toBeGreaterThan(miss(m, c));
  });

  it('fits a degree n polynomial exactly through n + 1 points', () => {
    const pts: Point[] = [[1900, 3], [1920, -1], [1950, 4], [1980, 0], [2000, 9]];
    const f = fitPolynomial(pts, 4);
    for (const [x, y] of pts) expect(f(x)).toBeCloseTo(y, 8);
  });

  it('declines data a family cannot describe, and survives degenerate data', () => {
    expect(fitFamily('power', [[-1, 2], [1, 2]])).toBeNull();
    expect(fitFamily('exponential', [[0, 0], [1, 2]])).toBeNull();
    expect(fitFamily('line', [[1, 1]])).toBeNull();
    expect(fitFamily('line', [[1, 4], [1, 2], [1, 3]])!.f(1)).toBeCloseTo(3, 9);
    for (const family of ['line', 'quadratic', 'power', 'exponential', 'logistic'] as const) {
      const flat = fitFamily(family, [[1, 5], [2, 5], [3, 5], [4, 5]]);
      if (flat) expect(Number.isFinite(flat.rms)).toBe(true);
    }
    expect(solveLinear([[1, 2], [2, 4]], [1, 2])).toBeNull();
    expect(leastSquares([[1, 1], [2, 2]], [(x) => x, (x) => 2 * x])).toEqual([1, 0]);
  });
});

describe('waves', () => {
  it('recovers amplitude, shift and middle', () => {
    const w = { middle: 12, amplitude: 4, period: 365.25, shift: 80 };
    const pts: Point[] = Array.from({ length: 30 }, (_, i) => [i * 12, wave(w)(i * 12)]);
    const fit = fitWaves(pts, [365.25]);
    expect(fit.middle).toBeCloseTo(12, 8);
    expect(fit.waves[0].amplitude).toBeCloseTo(4, 8);
    expect(fit.waves[0].shift).toBeCloseTo(80, 6);
    expect(fit.rms).toBeLessThan(1e-9);
    expect(rms(wave(w), pts)).toBe(0);
  });
});

describe('graph reading', () => {
  it('finds zeros, peaks and troughs of a cubic', () => {
    const g = findFeatures((x) => x ** 3 - 3 * x, -3, 3);
    g.zeros.forEach((z, i) => expect(z).toBeCloseTo([-Math.sqrt(3), 0, Math.sqrt(3)][i], 8));
    expect(g.peaks[0][0]).toBeCloseTo(-1, 5);
    expect(g.peaks[0][1]).toBeCloseTo(2, 9);
    expect(g.troughs[0][1]).toBeCloseTo(-2, 9);
    expect(g.trends.map((t) => t.direction)).toEqual(['rises', 'falls', 'rises']);
    expect(findFeatures((x) => (x - 1) ** 2, -3, 3.1).zeros[0]).toBeCloseTo(1, 4);
    expect(findFeatures(() => 2, 0, 1)).toMatchObject({ zeros: [], peaks: [], trends: [{ direction: 'level' }] });
    expect(averageRate((x) => x * x, 1, 4)).toBe(5);
  });

  it('tells the story of a walk', () => {
    expect(walkStory([0, 50, 100, 100, 40]).map((s) => s.text)).toEqual([
      'walks 100 m away from home over 2 minutes',
      'stands still for a minute',
      'walks 60 m back towards home in one minute',
    ]);
    expect(walkStory([3])).toEqual([]);
  });

  it('measures exaggeration', () => {
    expect(lieFactor(100, 110, 0)).toBeCloseTo(1, 12);
    expect(lieFactor(100, 110, 90)).toBeCloseTo(10, 12);
  });

  it('runs the vertical line test on a path', () => {
    const circle: Point[] = Array.from({ length: 101 }, (_, i) => [Math.cos((i * Math.PI) / 50), Math.sin((i * Math.PI) / 50)]);
    expect(verticalLineTest(circle).most).toBe(2);
    expect(crossings(circle, 0)).toHaveLength(2);
    expect(verticalLineTest([[0, 0], [1, 5], [2, 1]]).most).toBe(1);
    expect(crossings(circle, 3)).toEqual([]);
  });
});

describe('vessels', () => {
  it('matches the cylinder and cone formulas and never loses water', () => {
    const [cyl] = VESSELS;
    expect(volumeBelow(cyl.radii, 7)).toBeCloseTo(Math.PI * 16 * 7, 8);
    expect(volumeBelow([0, 1.5, 3], VESSEL_HEIGHT)).toBeCloseTo((Math.PI * 9 * VESSEL_HEIGHT) / 3, 8);
    for (const v of VESSELS) {
      const { full, depth } = filling(v.radii, 25);
      expect(full * 25).toBeCloseTo(volumeBelow(v.radii, VESSEL_HEIGHT), 8);
      expect(depth(0)).toBe(0);
      expect(depth(full * 2)).toBe(VESSEL_HEIGHT);
      for (const h of [1, 6.3, 14]) expect(depthFor(v.radii, volumeBelow(v.radii, h))).toBeCloseTo(h, 8);
    }
  });
});

describe('real data', () => {
  it('Boyle: pressure times volume is constant to within about 1%', () => {
    const products = BOYLE_1662.map(([v, p]) => v * p);
    const mean = products.reduce((a, b) => a + b) / products.length;
    for (const p of products) expect(Math.abs(p / mean - 1)).toBeLessThan(0.012);
    expect(fitFamily('power', BOYLE_1662)!.params[1]).toBeCloseTo(-1, 1);
  });

  it('Kleiber: every row agrees with his own W^0.74 column, and the slope is near 3/4', () => {
    for (const r of KLEIBER_1932) expect(Math.abs(r.kcalPerDay / r.kg ** 0.74 / r.perW074 - 1), r.animal).toBeLessThan(0.006);
    const { m, r2 } = logFit(KLEIBER_1932.map((r) => [r.kg, r.kcalPerDay]), true, true);
    expect(m).toBeGreaterThan(0.72);
    expect(m).toBeLessThan(0.77);
    expect(r2).toBeGreaterThan(0.99);
  });

  it('planets: the log–log slope is 3/2', () => {
    const { m, r2 } = logFit(PLANETS.map((p) => [p.distance, p.period]), true, true);
    expect(m).toBeCloseTo(1.5, 2);
    expect(r2).toBeGreaterThan(0.99999);
  });

  it('earthquakes: about ten times fewer for each whole magnitude', () => {
    const { m } = logFit(EARTHQUAKE_COUNTS.filter(([M]) => M <= 7.5), false, true);
    expect(m).toBeGreaterThan(-1.1);
    expect(m).toBeLessThan(-0.95);
  });

  it('yeast: logistic, with a limit near 665', () => {
    const fit = fitFamily('logistic', YEAST_1913)!;
    expect(fit.params[0]).toBeGreaterThan(655);
    expect(fit.params[0]).toBeLessThan(670);
    expect(fit.r2).toBeGreaterThan(0.999);
  });

  it('census: a logistic through 1790–1910 tops out near Pearl and Reed’s 197 million', () => {
    const early = US_CENSUS.filter(([y]) => y <= 1910).map(([y, n]) => [y, n / 1e6] as const);
    const fit = fitFamily('logistic', early)!;
    expect(fit.params[0]).toBeGreaterThan(180);
    expect(fit.params[0]).toBeLessThan(215);
    expect(fit.f(2020)).toBeLessThan(215);
  });

  it('sprint: lines to 2004 cross in 2152 at about 8.1 s, as Tatem and colleagues found', () => {
    const upTo2004 = (d: readonly (readonly [number, number])[]) => d.filter(([y]) => y <= 2004);
    const [m, w] = [fitLine(upTo2004(MEN_100M)), fitLine(upTo2004(WOMEN_100M))];
    const year = (w.c - m.c) / (m.m - w.m);
    expect(year).toBeGreaterThan(2148);
    expect(year).toBeLessThan(2156);
    expect(m.m * 2156 + m.c).toBeCloseTo(8.098, 2);
    expect(w.m * 2156 + w.c).toBeCloseTo(8.079, 2);
  });

  it('Forbes: boiling point and pressure lie close to a line', () => {
    expect(fitFamily('line', FORBES_1857)!.r2).toBeGreaterThan(0.99);
  });

  it('tides: the best single period is half a lunar day', () => {
    const pts: Point[] = BOSTON_TIDE_CM.map((h, t) => [t, h]);
    expect(pts).toHaveLength(720);
    const scan = scanPeriods(pts, 11, 14, 60);
    const best = scan.reduce((a, b) => (b[1] < a[1] ? b : a));
    expect(best[0]).toBeCloseTo(12.42, 1);
    const one = fitWaves(pts, [12.4206]);
    const four = fitWaves(pts, [12.4206, 12, 12.6583, 23.9345, 25.8193]);
    expect(four.rms).toBeLessThan(one.rms * 0.6);
  });

  it('daylight: every series is close to a yearly wave, flipped in the south', () => {
    for (const s of DAYLIGHT_2026) {
      expect(s.minutes).toHaveLength(26);
      const fit = fitWaves(s.minutes, [365.25]);
      expect(fit.rms).toBeLessThan(0.07 * fit.waves[0].amplitude + 1);
      expect(Math.abs(fit.middle / 60 - 12.2)).toBeLessThan(0.3);
      const june = s.minutes.find(([d]) => d === 172)![1];
      const december = s.minutes.find(([d]) => d === 355)![1];
      if (Math.abs(s.latitude) > 5) expect(june > december).toBe(s.latitude > 0);
    }
  });
});
