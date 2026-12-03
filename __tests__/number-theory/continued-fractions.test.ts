import { describe, it, expect } from 'vitest';
import {
  toContinuedFraction,
  sqrtContinuedFraction,
  convergents,
  fromContinuedFraction,
  solvePell,
  pellSolutions,
  fareySequence,
  fordCircle,
  sternBrocotPath,
} from '@/lib/number-theory/continued-fractions';

describe('toContinuedFraction', () => {
  it('computes CF of pi', () => {
    const cf = toContinuedFraction(Math.PI, 5);
    expect(cf.integerPart).toBe(3);
    expect(cf.coefficients[0]).toBe(7);
    expect(cf.coefficients[1]).toBe(15);
    expect(cf.coefficients[2]).toBe(1);
  });

  it('computes CF of golden ratio', () => {
    const phi = (1 + Math.sqrt(5)) / 2;
    const cf = toContinuedFraction(phi, 10);
    expect(cf.integerPart).toBe(1);
    // Golden ratio: [1; 1, 1, 1, ...]
    for (const c of cf.coefficients) {
      expect(c).toBe(1);
    }
  });

  it('computes CF of an integer', () => {
    const cf = toContinuedFraction(5);
    expect(cf.integerPart).toBe(5);
    expect(cf.coefficients).toEqual([]);
  });
});

describe('sqrtContinuedFraction', () => {
  it('computes CF of sqrt(2) = [1; 2, 2, 2, ...]', () => {
    const cf = sqrtContinuedFraction(2);
    expect(cf.integerPart).toBe(1);
    expect(cf.isRepeating).toBe(true);
    expect(cf.coefficients[cf.coefficients.length - 1]).toBe(2 * 1); // last = 2*a0
    for (const c of cf.coefficients) {
      expect(c).toBe(2);
    }
  });

  it('computes CF of sqrt(3) = [1; 1, 2, 1, 2, ...]', () => {
    const cf = sqrtContinuedFraction(3);
    expect(cf.integerPart).toBe(1);
    expect(cf.isRepeating).toBe(true);
    expect(cf.period).toBe(2);
    expect(cf.coefficients).toEqual([1, 2]);
  });

  it('handles perfect squares', () => {
    const cf = sqrtContinuedFraction(4);
    expect(cf.integerPart).toBe(2);
    expect(cf.isRepeating).toBe(false);
    expect(cf.coefficients).toEqual([]);
  });

  it('computes CF of sqrt(5)', () => {
    const cf = sqrtContinuedFraction(5);
    expect(cf.integerPart).toBe(2);
    expect(cf.isRepeating).toBe(true);
  });
});

describe('convergents', () => {
  it('convergents of sqrt(2) approach sqrt(2)', () => {
    const cf = sqrtContinuedFraction(2);
    const convs = convergents(cf);
    // Each convergent should be closer than the previous
    for (let i = 1; i < convs.length; i++) {
      expect(convs[i].error).toBeLessThan(convs[i - 1].error);
    }
  });

  it('first convergent of [3; 7, ...] is 3/1', () => {
    const cf = toContinuedFraction(Math.PI, 5);
    const convs = convergents(cf, 2);
    expect(convs[0].p).toBe(3);
    expect(convs[0].q).toBe(1);
    expect(convs[1].p).toBe(22);
    expect(convs[1].q).toBe(7);
  });
});

describe('fromContinuedFraction', () => {
  it('round-trips a real number', () => {
    const x = 3.14159;
    const cf = toContinuedFraction(x, 15);
    const recovered = fromContinuedFraction(cf);
    expect(recovered).toBeCloseTo(x, 8);
  });

  it('round-trips sqrt(2) with many terms', () => {
    // sqrtContinuedFraction returns a short periodic CF; use toContinuedFraction for precision
    const cf = toContinuedFraction(Math.SQRT2, 20);
    const recovered = fromContinuedFraction(cf);
    expect(recovered).toBeCloseTo(Math.SQRT2, 8);
  });
});

describe('solvePell', () => {
  it('solves x^2 - 2y^2 = 1', () => {
    const sol = solvePell(2);
    expect(sol.x).toBe(3);
    expect(sol.y).toBe(2);
    expect(sol.x * sol.x - 2 * sol.y * sol.y).toBe(1);
  });

  it('solves x^2 - 3y^2 = 1', () => {
    const sol = solvePell(3);
    expect(sol.x).toBe(2);
    expect(sol.y).toBe(1);
    expect(sol.x * sol.x - 3 * sol.y * sol.y).toBe(1);
  });

  it('solves x^2 - 5y^2 = 1', () => {
    const sol = solvePell(5);
    expect(sol.x).toBe(9);
    expect(sol.y).toBe(4);
    expect(sol.x * sol.x - 5 * sol.y * sol.y).toBe(1);
  });

  it('returns trivial solution for perfect square D', () => {
    const sol = solvePell(4);
    expect(sol.x).toBe(1);
    expect(sol.y).toBe(0);
  });
});

describe('pellSolutions', () => {
  it('generates multiple valid solutions', () => {
    const sols = pellSolutions(2, 4);
    expect(sols).toHaveLength(4);
    for (const sol of sols) {
      expect(sol.x * sol.x - 2 * sol.y * sol.y).toBe(1);
    }
  });

  it('solutions grow monotonically', () => {
    const sols = pellSolutions(3, 5);
    for (let i = 1; i < sols.length; i++) {
      expect(sols[i].x).toBeGreaterThan(sols[i - 1].x);
    }
  });
});

describe('fareySequence', () => {
  it('computes F_1', () => {
    const f = fareySequence(1);
    expect(f).toEqual([{ p: 0, q: 1 }, { p: 1, q: 1 }]);
  });

  it('computes F_3', () => {
    const f = fareySequence(3);
    const values = f.map(({ p, q }) => `${p}/${q}`);
    expect(values).toEqual(['0/1', '1/3', '1/2', '2/3', '1/1']);
  });

  it('fractions are in ascending order', () => {
    const f = fareySequence(5);
    for (let i = 1; i < f.length; i++) {
      expect(f[i].p / f[i].q).toBeGreaterThan(f[i - 1].p / f[i - 1].q);
    }
  });
});

describe('fordCircle', () => {
  it('computes circle for 1/2', () => {
    const c = fordCircle(1, 2);
    expect(c.cx).toBe(0.5);
    expect(c.r).toBe(1 / 8);
    expect(c.cy).toBe(1 / 8);
  });

  it('computes circle for 0/1', () => {
    const c = fordCircle(0, 1);
    expect(c.cx).toBe(0);
    expect(c.r).toBe(0.5);
  });
});

describe('sternBrocotPath', () => {
  it('path to 1/2 is [L]', () => {
    expect(sternBrocotPath(1, 2)).toEqual(['L']);
  });

  it('path to 1/3 is [L, L]', () => {
    expect(sternBrocotPath(1, 3)).toEqual(['L', 'L']);
  });

  it('path to 2/3 is [L, R]', () => {
    expect(sternBrocotPath(2, 3)).toEqual(['L', 'R']);
  });

  it('path to 3/2 is [R, L]', () => {
    expect(sternBrocotPath(3, 2)).toEqual(['R', 'L']);
  });
});
