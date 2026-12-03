import { describe, expect, it } from 'vitest';
import { ANSCOMBE } from '@/lib/statistics/datasets';
import { correlation, fitLine, mean, sd } from '@/lib/statistics/describe';
import { mulberry32, normal, uniform } from '@/lib/statistics/random';
import {
  bestLine,
  diagnostics,
  heightPopulation,
  ladLine,
  lineBands,
  lineLoss,
  lineWithout,
  meanAt,
  regressionLines,
  strip,
  sumOfSquares,
  tail,
  testRetest,
  theilSen,
  totalSquares,
} from '@/lib/statistics/regression';

/** A noisy straight-line cloud. */
function cloud(seed: number, n = 30, slope = 0.6, intercept = 2, noise = 1.2) {
  const rng = mulberry32(seed);
  const xs = Array.from({ length: n }, () => uniform(rng, 0, 10));
  const ys = xs.map((x) => intercept + slope * x + normal(rng, 0, noise));
  return { xs, ys };
}

describe('what "best line" means', () => {
  const { xs, ys } = cloud(1);
  const fit = fitLine(xs, ys);
  const ls = { slope: fit.slope, intercept: fit.intercept };

  it('the sum of squares of a hand-drawn line is smallest at the least-squares line', () => {
    const least = sumOfSquares(xs, ys, ls);
    expect(least).toBeCloseTo(fit.residuals.reduce((a, e) => a + e * e, 0), 9);
    for (const ds of [-0.3, -0.01, 0, 0.01, 0.3]) {
      for (const di of [-1, -0.02, 0, 0.02, 1]) {
        if (ds === 0 && di === 0) continue;
        expect(sumOfSquares(xs, ys, { slope: ls.slope + ds, intercept: ls.intercept + di })).toBeGreaterThan(least);
      }
    }
  });

  it('r squared is the fraction of the squares about the mean that the line removes', () => {
    expect(1 - sumOfSquares(xs, ys, ls) / totalSquares(ys)).toBeCloseTo(fit.rSquared, 10);
  });

  it('bestLine minimises its own criterion', () => {
    for (const criterion of ['vertical', 'horizontal', 'absolute'] as const) {
      const best = bestLine(xs, ys, criterion);
      const least = lineLoss(xs, ys, best, criterion);
      for (const ds of [-0.05, 0.05]) {
        for (const di of [-0.3, 0, 0.3]) {
          const nudged = { slope: best.slope + ds, intercept: best.intercept + di };
          expect(lineLoss(xs, ys, nudged, criterion)).toBeGreaterThanOrEqual(least);
        }
      }
    }
    // Three criteria, three different lines through the same cloud.
    expect(bestLine(xs, ys, 'horizontal').slope).toBeGreaterThan(ls.slope);
    expect(bestLine(xs, ys, 'absolute').slope).not.toBeCloseTo(ls.slope, 6);
  });

  it('the least-absolute-deviations line beats a fine grid of other lines', () => {
    const lad = ladLine(xs, ys);
    const least = lineLoss(xs, ys, lad, 'absolute');
    for (let s = -1; s <= 2; s += 0.02) {
      for (let a = -4; a <= 8; a += 0.1) {
        expect(lineLoss(xs, ys, { slope: s, intercept: a }, 'absolute')).toBeGreaterThanOrEqual(least - 1e-9);
      }
    }
  });

  it('the two regression slopes multiply to r squared, and the SD line lies between them', () => {
    const lines = regressionLines(xs, ys);
    expect(lines.r).toBeCloseTo(fit.r, 12);
    expect(lines.yOnX.slope).toBeCloseTo(fit.slope, 12);
    expect(lines.yOnX.intercept).toBeCloseTo(fit.intercept, 12);
    expect(lines.yOnX.slope * lines.xOnY.slope).toBeCloseTo(fit.rSquared, 12);
    // Drawn as y against x, the x-on-y line has slope 1 / xOnY.slope: steeper than the SD line.
    expect(lines.sdLine.slope).toBeCloseTo(lines.sdY / lines.sdX, 12);
    expect(lines.yOnX.slope).toBeLessThan(lines.sdLine.slope);
    expect(1 / lines.xOnY.slope).toBeGreaterThan(lines.sdLine.slope);
    // All three pass through the centre.
    expect(lines.sdLine.intercept + lines.sdLine.slope * lines.meanX).toBeCloseTo(lines.meanY, 12);
    expect(lines.xOnY.intercept + lines.xOnY.slope * lines.meanY).toBeCloseTo(lines.meanX, 12);
    const horizontal = bestLine(xs, ys, 'horizontal');
    expect(horizontal.slope).toBeCloseTo(1 / lines.xOnY.slope, 10);
  });
});

