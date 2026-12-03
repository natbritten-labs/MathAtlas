import { describe, expect, it, vi } from 'vitest';
import { cabs, complex, csub } from '@/lib/rh/complex';
import { findRoot, integrate, makeRng } from '@/lib/rh/numerics';
import {
  chi,
  eta,
  gamma,
  gramPoint,
  hardyZ,
  logGamma,
  theta,
  thetaDerivative,
  xi,
  zeroCountSmooth,
  zeta,
  zetaEulerMaclaurin,
  zetaMinusPole,
  zetaOnCriticalLine,
  zetaReal,
  zetaZeros,
  zetaZerosUpTo,
  findZerosBetween,
  extendZeroSearch,
  zeroSearchState,
  meanZeroSpacing,
} from '@/lib/rh/zeta';
import {
  EULER_GAMMA,
  chebyshevPsi,
  divisorSums,
  expIntegral,
  li,
  liFromTwo,
  mertens,
  mobius,
  primeCounts,
  primeFlags,
  primesUpTo,
  psiFromZeros,
  psiMidpoint,
  riemannR,
  vonMangoldt,
  zeroWave,
} from '@/lib/rh/primes';

vi.setConfig({ testTimeout: 30_000 });

describe('numerics', () => {
  it('integrates and finds roots', () => {
    expect(integrate(Math.sin, 0, Math.PI, 200)).toBeCloseTo(2, 8);
    expect(findRoot((x) => x * x - 2, 1, 2)).toBeCloseTo(Math.SQRT2, 11);
    expect(findRoot(Math.cos, 1, 2)).toBeCloseTo(Math.PI / 2, 11);
  });

  it('has a reproducible random number generator', () => {
    const a = makeRng(7);
    const b = makeRng(7);
    for (let i = 0; i < 5; i++) expect(a.uniform()).toBe(b.uniform());
    let s = 0;
    for (let i = 0; i < 20000; i++) s += a.gaussian() ** 2;
    expect(s / 20000).toBeCloseTo(1, 1);
    expect(a.int(5)).toBeLessThan(5);
  });
});

describe('the gamma function', () => {
  it('matches factorials and Γ(½) = √π', () => {
    expect(gamma(complex(5)).re).toBeCloseTo(24, 9);
    expect(gamma(complex(0.5)).re).toBeCloseTo(Math.sqrt(Math.PI), 11);
    expect(gamma(complex(-0.5)).re).toBeCloseTo(-2 * Math.sqrt(Math.PI), 10);
    expect(logGamma(complex(100)).re).toBeCloseTo(359.1342053695754, 8);
  });

  it('satisfies |Γ(iy)|² = π/(y sinh πy) and Γ(z + 1) = zΓ(z)', () => {
    for (const y of [0.3, 1, 2.5, 7]) {
      const g = gamma({ re: 0, im: y });
      expect(g.re * g.re + g.im * g.im).toBeCloseTo(Math.PI / (y * Math.sinh(Math.PI * y)), 12);
    }
    const z = { re: 0.3, im: 4.2 };
    const a = gamma({ re: z.re + 1, im: z.im });
    const g = gamma(z);
    expect(a.re).toBeCloseTo(z.re * g.re - z.im * g.im, 12);
    expect(a.im).toBeCloseTo(z.re * g.im + z.im * g.re, 12);
  });
});

