import { describe, expect, it } from 'vitest';
import {
  cabs,
  carg,
  cis,
  cmul,
  eulerSeries,
  eulerTailBound,
  signalAt,
  sinePhasors,
  windingCentre,
  windingCentreExact,
  windSignal,
  type Component,
} from '@/lib/fourier/complex';

describe('complex arithmetic', () => {
  it('multiplying by e^(iα) turns by α and keeps length', () => {
    const z = { re: 3, im: 4 };
    const w = cmul(z, cis(0.7));
    expect(cabs(w)).toBeCloseTo(5, 12);
    expect(carg(w)).toBeCloseTo(carg(z) + 0.7, 12);
  });
  it('e^(iπ) = −1', () => {
    const z = cis(Math.PI);
    expect(z.re).toBeCloseTo(-1, 15);
    expect(z.im).toBeCloseTo(0, 15);
  });
});

describe("Euler's formula from the series", () => {
  it('the partial sums converge to cos θ + i sin θ', () => {
    for (const theta of [0, 1, Math.PI, -2.5, 2 * Math.PI]) {
      const { sums } = eulerSeries(theta, 40);
      const last = sums[sums.length - 1];
      expect(last.re).toBeCloseTo(Math.cos(theta), 12);
      expect(last.im).toBeCloseTo(Math.sin(theta), 12);
    }
  });

  it('each term is the last turned a quarter-turn and scaled by θ/k', () => {
    const theta = 1.3;
    const { terms } = eulerSeries(theta, 8);
    for (let k = 1; k < 8; k++) {
      expect(cabs(terms[k])).toBeCloseTo((cabs(terms[k - 1]) * theta) / k, 12);
      const turn = carg(terms[k]) - carg(terms[k - 1]);
      expect(Math.cos(turn)).toBeCloseTo(0, 12);
      expect(Math.sin(turn)).toBeCloseTo(1, 12);
    }
    // The real parts of the partial sums are the Taylor polynomials of cos.
    const { sums } = eulerSeries(theta, 5);
    expect(sums[4].re).toBeCloseTo(1 - theta ** 2 / 2 + theta ** 4 / 24, 12);
    expect(sums[4].im).toBeCloseTo(theta - theta ** 3 / 6, 12);
  });

  it('the tail bound really bounds the error', () => {
    for (const theta of [0.5, 2, Math.PI, 6]) {
      for (const n of [1, 3, 6, 10, 20]) {
        const { sums } = eulerSeries(theta, n);
        const last = sums[sums.length - 1];
        const err = Math.hypot(last.re - Math.cos(theta), last.im - Math.sin(theta));
        expect(err).toBeLessThanOrEqual(eulerTailBound(theta, n) * (1 + 1e-12) + 1e-15);
      }
    }
  });

  it('handles zero terms and caps the count', () => {
    expect(eulerSeries(1, 0).sums).toEqual([]);
    expect(eulerSeries(1, 1e6).terms.length).toBe(200);
  });
});

describe('a sine as two counter-rotating phasors', () => {
  it('their sum is real and equals A sin(ωt + φ)', () => {
    for (const t of [0, 0.3, 1.7]) {
      const { forward, backward } = sinePhasors(1.5, 2.2, 0.4, t);
      expect(forward.im + backward.im).toBeCloseTo(0, 12);
      expect(forward.re + backward.re).toBeCloseTo(1.5 * Math.sin(2.2 * t + 0.4), 12);
      expect(cabs(forward)).toBeCloseTo(0.75, 12);
    }
  });
});

describe('winding a signal round the origin', () => {
  const parts: Component[] = [
    { amp: 1, freq: 3, phase: 0.5 },
    { amp: 0.5, freq: 5, phase: 0 },
  ];

  it('the centre of mass picks out each frequency: A/2·e^(iφ) at f, and 0 at other whole frequencies', () => {
    const c3 = windingCentre(parts, 3, 1, 1000);
    expect(c3.re).toBeCloseTo(0.5 * Math.cos(0.5), 10);
    expect(c3.im).toBeCloseTo(0.5 * Math.sin(0.5), 10);
    const c5 = windingCentre(parts, 5, 1, 1000);
    expect(cabs(c5)).toBeCloseTo(0.25, 10);
    expect(cabs(windingCentre(parts, 4, 1, 1000))).toBeCloseTo(0, 10);
    // A constant winds to its own value at frequency 0.
    expect(windingCentre([{ amp: 2, freq: 0, phase: 0 }], 0, 1, 100).re).toBeCloseTo(2, 12);
  });

  it('the rectangle-rule centre agrees with the closed form at fractional frequencies', () => {
    for (const nu of [0, 0.5, 2.7, 3.2, 4.4, -1.3]) {
      const a = windingCentre(parts, nu, 2.5, 20000);
      const b = windingCentreExact(parts, nu, 2.5);
      expect(a.re).toBeCloseTo(b.re, 3);
      expect(a.im).toBeCloseTo(b.im, 3);
    }
  });

  it('wound points have the signal as their distance from the origin', () => {
    const pts = windSignal(parts, 2.3, 1, 50);
    pts.forEach((p, j) => expect(cabs(p)).toBeCloseTo(Math.abs(signalAt(parts, j / 50)), 12));
  });
});
