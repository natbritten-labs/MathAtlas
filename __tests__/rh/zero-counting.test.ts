import { describe, it, expect, vi } from 'vitest';
import type { Complex } from '@/lib/rh/complex';
import { fastZ } from '@/lib/rh/riemann-siegel';
import { xi, zeroCountSmooth, zeta, zetaZerosUpTo } from '@/lib/rh/zeta';
import {
  S_HISTOGRAM,
  TURING_BOUNDS,
  TURING_BOUND_FROM,
  accumulateS,
  argZetaAlongEdge,
  backlundCount,
  countByArgumentPrinciple,
  countUpTo,
  countedFunction,
  ellipseContour,
  emptySStatistics,
  knownInside,
  plantedQuartet,
  rectangleContour,
  sDirect,
  sExtremes,
  sFromZeros,
  sMoments,
  selbergDeviation,
  startVerification,
  stepVerification,
  traceArgument,
  turingBound,
  turingCount,
  turingWindow,
  verifyUpTo,
  windingNumber,
} from '@/lib/rh/zero-counting';

vi.setConfig({ testTimeout: 30_000 });

const rectangle = (tMin: number, tMax: number, sigmaMin = -0.5, sigmaMax = 1.5) =>
  rectangleContour({ sigmaMin, sigmaMax, tMin, tMax });

describe('contours', () => {
  it('a rectangle is traversed anticlockwise from its lower right corner and closes', () => {
    const contour = rectangle(10, 28);
    expect(contour.at(0)).toEqual({ re: 1.5, im: 10 });
    expect(contour.at(contour.breaks[0])).toEqual({ re: 1.5, im: 28 });
    const topLeft = contour.at(contour.breaks[1]);
    expect(topLeft.re).toBeCloseTo(-0.5, 12);
    expect(topLeft.im).toBeCloseTo(28, 12);
    const bottomLeft = contour.at(contour.breaks[2]);
    expect(bottomLeft.re).toBeCloseTo(-0.5, 12);
    expect(bottomLeft.im).toBeCloseTo(10, 12);
    expect(contour.at(1)).toEqual(contour.at(0));
    expect(contour.contains({ re: 0.5, im: 14 })).toBe(true);
    expect(contour.contains({ re: 0.5, im: 9 })).toBe(false);
    expect(contour.tRange).toEqual([10, 28]);
  });

  it('an ellipse closes, and knows what is inside it', () => {
    const contour = ellipseContour({ re: 0.75, im: 7 }, 0.75, 9);
    expect(contour.at(0).re).toBeCloseTo(1.5, 12);
    expect(contour.at(0.25).im).toBeCloseTo(16, 12);
    expect(contour.contains({ re: 1, im: 0 })).toBe(true);
    expect(contour.contains({ re: 0.5, im: 14.134725 })).toBe(true);
    expect(contour.contains({ re: 0.5, im: 21.02204 })).toBe(false);
    expect(contour.tRange).toEqual([-2, 16]);
  });
});