describe('the zeta function', () => {
  it('takes its famous values', () => {
    expect(zetaReal(2)).toBeCloseTo(Math.PI ** 2 / 6, 12);
    expect(zetaReal(4)).toBeCloseTo(Math.PI ** 4 / 90, 12);
    expect(zetaReal(0)).toBeCloseTo(-0.5, 12);
    expect(zetaReal(-1)).toBeCloseTo(-1 / 12, 12);
    expect(zetaReal(-3)).toBeCloseTo(1 / 120, 12);
    expect(zetaReal(0.5)).toBeCloseTo(-1.4603545088095868, 11);
    expect(zetaReal(3)).toBeCloseTo(1.2020569031595942, 12);
  });

  it('vanishes at the negative even integers', () => {
    for (const n of [-2, -4, -6, -10]) expect(Math.abs(zetaReal(n))).toBeLessThan(1e-12);
  });

  it('has a simple pole at 1 with constant term γ, and η(1) = ln 2', () => {
    expect(zetaMinusPole(complex(1 + 1e-6)).re).toBeCloseTo(EULER_GAMMA, 5);
    expect(zetaMinusPole(complex(1)).re).toBe(EULER_GAMMA);
    expect(eta(complex(1)).re).toBe(Math.LN2);
    expect(eta(complex(2)).re).toBeCloseTo(Math.PI ** 2 / 12, 12);
  });

  it('matches the Euler product to the right of 1', () => {
    const s = { re: 2, im: 3 };
    // Π (1 − p^(−s))^(−1) over primes below 10⁵; the tail is of order 10⁻⁵ / ln.
    let re = 1;
    let im = 0;
    for (const p of primesUpTo(100000)) {
      const r = Math.exp(-s.re * Math.log(p));
      const a = 1 - r * Math.cos(s.im * Math.log(p));
      const b = r * Math.sin(s.im * Math.log(p));
      const d = a * a + b * b;
      const nre = (re * a + im * b) / d;
      const nim = (im * a - re * b) / d;
      re = nre;
      im = nim;
    }
    const z = zeta(s);
    expect(z.re).toBeCloseTo(re, 5);
    expect(z.im).toBeCloseTo(im, 5);
  });

  it('agrees with itself across the functional equation', () => {
    // Euler–Maclaurin converges a little to the left of Re s = 0 as well, so
    // it can be compared there with χ(s) ζ(1 − s). Its terms grow to the left, so rounding
    // limits the comparison to about seven figures.
    for (const s of [
      { re: -0.5, im: 3 },
      { re: -1.5, im: 10 },
      { re: -3, im: 0.7 },
      { re: -2.2, im: 40 },
    ]) {
      const direct = zetaEulerMaclaurin(s, 60);
      const reflected = zeta(s);
      expect(cabs(csub(direct, reflected))).toBeLessThan(1e-7 * Math.max(1, cabs(direct)));
    }
  });

  it('does not depend on how many terms Euler–Maclaurin uses', () => {
    for (const s of [
      { re: 0.5, im: 100 },
      { re: 0.2, im: 30 },
      { re: 1.5, im: 400 },
    ]) {
      const a = zetaEulerMaclaurin(s);
      const b = zetaEulerMaclaurin(s, Math.ceil(2 * cabs(s)) + 50);
      expect(cabs(csub(a, b))).toBeLessThan(1e-11);
    }
  });

  it('has |χ| = 1 on the critical line and χ(s)χ(1 − s) = 1', () => {
    for (const t of [3, 20, 150, 1200]) {
      expect(cabs(chi({ re: 0.5, im: t }))).toBeCloseTo(1, 10);
    }
    // Finite at the positive even integers: χ(2) ζ(−1) = ζ(2).
    expect(chi(complex(2)).re * zetaReal(-1)).toBeCloseTo(Math.PI ** 2 / 6, 10);
    expect(chi(complex(4)).re * zetaReal(-3)).toBeCloseTo(Math.PI ** 4 / 90, 9);
    const s = { re: 0.3, im: 5 };
    const a = chi(s);
    const b = chi({ re: 1 - s.re, im: -s.im });
    expect(a.re * b.re - a.im * b.im).toBeCloseTo(1, 10);
    expect(a.re * b.im + a.im * b.re).toBeCloseTo(0, 10);
  });

  it('has a completed function ξ that is symmetric and real on the critical line', () => {
    expect(xi(complex(0)).re).toBeCloseTo(0.5, 12);
    expect(xi(complex(1)).re).toBeCloseTo(0.5, 12);
    expect(xi(complex(0.5)).re).toBeCloseTo(0.4971207781883141, 10);
    const s = { re: 0.8, im: 6 };
    const a = xi(s);
    const b = xi({ re: 0.2, im: -6 });
    expect(a.re).toBeCloseTo(b.re, 12);
    expect(a.im).toBeCloseTo(b.im, 12);
    for (const t of [5, 14, 30]) {
      const v = xi({ re: 0.5, im: t });
      expect(Math.abs(v.im)).toBeLessThan(1e-12 * Math.max(1e-6, Math.abs(v.re)) + 1e-18);
    }
  });
});

