import type { ContinuedFraction, Convergent, PellSolution, FordCircle } from './types';
import { gcd } from './divisibility';

/**
 * Compute the continued fraction expansion of a real number.
 */
export function toContinuedFraction(value: number, maxTerms = 30): ContinuedFraction {
  const integerPart = Math.floor(value);
  const coefficients: number[] = [];
  let x = value - integerPart;

  for (let i = 0; i < maxTerms && x > 1e-10; i++) {
    x = 1 / x;
    const a = Math.floor(x);
    coefficients.push(a);
    x = x - a;
  }

  return { integerPart, coefficients, isRepeating: false };
}

/**
 * Continued fraction of sqrt(D) for non-square D.
 * Always periodic: sqrt(D) = [a0; a1, a2, ..., a_k, a1, a2, ..., a_k, ...]
 */
export function sqrtContinuedFraction(D: number): ContinuedFraction {
  const a0 = Math.floor(Math.sqrt(D));
  if (a0 * a0 === D) {
    return { integerPart: a0, coefficients: [], isRepeating: false };
  }

  const coefficients: number[] = [];
  let m = 0;
  let d = 1;
  let a = a0;

  // Generate periodic part
  do {
    m = d * a - m;
    d = (D - m * m) / d;
    a = Math.floor((a0 + m) / d);
    coefficients.push(a);
  } while (a !== 2 * a0 && coefficients.length < 100);

  return {
    integerPart: a0,
    coefficients,
    isRepeating: true,
    period: coefficients.length,
  };
}

/**
 * Compute convergents p_k/q_k of a continued fraction.
 */
export function convergents(cf: ContinuedFraction, count?: number): Convergent[] {
  const allCoeffs = [cf.integerPart, ...cf.coefficients];
  const n = count ? Math.min(count, allCoeffs.length) : allCoeffs.length;

  const result: Convergent[] = [];
  let p_prev = 1;
  let p_curr = allCoeffs[0];
  let q_prev = 0;
  let q_curr = 1;

  const exactTarget = evaluateCF(cf);

  result.push({
    index: 0,
    p: p_curr,
    q: q_curr,
    value: p_curr / q_curr,
    error: Math.abs(exactTarget - p_curr / q_curr),
  });

  for (let k = 1; k < n; k++) {
    const a = allCoeffs[k];
    const p_next = a * p_curr + p_prev;
    const q_next = a * q_curr + q_prev;
    p_prev = p_curr;
    p_curr = p_next;
    q_prev = q_curr;
    q_curr = q_next;

    result.push({
      index: k,
      p: p_curr,
      q: q_curr,
      value: p_curr / q_curr,
      error: Math.abs(exactTarget - p_curr / q_curr),
    });
  }

  return result;
}

/**
 * Evaluate a continued fraction to a floating point number.
 */
function evaluateCF(cf: ContinuedFraction): number {
  let value = 0;
  for (let i = cf.coefficients.length - 1; i >= 0; i--) {
    value = 1 / (cf.coefficients[i] + value);
  }
  return cf.integerPart + value;
}

/**
 * Evaluate a continued fraction to floating point (exported).
 */
export function fromContinuedFraction(cf: ContinuedFraction): number {
  return evaluateCF(cf);
}

/**
 * Solve Pell's equation x² - Dy² = 1 using continued fractions.
 * Returns the fundamental solution.
 */
export function solvePell(D: number): PellSolution {
  const cf = sqrtContinuedFraction(D);
  if (!cf.isRepeating || !cf.period) {
    return { x: 1, y: 0, D }; // D is a perfect square
  }

  const convs = convergents(cf, cf.period + 1);

  // The fundamental solution comes from the convergent at index period-1
  // (if period is even) or 2*period-1 (if period is odd)
  const period = cf.period;

  if (period % 2 === 0) {
    const c = convs[period - 1];
    if (c && c.p * c.p - D * c.q * c.q === 1) {
      return { x: c.p, y: c.q, D };
    }
  }

  // For odd period, we need to extend to 2*period
  const extendedCf: ContinuedFraction = {
    integerPart: cf.integerPart,
    coefficients: [...cf.coefficients, ...cf.coefficients],
    isRepeating: true,
    period: cf.period,
  };
  const extConvs = convergents(extendedCf, 2 * period + 1);

  for (const c of extConvs) {
    if (c.p * c.p - D * c.q * c.q === 1) {
      return { x: c.p, y: c.q, D };
    }
  }

  return { x: 1, y: 0, D };
}

/**
 * Generate multiple solutions to Pell's equation from the fundamental solution.
 */
export function pellSolutions(D: number, count: number): PellSolution[] {
  const fundamental = solvePell(D);
  if (fundamental.y === 0) return [fundamental];

  const solutions: PellSolution[] = [fundamental];
  let { x, y } = fundamental;

  for (let i = 1; i < count; i++) {
    // (x + y√D)^(n+1) = (x_n + y_n√D)(x_1 + y_1√D)
    const newX = x * fundamental.x + y * fundamental.y * D;
    const newY = x * fundamental.y + y * fundamental.x;
    x = newX;
    y = newY;
    solutions.push({ x, y, D });
  }

  return solutions;
}

/**
 * Farey sequence of order n: all fractions p/q with 0 <= p/q <= 1, q <= n, in lowest terms.
 */
export function fareySequence(order: number): Array<{ p: number; q: number }> {
  const fractions: Array<{ p: number; q: number }> = [{ p: 0, q: 1 }];

  for (let q = 1; q <= order; q++) {
    for (let p = 0; p <= q; p++) {
      if (gcd(p, q) === 1) {
        fractions.push({ p, q });
      }
    }
  }

  fractions.sort((a, b) => a.p / a.q - b.p / b.q);

  // Deduplicate
  const seen = new Set<string>();
  return fractions.filter(f => {
    const key = `${f.p}/${f.q}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Ford circle for fraction p/q in lowest terms.
 */
export function fordCircle(p: number, q: number): FordCircle {
  const r = 1 / (2 * q * q);
  return {
    p,
    q,
    cx: p / q,
    cy: r,
    r,
  };
}

/**
 * Stern-Brocot tree path to fraction p/q.
 */
export function sternBrocotPath(p: number, q: number): Array<'L' | 'R'> {
  const path: Array<'L' | 'R'> = [];
  let lp = 0, lq = 1;
  let rp = 1, rq = 0;

  while (path.length < 100) {
    const mp = lp + rp;
    const mq = lq + rq;

    if (mp === p && mq === q) break;

    if (p * mq < q * mp) {
      path.push('L');
      rp = mp;
      rq = mq;
    } else {
      path.push('R');
      lp = mp;
      lq = mq;
    }
  }

  return path;
}
