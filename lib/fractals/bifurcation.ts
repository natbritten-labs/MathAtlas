/**
 * Bifurcation and chaos utilities
 *
 * The logistic map x_{n+1} = r * x_n * (1 - x_n) is the simplest
 * system that exhibits the period-doubling route to chaos.
 */

/**
 * Iterate the logistic map
 */
export function logisticMap(x: number, r: number): number {
  return r * x * (1 - x);
}

/**
 * Compute Lyapunov exponent for the logistic map at parameter r
 * Positive = chaos, negative = stability, zero = edge of chaos
 */
export function lyapunovExponent(
  r: number,
  iterations: number = 1000,
  initialX: number = 0.5
): number {
  let x = initialX;
  let sum = 0;

  // Skip transient
  for (let i = 0; i < 100; i++) {
    x = logisticMap(x, r);
  }

  // Compute Lyapunov exponent
  for (let i = 0; i < iterations; i++) {
    // Derivative of logistic map: r(1 - 2x)
    const derivative = Math.abs(r * (1 - 2 * x));
    if (derivative > 0) {
      sum += Math.log(derivative);
    }
    x = logisticMap(x, r);
  }

  return sum / iterations;
}

/**
 * Find period of orbit at given r value
 * Returns -1 for chaos (no detectable period)
 */
export function findPeriod(
  r: number,
  maxPeriod: number = 128,
  tolerance: number = 1e-8
): number {
  let x = 0.5;

  // Skip transient
  for (let i = 0; i < 1000; i++) {
    x = logisticMap(x, r);
  }

  const reference = x;

  // Look for period
  for (let period = 1; period <= maxPeriod; period++) {
    x = logisticMap(x, r);
    if (Math.abs(x - reference) < tolerance) {
      return period;
    }
  }

  return -1; // Chaos or period > maxPeriod
}


/**
 * Critical r values for period doublings
 */
export const PERIOD_DOUBLING_POINTS = {
  r1: 3.0,              // Period 1 → 2
  r2: 3.44949,          // Period 2 → 4
  r4: 3.54409,          // Period 4 → 8
  r8: 3.5644,           // Period 8 → 16
  rInfinity: 3.569946,  // Onset of chaos
  r3Window: 3.8284,     // Period-3 window
  rMax: 4.0,            // Maximum (fully chaotic)
};

/**
 * Generate cobweb plot data
 * Returns pairs of [x, y] for the cobweb visualization
 */
export function generateCobwebData(
  r: number,
  initialX: number,
  iterations: number
): Array<[number, number]> {
  const points: Array<[number, number]> = [];
  let x = initialX;

  // Start at (x0, 0)
  points.push([x, 0]);

  for (let i = 0; i < iterations; i++) {
    const y = logisticMap(x, r);

    // Vertical line to curve: (x, f(x))
    points.push([x, y]);

    // Horizontal line to diagonal: (f(x), f(x))
    points.push([y, y]);

    x = y;
  }

  return points;
}

/**
 * Generate parabola points for f(x) = rx(1-x)
 */
export function generateParabolaPoints(
  r: number,
  numPoints: number = 100
): Array<[number, number]> {
  const points: Array<[number, number]> = [];

  for (let i = 0; i <= numPoints; i++) {
    const x = i / numPoints;
    const y = logisticMap(x, r);
    points.push([x, y]);
  }

  return points;
}