describe('regression to the mean', () => {
  it('the simulated heights have the set correlation and equal spreads', () => {
    for (const r of [0.2, 0.5, 0.8]) {
      const pop = heightPopulation(mulberry32(7), 100_000, r);
      // Standard error of a correlation is about (1 − r²)/√n ≤ 0.0032; allow 4 of them.
      expect(Math.abs(correlation(pop.parent, pop.child) - r)).toBeLessThan(0.013);
      expect(sd(pop.parent)).toBeCloseTo(7, 1);
      expect(sd(pop.child)).toBeCloseTo(7, 1);
      expect(mean(pop.child)).toBeCloseTo(170, 0);
    }
  });

  it('children of parents 2 SD above the mean average 2r SD above it', () => {
    const r = 0.5;
    const pop = heightPopulation(mulberry32(11), 200_000, r);
    const s = strip(pop.parent, pop.child, 170 + 2 * 7 - 0.7, 170 + 2 * 7 + 0.7);
    // About 2,100 children in the strip, each with SD 7√(1 − r²) ≈ 6.1: the
    // standard error of their mean is about 0.13 cm. Allow 0.5 cm.
    expect(s.count).toBeGreaterThan(1500);
    expect(s.meanSelected).toBeCloseTo(184, 0);
    expect(Math.abs(s.meanOther - (170 + 2 * r * 7))).toBeLessThan(0.5);
    // The other way round: parents of tall children regress too.
    const back = strip(pop.child, pop.parent, 170 + 2 * 7 - 0.7, 170 + 2 * 7 + 0.7);
    expect(Math.abs(back.meanOther - (170 + 2 * r * 7))).toBeLessThan(0.5);
  });

  it('the top tenth fall back by the factor skill variance / total variance', () => {
    for (const share of [0.3, 0.5, 0.8]) {
      const t = testRetest(mulberry32(3), 40_000, share);
      expect(sd(t.test1)).toBeCloseTo(15, 0);
      expect(sd(t.test2)).toBeCloseTo(15, 0);
      const top = tail(t.test1, 0.1, 'top');
      const bottom = tail(t.test1, 0.1, 'bottom');
      expect(top.length).toBe(4000);
      const first = meanAt(t.test1, top) - 100;
      const second = meanAt(t.test2, top) - 100;
      // The 4,000 retest scores have SD below 15, so their mean has standard
      // error below 0.24; the ratio's error is that over `first` (about 26).
      expect(Math.abs(second / first - share)).toBeLessThan(0.04);
      const low1 = meanAt(t.test1, bottom) - 100;
      const low2 = meanAt(t.test2, bottom) - 100;
      expect(low1).toBeLessThan(0);
      expect(Math.abs(low2 / low1 - share)).toBeLessThan(0.04);
      // Nobody changed: the whole group's mean and spread are the same at both sittings.
      expect(Math.abs(mean(t.test2) - mean(t.test1))).toBeLessThan(0.4);
    }
  });
});

