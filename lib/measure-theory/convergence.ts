/**
 * Convergence theorem demonstrations:
 * Monotone Convergence Theorem, Fatou's Lemma, Dominated Convergence Theorem
 */

interface FunctionSequencePoint {
  x: number;
  values: number[]; // f_n(x) for each n in the sequence
  limit: number;    // pointwise limit
}

interface SequenceDemoData {
  points: FunctionSequencePoint[];
  integrals: number[];
  limitIntegral: number;
}

/**
 * Generate a function sequence demonstrating the Monotone Convergence Theorem.
 * In increasing mode, use f_n(x) = min(nx, 1) on [0, 1].
 * In decreasing mode, use f_n(x) = x^n on [0, 1].
 */
export function mctSequence(
  type: 'increasing' | 'decreasing',
  nTerms: number = 6,
  numPoints: number = 200
): SequenceDemoData {
  const points: FunctionSequencePoint[] = [];
  const integrals: number[] = [];

  if (type === 'increasing') {
    // f_n(x) = min(n*x, 1) on [0, 1] — increases to 1 a.e.
    for (let i = 0; i <= numPoints; i++) {
      const x = i / numPoints;
      const values: number[] = [];
      for (let n = 1; n <= nTerms; n++) {
        values.push(Math.min(n * x, 1));
      }
      points.push({ x, values, limit: x > 0 ? 1 : 0 });
    }
    for (let n = 1; n <= nTerms; n++) {
      // Integral of min(nx, 1) = 1 - 1/(2n)
      integrals.push(1 - 1 / (2 * n));
    }
  } else {
    // f_n(x) = x^n on [0, 1] — decreases to 1_{x=1} (0 a.e.)
    for (let i = 0; i <= numPoints; i++) {
      const x = i / numPoints;
      const values: number[] = [];
      for (let n = 1; n <= nTerms; n++) {
        values.push(Math.pow(x, n));
      }
      points.push({ x, values, limit: x < 1 ? 0 : 1 });
    }
    for (let n = 1; n <= nTerms; n++) {
      // Integral of x^n on [0,1] = 1/(n+1)
      integrals.push(1 / (n + 1));
    }
  }

  return { points, integrals, limitIntegral: type === 'increasing' ? 1 : 0 };
}

/**
 * Generate a sequence demonstrating Fatou's Lemma.
 * f_n = n * 1_{(0, 1/n]} — integral is always 1 but pointwise limit is 0.
 * Shows strict inequality: ∫ lim inf f_n < lim inf ∫ f_n
 */
export function fatouSequence(
  nTerms: number = 6,
  numPoints: number = 300
): SequenceDemoData {
  const points: FunctionSequencePoint[] = [];
  const integrals: number[] = [];

  for (let i = 0; i <= numPoints; i++) {
    const x = i / numPoints;
    const values: number[] = [];
    for (let n = 1; n <= nTerms; n++) {
      values.push(x > 0 && x <= 1 / n ? n : 0);
    }
    points.push({ x, values, limit: 0 });
  }

  for (let n = 1; n <= nTerms; n++) {
    integrals.push(1); // ∫ f_n = n · (1/n) = 1 for all n
  }

  return { points, integrals, limitIntegral: 0 };
}

/**
 * Generate a sequence demonstrating the Dominated Convergence Theorem.
 * f_n(x) = x^n * (1-x) on [0,1] — converges to 0 and is dominated by 1/4.
 */
export function dctSequence(
  nTerms: number = 8,
  numPoints: number = 200
): SequenceDemoData & { dominatingFunction: (x: number) => number } {
  const points: FunctionSequencePoint[] = [];
  const integrals: number[] = [];

  for (let i = 0; i <= numPoints; i++) {
    const x = i / numPoints;
    const values: number[] = [];
    for (let n = 1; n <= nTerms; n++) {
      values.push(Math.pow(x, n) * (1 - x));
    }
    points.push({ x, values, limit: 0 });
  }

  for (let n = 1; n <= nTerms; n++) {
    // ∫₀¹ x^n(1-x) dx = 1/(n+1) - 1/(n+2) = 1/((n+1)(n+2))
    integrals.push(1 / ((n + 1) * (n + 2)));
  }

  return {
    points,
    integrals,
    limitIntegral: 0,
    dominatingFunction: (_x: number) => 0.25, // g(x) = 1/4 dominates all f_n
  };
}

