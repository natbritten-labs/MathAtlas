/**
 * Lebesgue vs Riemann integration and simple function approximation
 */

interface SimpleFunction {
  /** Intervals where function takes each value */
  steps: { a: number; b: number; value: number }[];
}

/**
 * Generate a simple function approximation to f on [a, b].
 * Partitions the range into n levels and assigns each point
 * to the appropriate level.
 *
 * This is the Lebesgue approach: partition the range, not the domain.
 */
export function simpleApproximation(
  f: (x: number) => number,
  a: number,
  b: number,
  nLevels: number,
  domainPoints: number = 500
): SimpleFunction {
  // Sample the function
  const samples: { x: number; y: number }[] = [];
  for (let i = 0; i <= domainPoints; i++) {
    const x = a + (i / domainPoints) * (b - a);
    samples.push({ x, y: f(x) });
  }

  const yMin = Math.min(...samples.map(s => s.y));
  const yMax = Math.max(...samples.map(s => s.y));
  const range = yMax - yMin || 1;

  // Create level sets
  const steps: SimpleFunction['steps'] = [];
  const dx = (b - a) / domainPoints;

  for (let i = 0; i < domainPoints; i++) {
    const level = Math.floor(((samples[i].y - yMin) / range) * nLevels);
    const clampedLevel = Math.min(level, nLevels - 1);
    const value = yMin + (clampedLevel / nLevels) * range;

    if (steps.length > 0 && Math.abs(steps[steps.length - 1].value - value) < 1e-10) {
      // Extend current step
      steps[steps.length - 1].b = samples[i].x + dx;
    } else {
      steps.push({ a: samples[i].x, b: samples[i].x + dx, value });
    }
  }

  return { steps };
}

/**
 * Compute the Lebesgue integral of a simple function.
 * ∫ φ dμ = Σ cᵢ · μ(Aᵢ)
 */
export function integrateSimple(sf: SimpleFunction): number {
  return sf.steps.reduce((sum, step) => sum + step.value * (step.b - step.a), 0);
}

/**
 * Riemann sum (left endpoint) for comparison.
 */
export function riemannSum(
  f: (x: number) => number,
  a: number,
  b: number,
  n: number
): { sum: number; rectangles: { x: number; width: number; height: number }[] } {
  const width = (b - a) / n;
  const rectangles: { x: number; width: number; height: number }[] = [];
  let sum = 0;

  for (let i = 0; i < n; i++) {
    const x = a + i * width;
    const height = f(x);
    rectangles.push({ x, width, height });
    sum += height * width;
  }

  return { sum, rectangles };
}

/**
 * Test functions that highlight differences between Riemann and Lebesgue.
 */
export const TEST_FUNCTIONS = [
  {
    name: 'x²',
    f: (x: number) => x * x,
    domain: [0, 1] as [number, number],
    exactIntegral: 1 / 3,
    description: 'Both integrals agree — a well-behaved function.',
    riemannIntegrable: true,
  },
  {
    name: 'sin(1/x)',
    f: (x: number) => x === 0 ? 0 : Math.sin(1 / x),
    domain: [0.001, 1] as [number, number],
    exactIntegral: null,
    description: 'Wild oscillation near zero, but still Riemann integrable.',
    riemannIntegrable: true,
  },
  {
    name: '1_{Q} (sampled)',
    f: (x: number) => dirichletApprox(x),
    domain: [0, 1] as [number, number],
    exactIntegral: 0,
    description: 'Deterministic sampled approximation to the Dirichlet function: it illustrates the level-set picture, while the true χ_Q has Lebesgue integral 0 and is not Riemann integrable.',
    riemannIntegrable: false,
  },
  {
    name: 'x · sin(1/x²)',
    f: (x: number) => x === 0 ? 0 : x * Math.sin(1 / (x * x)),
    domain: [0.001, 1] as [number, number],
    exactIntegral: null,
    description: 'Oscillatory near 0; on this truncated interval it is an ordinary Riemann-integrable function.',
    riemannIntegrable: true,
  },
];

/**
 * Deterministic sampled stand-in for χ_Q used by the visualization.
 * We mark a sparse rational grid so the plot is stable from frame to frame.
 */
function dirichletApprox(x: number, resolution: number = 100): number {
  const nearest = Math.round(x * resolution) / resolution;
  return Math.abs(x - nearest) < 1e-10 ? 1 : 0;
}
