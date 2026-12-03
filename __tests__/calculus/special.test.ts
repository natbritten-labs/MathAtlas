import { describe, expect, it } from 'vitest';
import {
  ballVolume,
  ballVolumesByRecursion,
  cubeFraction,
  gamma,
  lnGamma,
  monteCarloBall,
  peakDimension,
  shellFraction,
} from '@/lib/calculus/special';
import { seededRandom } from '@/lib/calculus/numeric';

describe('the gamma function', () => {
  it('interpolates the factorials: Γ(n + 1) = n!', () => {
    let fact = 1;
    for (let n = 1; n <= 15; n++) {
      fact *= n;
      expect(gamma(n + 1) / fact).toBeCloseTo(1, 12);
    }
  });

  it('Γ(½) = √π and Γ(3/2) = √π/2', () => {
    expect(gamma(0.5)).toBeCloseTo(Math.sqrt(Math.PI), 13);
    expect(gamma(1.5)).toBeCloseTo(Math.sqrt(Math.PI) / 2, 13);
  });

  it('satisfies Γ(x + 1) = xΓ(x) and the reflection formula', () => {
    for (const x of [0.1, 0.37, 2.2, 4.75]) expect(gamma(x + 1) / (x * gamma(x))).toBeCloseTo(1, 12);
    for (const x of [0.2, 0.45, -0.3, -1.6]) expect(gamma(x) * gamma(1 - x)).toBeCloseTo(Math.PI / Math.sin(Math.PI * x), 10);
  });

  it('ln Γ agrees with Γ and does not overflow', () => {
    for (const x of [0.5, 3, 7.5, 20]) expect(lnGamma(x)).toBeCloseTo(Math.log(gamma(x)), 10);
    // Stirling: ln Γ(200) = ln(199!)
    let s = 0;
    for (let k = 2; k < 200; k++) s += Math.log(k);
    expect(lnGamma(200)).toBeCloseTo(s, 8);
  });
});

describe('volumes of balls', () => {
  it('V₁ = 2, V₂ = π, V₃ = 4π/3, V₄ = π²/2', () => {
    expect(ballVolume(1)).toBeCloseTo(2, 13);
    expect(ballVolume(2)).toBeCloseTo(Math.PI, 13);
    expect(ballVolume(3)).toBeCloseTo((4 * Math.PI) / 3, 13);
    expect(ballVolume(4)).toBeCloseTo((Math.PI * Math.PI) / 2, 13);
    expect(ballVolume(3, 2)).toBeCloseTo((32 * Math.PI) / 3, 12);
  });

  it('the recursion Vₙ = (2π/n)Vₙ₋₂ gives the same numbers', () => {
    const V = ballVolumesByRecursion(30);
    for (let n = 1; n <= 30; n++) expect(V[n] / ballVolume(n)).toBeCloseTo(1, 12);
  });

  it('peaks in dimension 5 at about 5.2638, then tends to zero', () => {
    expect(peakDimension()).toBe(5);
    expect(ballVolume(5)).toBeCloseTo((8 * Math.PI ** 2) / 15, 12);
    expect(ballVolume(5)).toBeCloseTo(5.2638, 4);
    expect(ballVolume(30)).toBeLessThan(1e-4);
  });

  it('the ball fills less and less of its cube', () => {
    expect(cubeFraction(2)).toBeCloseTo(Math.PI / 4, 13);
    for (let n = 2; n < 30; n++) expect(cubeFraction(n + 1)).toBeLessThan(cubeFraction(n));
    expect(cubeFraction(10)).toBeCloseTo(0.0024904, 6);
  });

  it('high-dimensional oranges are all peel', () => {
    expect(shellFraction(3, 0.1)).toBeCloseTo(0.271, 12);
    expect(shellFraction(100, 0.05)).toBeGreaterThan(0.99);
  });

  it('Monte Carlo darts estimate π in the plane and V₃ in space', () => {
    const rand = seededRandom(7);
    const N = 200000;
    expect((4 * monteCarloBall(2, N, rand)) / N).toBeCloseTo(Math.PI, 1);
    expect((8 * monteCarloBall(3, N, rand)) / N).toBeCloseTo((4 * Math.PI) / 3, 1);
  });
});