describe('the winding number and the argument principle', () => {
  it('follows the argument of a polynomial round its roots', () => {
    // (s − 1)²(s + 2i) has a double root at 1 and a simple one at −2i.
    const f = (s: Complex): Complex => {
      const a = { re: s.re - 1, im: s.im };
      const a2 = { re: a.re * a.re - a.im * a.im, im: 2 * a.re * a.im };
      const b = { re: s.re, im: s.im + 2 };
      return { re: a2.re * b.re - a2.im * b.im, im: a2.re * b.im + a2.im * b.re };
    };
    expect(windingNumber(f, ellipseContour({ re: 1, im: 0 }, 0.5)).winding).toBe(2);
    expect(windingNumber(f, ellipseContour({ re: 0, im: -2 }, 0.5)).winding).toBe(1);
    expect(windingNumber(f, ellipseContour({ re: 0, im: 0 }, 4)).winding).toBe(3);
    expect(windingNumber(f, ellipseContour({ re: -3, im: 3 }, 1)).winding).toBe(0);
  });

  it('the winding number of ξ round a rectangle is the number of zeros inside: 0, 1, 3 and 10', () => {
    const cases: [number, number, number][] = [
      [1, 10, 0],
      [10, 20, 1],
      [10, 28, 3],
      [1, 50, 10],
    ];
    for (const [tMin, tMax, zeros] of cases) {
      const trace = windingNumber(xi, rectangle(tMin, tMax));
      expect(trace.winding).toBe(zeros);
      expect(Math.abs(trace.residual)).toBeLessThan(1e-9);
      expect(trace.unresolved).toBe(0);
      expect(zetaZerosUpTo(tMax).filter((g) => g > tMin).length).toBe(zeros);
    }
  });

  it('no step of a trace turns the argument by more than the safe amount', () => {
    const trace = windingNumber(xi, rectangle(1, 50), { maxStep: Math.PI / 8 });
    for (let i = 1; i < trace.arg.length; i++) {
      expect(Math.abs(trace.arg[i] - trace.arg[i - 1])).toBeLessThanOrEqual(Math.PI / 8 + 1e-12);
      expect(trace.u[i]).toBeGreaterThan(trace.u[i - 1]);
    }
    expect(trace.u[trace.u.length - 1]).toBe(1);
    expect(trace.arg[trace.arg.length - 1]).toBe(trace.total);
    expect(trace.evaluations).toBeGreaterThanOrEqual(trace.u.length);
  });

  it('the count does not depend on how wide the rectangle is, or on using ζ in place of ξ', () => {
    for (const [sigmaMin, sigmaMax] of [
      [0.2, 0.8],
      [-0.5, 1.5],
      [-1.5, 2.5],
      [0.4, 3],
    ]) {
      expect(windingNumber(xi, rectangle(10, 45, sigmaMin, sigmaMax)).winding).toBe(8);
      expect(windingNumber(zeta, rectangle(10, 45, sigmaMin, sigmaMax)).winding).toBe(8);
    }
  });

  it('small circles: 1 round the first zero, −1 round the pole of ζ, 0 round a regular point', () => {
    const first = zetaZerosUpTo(20)[0];
    expect(windingNumber(xi, ellipseContour({ re: 0.5, im: first }, 0.5)).winding).toBe(1);
    expect(windingNumber(zeta, ellipseContour({ re: 0.5, im: first }, 0.5)).winding).toBe(1);
    expect(windingNumber(zeta, ellipseContour({ re: 1, im: 0 }, 0.4)).winding).toBe(-1);
    expect(windingNumber(zeta, ellipseContour({ re: 2, im: 5 }, 1)).winding).toBe(0);
    expect(windingNumber(xi, ellipseContour({ re: 1, im: 0 }, 0.4)).winding).toBe(0);
    // A zero and the pole together cancel; a trivial zero counts like any other.
    expect(windingNumber(zeta, ellipseContour({ re: 0.75, im: 7 }, 0.75, 9)).winding).toBe(0);
    expect(windingNumber(zeta, ellipseContour({ re: -2, im: 0 }, 0.5)).winding).toBe(1);
  });

  it('a trace reports a path that runs through a zero', () => {
    const first = zetaZerosUpTo(20)[0];
    const through = traceArgument(zeta, (u) => ({ re: 0.5, im: first - 1 + 2 * u }), { maxEvaluations: 2000 });
    expect(through.unresolved).toBeGreaterThan(0);
  });

  it('knownInside lists the zeros on the line, the trivial zeros and the pole', () => {
    const inside = knownInside('xi', rectangle(10, 28));
    expect(inside.lineZeros.length).toBe(3);
    expect(inside.lineZeros[0]).toBeCloseTo(14.134725142, 8);
    expect(inside.expected).toBe(3);
    expect(inside.pole).toBe(false);
    const both = knownInside('zeta', ellipseContour({ re: 0.75, im: 7 }, 0.75, 9));
    expect(both.pole).toBe(true);
    expect(both.lineZeros.length).toBe(1);
    expect(both.expected).toBe(0);
    const wide = knownInside('zeta', rectangle(-16, 16, -4.5, 2));
    expect(wide.trivialZeros).toEqual([-2, -4]);
    expect(wide.lineZeros.map((g) => Math.round(g))).toEqual([-14, 14]);
    expect(wide.expected).toBe(3);
    expect(windingNumber(zeta, rectangle(-16, 16, -4.5, 2)).winding).toBe(3);
    expect(knownInside('xi', rectangle(-16, 16, -4.5, 2)).expected).toBe(2);
    expect(windingNumber(xi, rectangle(-16, 16, -4.5, 2)).winding).toBe(2);
  });

  it('a planted zero off the line is counted by the contour and invisible to sign changes', () => {
    const rho = { re: 0.8, im: 18 };
    const factor = plantedQuartet(rho);
    for (const s of [rho, { re: 0.2, im: 18 }, { re: 0.8, im: -18 }, { re: 0.2, im: -18 }]) {
      const value = factor(s);
      expect(Math.hypot(value.re, value.im)).toBeLessThan(1e-15);
    }
    // Real and positive all along the critical line: no sign change is added or removed.
    for (let t = -60; t <= 60; t += 0.37) {
      const value = factor({ re: 0.5, im: t });
      expect(value.re).toBeGreaterThan(0);
      expect(Math.abs(value.im)).toBeLessThan(1e-12 * value.re);
    }
    const contour = rectangle(10, 28);
    for (const kind of ['xi', 'zeta'] as const) {
      const winding = windingNumber(countedFunction(kind, rho), contour).winding;
      expect(winding).toBe(5);
      expect(winding - knownInside(kind, contour).expected).toBe(2);
    }
    // A narrow rectangle round one of the pair picks up one.
    expect(windingNumber(countedFunction('xi', rho), rectangle(17, 19, 0.6, 1)).winding).toBe(1);
    expect(countedFunction('xi')).toBe(xi);
  });
});