describe('leverage and influence', () => {
  it('leverages sum to 2 and lie between 1/n and 1', () => {
    const { xs, ys } = cloud(5, 25);
    const d = diagnostics(xs, ys);
    expect(d.leverage.reduce((a, h) => a + h, 0)).toBeCloseTo(2, 10);
    for (const h of d.leverage) {
      expect(h).toBeGreaterThanOrEqual(1 / 25 - 1e-12);
      expect(h).toBeLessThanOrEqual(1);
    }
  });

  it("Cook's distance equals the change in fitted values from deleting the point", () => {
    const { xs, ys } = cloud(9, 18);
    ys[4] += 6;
    const d = diagnostics(xs, ys);
    for (let i = 0; i < xs.length; i++) {
      const without = lineWithout(xs, ys, i)!;
      let moved = 0;
      for (let j = 0; j < xs.length; j++) {
        const full = d.fit.intercept + d.fit.slope * xs[j];
        moved += (full - (without.intercept + without.slope * xs[j])) ** 2;
      }
      expect(d.cook[i]).toBeCloseTo(moved / (2 * d.fit.sigma ** 2), 9);
    }
  });

  it('the studentised residual is the residual from the fit without the point, in its own standard errors', () => {
    const { xs, ys } = cloud(13, 15);
    const d = diagnostics(xs, ys);
    for (const i of [0, 7, 14]) {
      const rx = xs.filter((_, j) => j !== i);
      const ry = ys.filter((_, j) => j !== i);
      const f = fitLine(rx, ry);
      const mx = mean(rx);
      const h = 1 / rx.length + (xs[i] - mx) ** 2 / totalSquares(rx);
      const t = (ys[i] - f.intercept - f.slope * xs[i]) / (f.sigma * Math.sqrt(1 + h));
      expect(d.studentised[i]).toBeCloseTo(t, 9);
    }
  });

  it("Anscombe's fourth set has one point with leverage 1 and no line without it", () => {
    const iv = ANSCOMBE[3];
    const d = diagnostics(iv.x, iv.y);
    const at = iv.x.indexOf(19);
    expect(d.leverage[at]).toBeCloseTo(1, 12);
    expect(d.leverage.filter((h) => h > 0.5).length).toBe(1);
    expect(d.cook[at]).toBe(Infinity);
    expect(lineWithout(iv.x, iv.y, at)).toBeNull();
    expect(lineWithout(iv.x, iv.y, 0)).not.toBeNull();
  });

  it("Anscombe's four sets share a line, and the third's outlier has the largest Cook's distance", () => {
    for (const set of ANSCOMBE) {
      const d = diagnostics(set.x, set.y);
      expect(d.fit.slope).toBeCloseTo(0.5, 2);
      expect(d.fit.intercept).toBeCloseTo(3.0, 2);
      expect(Math.abs(d.fit.r - 0.816)).toBeLessThan(0.001);
    }
    const iii = ANSCOMBE[2];
    const d = diagnostics(iii.x, iii.y);
    const worst = d.cook.indexOf(Math.max(...d.cook));
    expect(iii.y[worst]).toBe(12.74);
    // Without it the other ten lie almost exactly on y = 4.01 + 0.345x.
    const without = lineWithout(iii.x, iii.y, worst)!;
    expect(without.slope).toBeCloseTo(0.345, 3);
    expect(without.intercept).toBeCloseTo(4.01, 2);
    // The robust line all but ignores it.
    expect(theilSen(iii.x, iii.y).slope).toBeCloseTo(0.345, 2);
  });

  it('the robust line moves less than least squares when one point is sent far away', () => {
    const { xs, ys } = cloud(21, 20);
    const before = { ls: bestLine(xs, ys), ts: theilSen(xs, ys) };
    const far = ys.slice();
    const at = xs.indexOf(Math.max(...xs));
    far[at] += 200;
    const after = { ls: bestLine(xs, far), ts: theilSen(xs, far) };
    const lsMove = Math.abs(after.ls.slope - before.ls.slope);
    const tsMove = Math.abs(after.ts.slope - before.ts.slope);
    expect(lsMove).toBeGreaterThan(1);
    expect(tsMove).toBeLessThan(0.1);
    expect(tsMove).toBeLessThan(lsMove / 10);
  });
});

describe('bands', () => {
  it('cover the true line and a new observation 95% of the time', () => {
    const rng = mulberry32(2024);
    const n = 15;
    const xs = Array.from({ length: n }, (_, i) => 1 + (8 * i) / (n - 1));
    const truth = (x: number) => 3 + 0.5 * x;
    const at = 9.5; // towards the edge, where the bands have flared
    const reps = 4000;
    let meanHits = 0;
    let newHits = 0;
    for (let k = 0; k < reps; k++) {
      const ys = xs.map((x) => truth(x) + normal(rng, 0, 1.5));
      const band = lineBands(xs, ys)(at);
      if (band.meanLow <= truth(at) && truth(at) <= band.meanHigh) meanHits++;
      const fresh = truth(at) + normal(rng, 0, 1.5);
      if (band.newLow <= fresh && fresh <= band.newHigh) newHits++;
    }
    // Binomial standard error √(0.95 × 0.05 / 4000) ≈ 0.0034; 1.5% is over four of them.
    expect(Math.abs(meanHits / reps - 0.95)).toBeLessThan(0.015);
    expect(Math.abs(newHits / reps - 0.95)).toBeLessThan(0.015);
  });

  it('flare away from the mean of x, and the prediction band is the wider', () => {
    const { xs, ys } = cloud(4, 20);
    const band = lineBands(xs, ys);
    const mx = mean(xs);
    const width = (x: number) => band(x).meanHigh - band(x).meanLow;
    expect(width(mx + 3)).toBeGreaterThan(width(mx));
    expect(width(mx - 3)).toBeCloseTo(width(mx + 3), 10);
    expect(width(mx + 30)).toBeGreaterThan(5 * width(mx));
    const b = band(mx);
    expect(b.newHigh - b.newLow).toBeGreaterThan(width(mx));
    const fit = fitLine(xs, ys);
    expect(b.fitted).toBeCloseTo(fit.intercept + fit.slope * mx, 12);
  });
});