describe('the critical line', () => {
  it('has a real function Z with |Z| = |ζ|', () => {
    for (const t of [1, 10, 55.5, 333, 1000]) {
      const z = zetaOnCriticalLine(t);
      const th = theta(t);
      // e^(iθ) ζ is real: its imaginary part vanishes.
      expect(Math.abs(Math.sin(th) * z.re + Math.cos(th) * z.im)).toBeLessThan(1e-10);
      expect(Math.abs(hardyZ(t))).toBeCloseTo(cabs(z), 10);
    }
  });

  it('has the Riemann–Siegel angle of the textbooks', () => {
    // θ has a minimum near t = 6.29 and its first positive zero at 17.8456.
    expect(theta(17.845599540495)).toBeCloseTo(0, 9);
    expect(theta(6.289835988)).toBeCloseTo(-3.530972829, 7);
    const t = 500;
    const asymptotic = (t / 2) * Math.log(t / (2 * Math.PI)) - t / 2 - Math.PI / 8 + 1 / (48 * t) + 7 / (5760 * t ** 3);
    expect(theta(t)).toBeCloseTo(asymptotic, 9);
    expect((theta(100.001) - theta(99.999)) / 0.002).toBeCloseTo(thetaDerivative(100), 7);
  });

  it('finds Gram points', () => {
    expect(gramPoint(0)).toBeCloseTo(17.8455995405, 8);
    expect(gramPoint(1)).toBeCloseTo(23.1702827012, 8);
    expect(gramPoint(-1)).toBeCloseTo(9.6669080561, 8);
    expect(theta(gramPoint(125)) / Math.PI).toBeCloseTo(125, 9);
  });

  it('finds the first zeros to ten figures', () => {
    const known = [
      14.134725141734693, 21.022039638771555, 25.010857580145688, 30.424876125859513, 32.935061587739189,
      37.586178158825671, 40.918719012147495, 43.327073280914999, 48.005150881167159, 49.773832477672302,
    ];
    const zeros = zetaZeros(10);
    for (let i = 0; i < known.length; i++) expect(zeros[i]).toBeCloseTo(known[i], 8);
  });

  it('finds the hundredth and thousandth zeros and counts them correctly', () => {
    const zeros = zetaZeros(1000);
    expect(zeros[99]).toBeCloseTo(236.524229666, 7);
    expect(zeros[999]).toBeCloseTo(1419.422480946, 6);
    expect(zetaZerosUpTo(1000).length).toBe(649);
    expect(zetaZerosUpTo(100).length).toBe(29);
    // Riemann–von Mangoldt: the count stays within S(T) of the smooth formula.
    for (const T of [50, 200, 700, 1400]) {
      expect(Math.abs(zetaZerosUpTo(T).length - zeroCountSmooth(T))).toBeLessThan(1.5);
    }
    // ζ really vanishes there.
    for (const i of [0, 99, 500, 999]) expect(cabs(zetaOnCriticalLine(zeros[i]))).toBeLessThan(1e-8);
  });

  it('searches a window and reports the state of the cached search', () => {
    const window = findZerosBetween(100, 120);
    expect(window.length).toBe(zetaZerosUpTo(120).length - zetaZerosUpTo(100).length);
    const before = zeroSearchState().reached;
    expect(extendZeroSearch(10).reached).toBe(before + 10);
    expect(meanZeroSpacing(1000)).toBeCloseTo((2 * Math.PI) / Math.log(1000 / (2 * Math.PI)), 12);
  });
});