describe('S(T) and the zero-counting formula', () => {
  it('countUpTo counts entries ≤ t', () => {
    expect(countUpTo([1, 2, 3, 5], 0)).toBe(0);
    expect(countUpTo([1, 2, 3, 5], 3)).toBe(3);
    expect(countUpTo([1, 2, 3, 5], 4.9)).toBe(3);
    expect(countUpTo([1, 2, 3, 5], 9)).toBe(4);
  });

  it('S(T) from the zeros and from arg ζ along the edge agree to 10⁻⁶ at twenty heights', () => {
    const zeros = zetaZerosUpTo(1000);
    for (let i = 0; i < 20; i++) {
      const T = 20 + i * 49.3;
      // Keep clear of zeros, where S jumps.
      expect(Math.min(...zeros.map((g) => Math.abs(g - T)))).toBeGreaterThan(1e-3);
      expect(Math.abs(sDirect(T) - sFromZeros(T, zeros))).toBeLessThan(1e-6);
    }
  });

  it('|S(T)| < 1.5 for T ≤ 1000, and its extremes sit at zeros', () => {
    const zeros = zetaZerosUpTo(1000);
    const extremes = sExtremes(zeros);
    expect(extremes.max).toBeLessThan(1.5);
    expect(extremes.min).toBeGreaterThan(-1.5);
    expect(extremes.max).toBeGreaterThan(0.5);
    expect(extremes.min).toBeLessThan(-0.5);
    expect(zeros).toContain(extremes.maxAt);
    expect(sFromZeros(extremes.maxAt, zeros)).toBeCloseTo(extremes.max, 12);
    expect(sFromZeros(extremes.minAt - 1e-9, zeros)).toBeCloseTo(extremes.min, 6);
  });

  it('between zeros S falls at the rate (1/2π) ln(T/2π) and jumps by one at a zero', () => {
    const zeros = zetaZerosUpTo(200);
    const fall = (sFromZeros(101, zeros) - sFromZeros(100.5, zeros)) / 0.5;
    expect(countUpTo(zeros, 101)).toBe(countUpTo(zeros, 100.5));
    expect(fall).toBeCloseTo(-Math.log(100.75 / (2 * Math.PI)) / (2 * Math.PI), 4);
    const g = zeros[10];
    expect(sFromZeros(g + 1e-7, zeros) - sFromZeros(g - 1e-7, zeros)).toBeCloseTo(1, 5);
  });

  it('the argument principle and Backlund’s method agree with the zeros found at T = 30, 100, 500', () => {
    for (const T of [30, 100, 500]) {
      const known = zetaZerosUpTo(T).length;
      const argument = countByArgumentPrinciple(T);
      const backlund = backlundCount(T);
      expect(argument.count).toBe(known);
      expect(backlund.count).toBe(known);
      expect(Math.abs(argument.residual)).toBeLessThan(1e-8);
      expect(argument.smooth).toBe(zeroCountSmooth(T));
      expect(Math.abs(backlund.halfTurns - argument.s)).toBeLessThan(0.5);
      expect(backlund.crossings.length % 2).toBe(Math.abs(backlund.halfTurns) % 2);
    }
    expect(backlundCount(100).crossings.length).toBe(0);
    expect(backlundCount(30).halfTurns).toBe(-1);
  });

  it('on the line Re s = 2 the real part of ζ stays positive, so only the top edge needs following', () => {
    for (let t = 0; t <= 300; t += 0.71) expect(zeta({ re: 2, im: t }).re).toBeGreaterThan(0.3);
    expect(argZetaAlongEdge(100).unresolved).toBe(0);
  });

  it('statistics of S: mean near zero, a spread of the size Selberg’s theorem predicts', () => {
    const zeros = zetaZerosUpTo(1000);
    const stats = emptySStatistics();
    accumulateS(stats, zeros, 10, 500, 0.05);
    accumulateS(stats, zeros, 500, 1000, 0.05);
    expect(stats.samples).toBe(19800);
    expect(stats.reached).toBe(1000);
    expect(stats.bins.length).toBe(S_HISTOGRAM.bins);
    expect(stats.bins.reduce((a, b) => a + b, 0)).toBe(stats.samples);
    const { mean, deviation } = sMoments(stats);
    expect(Math.abs(mean)).toBeLessThan(0.02);
    expect(deviation).toBeGreaterThan(0.25);
    expect(deviation).toBeLessThan(0.6);
    expect(selbergDeviation(1000)).toBeCloseTo(Math.sqrt(Math.log(Math.log(1000)) / (2 * Math.PI ** 2)), 12);
    expect(Math.log(Math.log(3000))).toBeCloseTo(2.08, 2);
    expect(Math.log(Math.log(1e13))).toBeCloseTo(3.4, 2);
    expect(sMoments(emptySStatistics())).toEqual({ mean: 0, deviation: 0 });
  });
});

describe('Turing’s method', () => {
  it('uses the published constants', () => {
    expect(TURING_BOUNDS.turing).toMatchObject({ a: 2.07, b: 0.128 });
    expect(TURING_BOUNDS.lehman).toMatchObject({ a: 1.7, b: 0.114 });
    expect(TURING_BOUNDS.trudgian).toMatchObject({ a: 2.067, b: 0.059 });
    expect(TURING_BOUND_FROM).toBeCloseTo(527.79, 2);
    expect(turingBound(1000)).toBeCloseTo(2.067 + 0.059 * Math.log(1000), 12);
    expect(turingBound(1000, 'lehman')).toBeCloseTo(1.7 + 0.114 * Math.log(1000), 12);
    // Trudgian's bound is the smallest of the three from about t = 800 up.
    for (const t of [1000, 1e6, 1e12]) {
      expect(turingBound(t)).toBeLessThan(turingBound(t, 'lehman'));
      expect(turingBound(t, 'lehman')).toBeLessThan(turingBound(t, 'turing'));
    }
  });

  it('the bound holds for the integral of S over stretches of the first 1000 units of height', () => {
    const zeros = zetaZerosUpTo(1000);
    const stats = emptySStatistics();
    accumulateS(stats, zeros, 600, 1000, 0.01);
    expect(Math.abs(stats.sum * 0.01)).toBeLessThan(turingBound(1000));
  });

  it('pins down N(T) = 29, 79, 649 at T = 100, 200.1, 1000 from Gram points near T alone', () => {
    const cases: [number, number][] = [
      [100, 29],
      [200.1, 79],
      [1000, 649],
    ];
    for (const [T, expected] of cases) {
      const turing = turingCount(T);
      expect(turing.count).toBe(expected);
      expect(turing.count).toBe(zetaZerosUpTo(T).length);
      expect(turing.lower).toBeLessThanOrEqual(expected);
      expect(turing.upper).toBeGreaterThanOrEqual(expected);
      expect(turing.upper - turing.lower).toBeLessThan(2);
      expect(turing.t1).toBeLessThan(T);
      expect(turing.t2).toBeGreaterThan(T);
      // Far fewer values than a scan from 0 needs.
      expect(turing.evaluations).toBeLessThan(80);
      for (const sample of turing.samples) expect(sample.good).toBe(true);
      for (let i = 1; i < turing.samples.length; i++) expect(turing.samples[i].t).toBeGreaterThan(turing.samples[i - 1].t);
    }
    expect(turingCount(1000).withinTheorem).toBe(true);
    expect(turingCount(100).withinTheorem).toBe(false);
  });

  it('agrees with the argument principle at heights up to 5000, whichever published bound is used', () => {
    for (const T of [333.3, 777, 2000.5, 3456.7, 5000]) {
      const count = countByArgumentPrinciple(T).count;
      expect(turingCount(T).count).toBe(count);
      expect(turingCount(T, fastZ, 'lehman').count).toBe(count);
      expect(turingCount(T, fastZ, 'turing').count).toBe(count);
    }
  });

  it('adjusts bad Gram points until Z has the sign a good one has', () => {
    // Gram point 126 (near t = 282.5) is the first bad one.
    const turing = turingWindow(282, 12);
    const bad = turing.samples.find((s) => s.n === 126)!;
    expect(bad.h).not.toBe(0);
    expect(bad.good).toBe(true);
    expect(fastZ(bad.g) * (126 % 2 === 0 ? 1 : -1)).toBeLessThan(0);
    expect(turing.adjusted).toBeGreaterThanOrEqual(1);
    expect(turing.count).toBe(zetaZerosUpTo(282).length);
  });

  it('where S(T) is large and Gram points alone leave two candidates, looking between them decides', () => {
    // S(415.5) ≈ 1.07, S(3346.81) ≈ −1.20: Gram's law fails around both heights.
    for (const T of [415.5, 2301.48, 3346.81]) {
      const known = zetaZerosUpTo(T).length;
      expect(Math.abs(sFromZeros(T))).toBeGreaterThan(1);
      const gramOnly = turingWindow(T, 20);
      expect(gramOnly.count).toBeNull();
      expect(gramOnly.lower).toBeLessThanOrEqual(known);
      expect(gramOnly.upper).toBeGreaterThanOrEqual(known);
      const turing = turingCount(T);
      expect(turing.count).toBe(known);
      expect(turing.samples.some((s) => s.fill)).toBe(true);
      expect(turing.evaluations).toBeLessThan(1500);
    }
  });

  it('a window too narrow does not decide; one with a sign change hidden leaves room for doubt, never a wrong count', () => {
    expect(turingWindow(1000, 3).count).toBeNull();
    // Hide the sign changes above T by reporting |Z| there: fewer zeros are certified,
    // so the ceiling rises and the window can no longer exclude a larger count.
    const blind = turingWindow(1000, 12, (t) => (t > 1000 ? Math.abs(fastZ(t)) : fastZ(t)));
    expect(blind.upper).toBeGreaterThan(turingWindow(1000, 12).upper + 1);
    expect(blind.lower).toBeLessThanOrEqual(649);
  });

  it('with one zero deleted from the count on the line, the criterion reports the discrepancy', () => {
    const report = verifyUpTo(1000, { method: 'turing', dropOne: true });
    expect(report.countA).toBe(648);
    expect(report.countB).toBe(649);
    expect(report.agree).toBe(false);
    expect(report.dropped).not.toBeNull();
    // The short count lies outside the range the bound allows.
    expect(report.countA).toBeLessThan(report.turing.lower);
  });
});