describe('counting primes', () => {
  it('sieves', () => {
    expect(primesUpTo(30)).toEqual([2, 3, 5, 7, 11, 13, 17, 19, 23, 29]);
    expect(primeFlags(10)[9]).toBe(0);
    const counts = primeCounts(1000000);
    expect(counts[100]).toBe(25);
    expect(counts[1000]).toBe(168);
    expect(counts[1000000]).toBe(78498);
  });

  it('computes Möbius, Mertens and divisor sums', () => {
    const mu = mobius(30);
    expect(Array.from(mu.slice(1, 11))).toEqual([1, -1, -1, 0, -1, 1, -1, 0, 0, 1]);
    expect(mu[30]).toBe(-1);
    const M = mertens(1000000);
    expect(M[10]).toBe(-1);
    expect(M[100]).toBe(1);
    expect(M[1000]).toBe(2);
    expect(M[1000000]).toBe(212);
    const sigma = divisorSums(30);
    expect(sigma[6]).toBe(12);
    expect(sigma[28]).toBe(56);
    expect(sigma[12]).toBe(28);
  });

  it('computes von Mangoldt and Chebyshev', () => {
    const lambda = vonMangoldt(30);
    expect(lambda[8]).toBeCloseTo(Math.LN2, 14);
    expect(lambda[9]).toBeCloseTo(Math.log(3), 14);
    expect(lambda[6]).toBe(0);
    expect(lambda[1]).toBe(0);
    // ψ(n) = ln lcm(1, …, n)
    const psi = chebyshevPsi(1000);
    expect(psi[10]).toBeCloseTo(Math.log(2520), 12);
    expect(psi[1000] / 1000).toBeGreaterThan(0.98);
    expect(psi[1000] / 1000).toBeLessThan(1.02);
    expect(psiMidpoint(psi, 10.5)).toBe(psi[10]);
    expect(psiMidpoint(psi, 11)).toBeCloseTo((psi[10] + psi[11]) / 2, 14);
    expect(psiMidpoint(psi, 0.5)).toBe(0);
  });

  it('computes the logarithmic integral and Riemann’s R', () => {
    expect(expIntegral(1)).toBeCloseTo(1.8951178163559368, 12);
    expect(li(2)).toBeCloseTo(1.0451637801174927, 12);
    expect(li(1000)).toBeCloseTo(177.60965799, 6);
    expect(li(1e6)).toBeCloseTo(78627.5491594622, 6);
    expect(liFromTwo(1e6)).toBeCloseTo(78626.5039956821, 6);
    expect(li(1.4513692348833810)).toBeCloseTo(0, 10);
    // Numerical integration agrees.
    expect(liFromTwo(100)).toBeCloseTo(integrate((t) => 1 / Math.log(t), 2, 100, 4000), 7);
    expect(riemannR(1e6)).toBeCloseTo(78527.3994, 3);
    expect(riemannR(1e9)).toBeCloseTo(50847455.4277, 2);
  });
});

describe('the explicit formula', () => {
  it('rebuilds Chebyshev’s staircase from the zeros', () => {
    const zeros = zetaZeros(1000);
    const psi = chebyshevPsi(200);
    // Away from the jumps, a thousand zeros give ψ to within a fraction of a unit.
    for (const x of [20.5, 50.5, 90.5, 150.5]) {
      expect(Math.abs(psiFromZeros(x, zeros) - psiMidpoint(psi, x))).toBeLessThan(0.25);
    }
    // At a jump the series converges to the midpoint.
    expect(Math.abs(psiFromZeros(97, zeros) - psiMidpoint(psi, 97))).toBeLessThan(0.3);
    // With no zeros at all it is just the smooth trend.
    expect(psiFromZeros(50, [])).toBeCloseTo(50 - Math.log(2 * Math.PI) - 0.5 * Math.log(1 - 1 / 2500), 12);
    // More zeros do better than few.
    const few = Math.abs(psiFromZeros(50.5, zeros, 10) - psiMidpoint(psi, 50.5));
    const many = Math.abs(psiFromZeros(50.5, zeros, 1000) - psiMidpoint(psi, 50.5));
    expect(many).toBeLessThan(few);
  });

  it('gives each pair of zeros a wave of amplitude about 2√x/γ', () => {
    const g = 14.134725141734693;
    let peak = 0;
    for (let x = 100; x < 200; x += 0.01) peak = Math.max(peak, Math.abs(zeroWave(x, g) / Math.sqrt(x)));
    expect(peak).toBeCloseTo(2 / Math.hypot(0.5, g), 4);
    // A zero off the line would give a wave growing like x^β instead.
    expect(Math.abs(zeroWave(1e6, g, 0.75))).toBeGreaterThan(Math.abs(zeroWave(1e6, g, 0.5)) * 10);
  });
});