describe('verifying the hypothesis up to a height', () => {
  it('the report for T = 500 has A = B by every method and matches the zeros found', () => {
    const known = zetaZerosUpTo(500).length;
    expect(known).toBe(269);
    for (const method of ['argument', 'backlund', 'turing'] as const) {
      const report = verifyUpTo(500, { method });
      expect(report.method).toBe(method);
      expect(report.countA).toBe(known);
      expect(report.countB).toBe(known);
      expect(report.agree).toBe(true);
      expect(report.argument.count).toBe(known);
      expect(report.backlund.count).toBe(known);
      expect(report.turing.count).toBe(known);
      expect(report.smooth + report.s).toBeCloseTo(known, 9);
      expect(report.s).toBeCloseTo(sFromZeros(500), 9);
      expect(report.dropped).toBeNull();
      expect(report.zEvaluations).toBeGreaterThan(8 * known * 0.9);
      expect(report.zetaEvaluations).toBe(report.argument.evaluations + report.backlund.evaluations);
    }
  });

  it('agrees at other heights, including the top of the demo’s range', () => {
    for (const T of [50, 1234.5, 5000]) {
      const report = verifyUpTo(T);
      expect(report.agree).toBe(true);
      expect(report.countA).toBe(Math.round(zeroCountSmooth(T) + sDirect(T)));
    }
    expect(verifyUpTo(5000).countA).toBe(4520);
  });

  it('all three counts of the strip agree with the count on the line across the demo’s range', () => {
    for (let T = 50; T <= 5000; T += 137.3) {
      const report = verifyUpTo(T, { method: 'turing' });
      expect(report.agree).toBe(true);
      expect(report.argument.count).toBe(report.countA);
      expect(report.backlund.count).toBe(report.countA);
      expect(report.turing.upper - report.turing.lower).toBeLessThan(2);
    }
  });

  it('a scan too coarse to separate close zeros is caught by the comparison and repeated on a finer grid', () => {
    const report = verifyUpTo(2000, { resolution: 1 });
    expect(report.scans).toBeGreaterThan(1);
    expect(report.resolution).toBeGreaterThan(1);
    expect(report.agree).toBe(true);
    expect(report.countA).toBe(zetaZerosUpTo(2000).length);
  });

  it('can be advanced a slice at a time, the crossings found being the zeros to grid accuracy', () => {
    const v = startVerification(300);
    expect(v.stage).toBe('scan');
    let steps = 0;
    let last = v.reached;
    while (!stepVerification(v, 100)) {
      expect(v.reached).toBeGreaterThanOrEqual(last);
      last = v.reached;
      steps++;
    }
    expect(steps).toBeGreaterThan(5);
    expect(v.stage).toBe('done');
    expect(stepVerification(v)).toBe(true);
    const zeros = zetaZerosUpTo(300);
    expect(v.crossings.length).toBe(zeros.length);
    for (let i = 0; i < zeros.length; i++) expect(Math.abs(v.crossings[i] - zeros[i])).toBeLessThan(0.1);
    expect(v.log.length).toBeGreaterThanOrEqual(4);
    expect(v.report!.elapsedMs).toBeGreaterThan(0);
  });
});
